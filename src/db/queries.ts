import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  adminSettings,
  applications,
  categories,
  contactMessages,
  internships,
  internshipSkills,
  notifications,
  recentlyViewed,
  savedInternships,
  searchHistory,
  skills,
  studentProfiles,
  studentSkills,
  users,
} from './schema.ts';
import type { InternshipForScoring, StudentRecommendationInput } from '../lib/recommendation.ts';

function wrapDbError(context: string, error: unknown): never {
  console.error(`Database error (${context}):`, error);
  throw new Error('Database operation failed. Please try again.', {
    cause: error,
  });
}

export async function getUserById(id: number) {
  try {
    const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return rows[0] ?? null;
  } catch (err) {
    wrapDbError('getUserById', err);
  }
}

export async function getUserByEmail(email: string) {
  try {
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, email.trim().toLowerCase()))
      .limit(1);
    return rows[0] ?? null;
  } catch (err) {
    wrapDbError('getUserByEmail', err);
  }
}

export async function getOrCreateFirebaseUser(
  uid: string,
  email: string,
  fullName: string,
  role: 'student' | 'admin',
) {
  try {
    const normalizedEmail = email.trim().toLowerCase();
    const existingByEmail = await db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (existingByEmail[0]) {
      const updated = await db
        .update(users)
        .set({
          uid,
          role: role === 'admin' ? 'admin' : existingByEmail[0].role,
          fullName: existingByEmail[0].fullName || fullName,
        })
        .where(eq(users.id, existingByEmail[0].id))
        .returning();
      return updated[0];
    }

    const inserted = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail,
        fullName,
        role,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email: normalizedEmail, fullName },
      })
      .returning();

    const user = inserted[0];
    if (user.role === 'student') {
      await db
        .insert(studentProfiles)
        .values({ userId: user.id })
        .onConflictDoNothing({ target: studentProfiles.userId });
    }
    return user;
  } catch (err) {
    wrapDbError('getOrCreateFirebaseUser', err);
  }
}

export async function createLocalStudentUser(params: {
  uid: string;
  email: string;
  passwordHash: string;
  fullName: string;
  collegeName: string;
  degree: string;
  branch: string;
  academicYear: string;
  experienceLevel: string;
  interests: string[];
  preferredLocation: string;
  preferredWorkMode: string;
  skillNames: string[];
}) {
  try {
    const normalizedEmail = params.email.trim().toLowerCase();
    const [user] = await db
      .insert(users)
      .values({
        uid: params.uid,
        email: normalizedEmail,
        passwordHash: params.passwordHash,
        role: 'student',
        fullName: params.fullName.trim(),
      })
      .returning();

    const [profile] = await db
      .insert(studentProfiles)
      .values({
        userId: user.id,
        collegeName: params.collegeName.trim(),
        degree: params.degree.trim(),
        branch: params.branch.trim(),
        academicYear: params.academicYear.trim(),
        experienceLevel: params.experienceLevel || 'Beginner',
        interests: params.interests,
        preferredLocation: params.preferredLocation.trim(),
        preferredWorkMode: params.preferredWorkMode || 'Any',
      })
      .returning();

    if (params.skillNames.length > 0 && profile) {
      await syncStudentSkills(profile.id, params.skillNames);
    }

    await db.insert(notifications).values({
      userId: user.id,
      title: 'Welcome to CODEXA',
      message:
        'Your profile is active. Explore AI-ranked internships tailored to your skills and preferred location.',
    });

    return user;
  } catch (err) {
    wrapDbError('createLocalStudentUser', err);
  }
}

export async function syncStudentSkills(
  studentProfileId: number,
  skillNames: string[],
) {
  try {
    const cleanNames = Array.from(
      new Set(skillNames.map((s) => s.trim()).filter(Boolean)),
    );

    await db
      .delete(studentSkills)
      .where(eq(studentSkills.studentId, studentProfileId));

    if (cleanNames.length === 0) return;

    for (const name of cleanNames) {
      await db
        .insert(skills)
        .values({ name, category: 'Technical' })
        .onConflictDoNothing({ target: skills.name });
    }

    const allSkills = await db.select().from(skills);
    const nameToId = new Map(
      allSkills.map((s) => [s.name.toLowerCase(), s.id]),
    );

    for (const name of cleanNames) {
      const skillId = nameToId.get(name.toLowerCase());
      if (skillId) {
        await db
          .insert(studentSkills)
          .values({
            studentId: studentProfileId,
            skillId,
            proficiency: 'Intermediate',
          })
          .onConflictDoNothing();
      }
    }
  } catch (err) {
    wrapDbError('syncStudentSkills', err);
  }
}

export async function getFullStudentProfile(userId: number) {
  try {
    const user = await getUserById(userId);
    if (!user) return null;

    let [profile] = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId))
      .limit(1);

    if (!profile) {
      [profile] = await db
        .insert(studentProfiles)
        .values({ userId })
        .returning();
    }

    const joinedSkills = await db
      .select({
        id: skills.id,
        name: skills.name,
        category: skills.category,
        proficiency: studentSkills.proficiency,
      })
      .from(studentSkills)
      .innerJoin(skills, eq(studentSkills.skillId, skills.id))
      .where(eq(studentSkills.studentId, profile.id));

    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        createdAt: user.createdAt.toISOString(),
      },
      profile: {
        id: profile.id,
        collegeName: profile.collegeName,
        degree: profile.degree,
        branch: profile.branch,
        academicYear: profile.academicYear,
        experienceLevel: profile.experienceLevel,
        experienceSummary: profile.experienceSummary,
        interests: profile.interests,
        preferredLocation: profile.preferredLocation,
        preferredWorkMode: profile.preferredWorkMode,
        bio: profile.bio,
        githubUrl: profile.githubUrl,
        linkedinUrl: profile.linkedinUrl,
        updatedAt: profile.updatedAt.toISOString(),
      },
      skills: joinedSkills.map((s) => s.name),
    };
  } catch (err) {
    wrapDbError('getFullStudentProfile', err);
  }
}

export function computeProfileCompletion(
  fullName: string,
  profile: {
    collegeName: string;
    degree: string;
    branch: string;
    academicYear: string;
    experienceLevel: string;
    interests: string[];
    preferredLocation: string;
    bio: string;
  },
  skillNames: string[],
): number {
  const checks = [
    Boolean(fullName.trim()),
    Boolean(profile.collegeName.trim()),
    Boolean(profile.degree.trim()),
    Boolean(profile.branch.trim()),
    Boolean(profile.academicYear.trim()),
    Boolean(profile.experienceLevel.trim()),
    profile.interests.length > 0,
    Boolean(profile.preferredLocation.trim()),
    skillNames.length >= 2,
    Boolean(profile.bio.trim()),
  ];
  const passed = checks.filter(Boolean).length;
  return Math.round((passed / checks.length) * 100);
}

export async function updateStudentProfileData(
  userId: number,
  data: {
    fullName: string;
    collegeName: string;
    degree: string;
    branch: string;
    academicYear: string;
    experienceLevel: string;
    experienceSummary: string;
    interests: string[];
    preferredLocation: string;
    preferredWorkMode: string;
    bio: string;
    githubUrl: string;
    linkedinUrl: string;
    skills: string[];
  },
) {
  try {
    await db
      .update(users)
      .set({ fullName: data.fullName.trim() })
      .where(eq(users.id, userId));

    const [existingProfile] = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId))
      .limit(1);

    let profileId: number;
    if (existingProfile) {
      await db
        .update(studentProfiles)
        .set({
          collegeName: data.collegeName.trim(),
          degree: data.degree.trim(),
          branch: data.branch.trim(),
          academicYear: data.academicYear.trim(),
          experienceLevel: data.experienceLevel || 'Beginner',
          experienceSummary: data.experienceSummary.trim(),
          interests: data.interests,
          preferredLocation: data.preferredLocation.trim(),
          preferredWorkMode: data.preferredWorkMode || 'Any',
          bio: data.bio.trim(),
          githubUrl: data.githubUrl.trim(),
          linkedinUrl: data.linkedinUrl.trim(),
          updatedAt: new Date(),
        })
        .where(eq(studentProfiles.id, existingProfile.id));
      profileId = existingProfile.id;
    } else {
      const [inserted] = await db
        .insert(studentProfiles)
        .values({
          userId,
          collegeName: data.collegeName.trim(),
          degree: data.degree.trim(),
          branch: data.branch.trim(),
          academicYear: data.academicYear.trim(),
          experienceLevel: data.experienceLevel || 'Beginner',
          experienceSummary: data.experienceSummary.trim(),
          interests: data.interests,
          preferredLocation: data.preferredLocation.trim(),
          preferredWorkMode: data.preferredWorkMode || 'Any',
          bio: data.bio.trim(),
          githubUrl: data.githubUrl.trim(),
          linkedinUrl: data.linkedinUrl.trim(),
        })
        .returning();
      profileId = inserted.id;
    }

    await syncStudentSkills(profileId, data.skills);

    return await getFullStudentProfile(userId);
  } catch (err) {
    wrapDbError('updateStudentProfileData', err);
  }
}

export async function getAllInternshipsWithSkills(
  onlyActive = true,
): Promise<InternshipForScoring[]> {
  try {
    const rows = onlyActive
      ? await db
          .select()
          .from(internships)
          .where(eq(internships.isActive, true))
          .orderBy(desc(internships.createdAt))
      : await db.select().from(internships).orderBy(desc(internships.createdAt));

    if (rows.length === 0) return [];

    const ids = rows.map((r) => r.id);
    const skillRows = await db
      .select({
        internshipId: internshipSkills.internshipId,
        skillName: skills.name,
      })
      .from(internshipSkills)
      .innerJoin(skills, eq(internshipSkills.skillId, skills.id))
      .where(inArray(internshipSkills.internshipId, ids));

    const skillByInternship = new Map<number, string[]>();
    for (const sr of skillRows) {
      const arr = skillByInternship.get(sr.internshipId) ?? [];
      arr.push(sr.skillName);
      skillByInternship.set(sr.internshipId, arr);
    }

    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      companyName: r.companyName,
      companyMonogram: r.companyMonogram,
      companyColor: r.companyColor,
      domain: r.domain,
      description: r.description,
      responsibilities: r.responsibilities,
      stipendAmount: r.stipendAmount,
      stipendDisplay: r.stipendDisplay,
      durationMonths: r.durationMonths,
      location: r.location,
      workMode: r.workMode,
      experienceRequired: r.experienceRequired,
      preferredBranches: r.preferredBranches,
      requiredSkills: skillByInternship.get(r.id) ?? [],
      isSampleDemo: r.isSampleDemo,
      isActive: r.isActive,
      createdAt: r.createdAt.toISOString(),
    }));
  } catch (err) {
    wrapDbError('getAllInternshipsWithSkills', err);
  }
}

export async function getStudentScoringInput(
  userId: number,
): Promise<StudentRecommendationInput | null> {
  const full = await getFullStudentProfile(userId);
  if (!full) return null;
  return {
    branch: full.profile.branch,
    interests: full.profile.interests,
    experienceLevel: full.profile.experienceLevel,
    preferredLocation: full.profile.preferredLocation,
    preferredWorkMode: full.profile.preferredWorkMode,
    skills: full.skills,
  };
}

export async function getStudentApplications(userId: number) {
  try {
    const rows = await db
      .select({
        id: applications.id,
        internshipId: applications.internshipId,
        status: applications.status,
        coverNote: applications.coverNote,
        matchScoreAtApply: applications.matchScoreAtApply,
        appliedAt: applications.appliedAt,
        updatedAt: applications.updatedAt,
        title: internships.title,
        companyName: internships.companyName,
        companyMonogram: internships.companyMonogram,
        companyColor: internships.companyColor,
        domain: internships.domain,
        location: internships.location,
        workMode: internships.workMode,
        stipendDisplay: internships.stipendDisplay,
        durationMonths: internships.durationMonths,
        isSampleDemo: internships.isSampleDemo,
      })
      .from(applications)
      .innerJoin(internships, eq(applications.internshipId, internships.id))
      .where(eq(applications.studentUserId, userId))
      .orderBy(desc(applications.appliedAt));

    return rows.map((r) => ({
      ...r,
      appliedAt: r.appliedAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    }));
  } catch (err) {
    wrapDbError('getStudentApplications', err);
  }
}

export async function getStudentSavedIds(userId: number): Promise<number[]> {
  try {
    const rows = await db
      .select({ internshipId: savedInternships.internshipId })
      .from(savedInternships)
      .where(eq(savedInternships.studentUserId, userId))
      .orderBy(desc(savedInternships.savedAt));
    return rows.map((r) => r.internshipId);
  } catch (err) {
    wrapDbError('getStudentSavedIds', err);
  }
}

export async function getRecentlyViewedIds(userId: number): Promise<number[]> {
  try {
    const rows = await db
      .select({ internshipId: recentlyViewed.internshipId })
      .from(recentlyViewed)
      .where(eq(recentlyViewed.userId, userId))
      .orderBy(desc(recentlyViewed.viewedAt))
      .limit(6);
    return rows.map((r) => r.internshipId);
  } catch (err) {
    wrapDbError('getRecentlyViewedIds', err);
  }
}

export async function recordRecentlyViewed(
  userId: number,
  internshipId: number,
) {
  try {
    await db
      .insert(recentlyViewed)
      .values({ userId, internshipId, viewedAt: new Date() })
      .onConflictDoUpdate({
        target: [recentlyViewed.userId, recentlyViewed.internshipId],
        set: { viewedAt: new Date() },
      });
  } catch (err) {
    wrapDbError('recordRecentlyViewed', err);
  }
}

export async function getNotificationsForUser(userId: number) {
  try {
    const rows = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(20);
    return rows.map((n) => ({
      ...n,
      createdAt: n.createdAt.toISOString(),
    }));
  } catch (err) {
    wrapDbError('getNotificationsForUser', err);
  }
}

export async function markNotificationRead(userId: number, notificationId: number) {
  try {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(
        and(
          eq(notifications.id, notificationId),
          eq(notifications.userId, userId),
        ),
      );
  } catch (err) {
    wrapDbError('markNotificationRead', err);
  }
}

export async function markAllNotificationsRead(userId: number) {
  try {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.userId, userId));
  } catch (err) {
    wrapDbError('markAllNotificationsRead', err);
  }
}

export async function getSearchHistoryForUser(userId: number) {
  try {
    const rows = await db
      .select()
      .from(searchHistory)
      .where(eq(searchHistory.userId, userId))
      .orderBy(desc(searchHistory.createdAt))
      .limit(10);
    return rows.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    }));
  } catch (err) {
    wrapDbError('getSearchHistoryForUser', err);
  }
}

export async function saveSearchHistoryItem(
  userId: number,
  query: string,
  filtersJson: string,
) {
  try {
    await db.insert(searchHistory).values({
      userId,
      query: query.slice(0, 120),
      filtersJson,
    });
  } catch (err) {
    wrapDbError('saveSearchHistoryItem', err);
  }
}

export async function getAdminSetting(key: string): Promise<string | null> {
  try {
    const rows = await db
      .select()
      .from(adminSettings)
      .where(eq(adminSettings.key, key))
      .limit(1);
    return rows[0]?.value ?? null;
  } catch (err) {
    wrapDbError('getAdminSetting', err);
  }
}

export async function setAdminSetting(key: string, value: string) {
  try {
    await db
      .insert(adminSettings)
      .values({ key, value, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: adminSettings.key,
        set: { value, updatedAt: new Date() },
      });
  } catch (err) {
    wrapDbError('setAdminSetting', err);
  }
}

export async function getPlatformStats() {
  try {
    const [internshipsCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(internships)
      .where(eq(internships.isActive, true));
    const [studentsCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(eq(users.role, 'student'));
    const [applicationsCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(applications);
    const [skillsCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(skills);
    const [categoriesCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(categories);

    return {
      activeInternships: internshipsCount?.count ?? 0,
      registeredStudents: studentsCount?.count ?? 0,
      totalApplications: applicationsCount?.count ?? 0,
      trackedSkills: skillsCount?.count ?? 0,
      domainsCount: categoriesCount?.count ?? 0,
    };
  } catch (err) {
    wrapDbError('getPlatformStats', err);
  }
}

export async function createContactMessage(params: {
  name: string;
  email: string;
  subject: string;
  message: string;
}) {
  try {
    const [row] = await db
      .insert(contactMessages)
      .values({
        name: params.name.trim(),
        email: params.email.trim(),
        subject: params.subject.trim(),
        message: params.message.trim(),
      })
      .returning();
    return row;
  } catch (err) {
    wrapDbError('createContactMessage', err);
  }
}
