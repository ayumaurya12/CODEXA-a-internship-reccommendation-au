import express from 'express';
import path from 'path';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { and, desc, eq } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  applications,
  categories,
  contactMessages,
  internships,
  internshipSkills,
  notifications,
  savedInternships,
  skills,
  studentProfiles,
  studentSkills,
  users,
} from './src/db/schema.ts';
import { ensureSeeded } from './src/db/seed.ts';
import {
  computeProfileCompletion,
  createContactMessage,
  createLocalStudentUser,
  getAdminSetting,
  getAllInternshipsWithSkills,
  getFullStudentProfile,
  getNotificationsForUser,
  getPlatformStats,
  getRecentlyViewedIds,
  getSearchHistoryForUser,
  getStudentApplications,
  getStudentSavedIds,
  getStudentScoringInput,
  getUserByEmail,
  markAllNotificationsRead,
  markNotificationRead,
  recordRecentlyViewed,
  saveSearchHistoryItem,
  setAdminSetting,
  updateStudentProfileData,
} from './src/db/queries.ts';
import {
  calculateInternshipMatch,
  rankInternshipsForStudent,
} from './src/lib/recommendation.ts';
import {
  generateResetCode,
  hashPassword,
  signSessionToken,
  verifyPassword,
} from './src/lib/auth-crypto.ts';
import {
  INITIAL_ADMIN_EMAIL,
  optionalAuth,
  requireAdmin,
  requireAuth,
  type AuthRequest,
} from './src/middleware/auth.ts';

const PORT = 3000;
const VALID_STATUSES = ['Pending', 'Shortlisted', 'Rejected', 'Selected'] as const;

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function makeMonogram(companyName: string): string {
  const words = companyName.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return companyName.trim().slice(0, 2).toUpperCase() || 'CX';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Lazy database seed middleware on API routes (no eager DB connection on startup)
  app.use('/api', async (_req, res, next) => {
    try {
      await ensureSeeded();
      next();
    } catch (error) {
      console.error('Lazy seed failed:', error);
      res.status(503).json({
        error: 'Database is initializing or temporarily unavailable. Please try again.',
      });
    }
  });

  // ---------------------------------------------------------------------------
  // Public Metadata & Contact
  // ---------------------------------------------------------------------------

  app.get('/api/meta', async (_req, res) => {
    try {
      const [allSkills, allCategories, stats] = await Promise.all([
        db.select().from(skills).orderBy(skills.name),
        db.select().from(categories).orderBy(categories.name),
        getPlatformStats(),
      ]);
      res.json({
        skills: allSkills,
        categories: allCategories,
        stats,
      });
    } catch (error) {
      console.error('GET /api/meta failed:', error);
      res.status(500).json({ error: 'Failed to load platform metadata.' });
    }
  });

  app.post('/api/contact', async (req, res) => {
    try {
      const { name, email, subject, message } = req.body ?? {};
      if (!name || typeof name !== 'string' || name.trim().length < 2) {
        res.status(400).json({ error: 'Please enter your full name.' });
        return;
      }
      if (!email || typeof email !== 'string' || !isValidEmail(email)) {
        res.status(400).json({ error: 'Please provide a valid email address.' });
        return;
      }
      if (!subject || typeof subject !== 'string' || subject.trim().length < 3) {
        res.status(400).json({ error: 'Please include a subject.' });
        return;
      }
      if (!message || typeof message !== 'string' || message.trim().length < 10) {
        res.status(400).json({ error: 'Message must be at least 10 characters.' });
        return;
      }
      const created = await createContactMessage({ name, email, subject, message });
      res.status(201).json({
        message: 'Thank you. Your inquiry has been recorded.',
        id: created.id,
      });
    } catch (error) {
      console.error('POST /api/contact failed:', error);
      res.status(500).json({ error: 'Unable to send message right now.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Student Authentication (Email/Password + Forgot Password + Firebase Sync)
  // ---------------------------------------------------------------------------

  app.post('/api/auth/register', async (req, res) => {
    try {
      const body = req.body ?? {};
      const fullName = String(body.fullName ?? '').trim();
      const email = String(body.email ?? '').trim().toLowerCase();
      const password = String(body.password ?? '');
      const collegeName = String(body.collegeName ?? '').trim();
      const degree = String(body.degree ?? '').trim();
      const branch = String(body.branch ?? '').trim();
      const academicYear = String(body.academicYear ?? '').trim();
      const experienceLevel = String(body.experienceLevel ?? 'Beginner').trim();
      const preferredLocation = String(body.preferredLocation ?? '').trim();
      const preferredWorkMode = String(body.preferredWorkMode ?? 'Any').trim();
      const skillNames = Array.isArray(body.skills)
        ? body.skills.map((s: unknown) => String(s).trim()).filter(Boolean)
        : [];
      const interests = Array.isArray(body.interests)
        ? body.interests.map((i: unknown) => String(i).trim()).filter(Boolean)
        : [];

      if (fullName.length < 2) {
        res.status(400).json({ error: 'Full name must be at least 2 characters.' });
        return;
      }
      if (!isValidEmail(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({ error: 'Password must be at least 6 characters.' });
        return;
      }
      if (!collegeName || !degree || !branch || !academicYear) {
        res.status(400).json({
          error: 'Please complete your college, degree, branch, and academic year.',
        });
        return;
      }

      const existing = await getUserByEmail(email);
      if (existing) {
        res.status(409).json({
          error: 'An account with this email already exists. Please log in instead.',
        });
        return;
      }

      const passwordHash = hashPassword(password);
      const uid = `local:${crypto.randomUUID()}`;
      const user = await createLocalStudentUser({
        uid,
        email,
        passwordHash,
        fullName,
        collegeName,
        degree,
        branch,
        academicYear,
        experienceLevel,
        interests,
        preferredLocation,
        preferredWorkMode,
        skillNames,
      });

      const token = signSessionToken({
        userId: user.id,
        uid: user.uid,
        email: user.email,
        role: 'student',
      });
      const fullProfile = await getFullStudentProfile(user.id);

      res.status(201).json({
        token,
        user: fullProfile?.user,
        profile: fullProfile?.profile,
        skills: fullProfile?.skills ?? [],
      });
    } catch (error) {
      console.error('POST /api/auth/register failed:', error);
      res.status(500).json({ error: 'Registration failed. Please try again.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const password = String(req.body?.password ?? '');

      if (!isValidEmail(email) || !password) {
        res.status(400).json({ error: 'Please enter both email and password.' });
        return;
      }

      const user = await getUserByEmail(email);
      if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const role = user.role === 'admin' ? 'admin' : 'student';
      const token = signSessionToken({
        userId: user.id,
        uid: user.uid,
        email: user.email,
        role,
      });

      const fullProfile =
        role === 'student' ? await getFullStudentProfile(user.id) : null;

      res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          role,
        },
        profile: fullProfile?.profile ?? null,
        skills: fullProfile?.skills ?? [],
      });
    } catch (error) {
      console.error('POST /api/auth/login failed:', error);
      res.status(500).json({ error: 'Sign in failed. Please try again.' });
    }
  });

  app.post('/api/auth/forgot-password', async (req, res) => {
    try {
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      if (!isValidEmail(email)) {
        res.status(400).json({ error: 'Please provide a valid email address.' });
        return;
      }

      const user = await getUserByEmail(email);
      if (!user || !user.passwordHash) {
        // Avoid enumerating external Google accounts while still giving clean UX
        res.json({
          message:
            'If an email/password account matches that address, a verification code has been generated.',
        });
        return;
      }

      const code = generateResetCode();
      const codeHash = hashPassword(code);
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

      await db
        .update(users)
        .set({ resetCodeHash: codeHash, resetExpiresAt: expiresAt })
        .where(eq(users.id, user.id));

      res.json({
        message:
          'Verification code generated (valid for 15 minutes). Use it below to set a new password.',
        demoResetCode: code,
      });
    } catch (error) {
      console.error('POST /api/auth/forgot-password failed:', error);
      res.status(500).json({ error: 'Could not initiate password reset.' });
    }
  });

  app.post('/api/auth/reset-password', async (req, res) => {
    try {
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const code = String(req.body?.code ?? '').trim();
      const newPassword = String(req.body?.newPassword ?? '');

      if (!isValidEmail(email) || !code || newPassword.length < 6) {
        res.status(400).json({
          error: 'Valid email, 6-digit code, and new password (6+ chars) are required.',
        });
        return;
      }

      const user = await getUserByEmail(email);
      if (
        !user ||
        !user.resetCodeHash ||
        !user.resetExpiresAt ||
        user.resetExpiresAt.getTime() < Date.now() ||
        !verifyPassword(code, user.resetCodeHash)
      ) {
        res.status(400).json({ error: 'Invalid or expired reset verification code.' });
        return;
      }

      await db
        .update(users)
        .set({
          passwordHash: hashPassword(newPassword),
          resetCodeHash: null,
          resetExpiresAt: null,
        })
        .where(eq(users.id, user.id));

      res.json({ message: 'Password updated successfully. You can now sign in.' });
    } catch (error) {
      console.error('POST /api/auth/reset-password failed:', error);
      res.status(500).json({ error: 'Failed to reset password.' });
    }
  });

  app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const authUser = req.authUser!;
      if (authUser.role === 'admin' && authUser.id === 0) {
        res.json({
          user: {
            id: 0,
            email: authUser.email,
            fullName: authUser.fullName,
            role: 'admin',
          },
          profile: null,
          skills: [],
          completionPercentage: 100,
        });
        return;
      }

      const full = await getFullStudentProfile(authUser.id);
      if (!full) {
        res.status(404).json({ error: 'Account record not found.' });
        return;
      }

      const completionPercentage = computeProfileCompletion(
        full.user.fullName,
        full.profile,
        full.skills,
      );

      res.json({
        user: full.user,
        profile: full.profile,
        skills: full.skills,
        completionPercentage,
      });
    } catch (error) {
      console.error('GET /api/auth/me failed:', error);
      res.status(500).json({ error: 'Failed to load authenticated profile.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Admin Authentication (Passcode / First-Run Setup + Google Owner SSO)
  // ---------------------------------------------------------------------------

  app.get('/api/admin/bootstrap-status', async (_req, res) => {
    try {
      const envPasscode = process.env['ADMIN_PASSCODE']?.trim() ?? '';
      const claimedHash = await getAdminSetting('claimed_admin_hash');
      res.json({
        hasEnvPasscode: envPasscode.length > 0,
        needsFirstRunSetup: envPasscode.length === 0 && !claimedHash,
        adminOwnerEmail: INITIAL_ADMIN_EMAIL,
      });
    } catch (error) {
      console.error('GET /api/admin/bootstrap-status failed:', error);
      res.status(500).json({ error: 'Failed to inspect admin status.' });
    }
  });

  app.post('/api/admin/claim', async (req, res) => {
    try {
      const envPasscode = process.env['ADMIN_PASSCODE']?.trim() ?? '';
      if (envPasscode.length > 0) {
        res.status(403).json({
          error: 'Admin passcode is managed by environment secrets.',
        });
        return;
      }
      const existingClaim = await getAdminSetting('claimed_admin_hash');
      if (existingClaim) {
        res.status(409).json({
          error: 'Admin console has already been claimed. Please sign in with your passcode.',
        });
        return;
      }

      const passcode = String(req.body?.passcode ?? '');
      if (passcode.length < 6) {
        res.status(400).json({
          error: 'Choose an admin passcode of at least 6 characters.',
        });
        return;
      }

      await setAdminSetting('claimed_admin_hash', hashPassword(passcode));

      const token = signSessionToken({
        userId: 0,
        uid: 'admin:passcode',
        email: INITIAL_ADMIN_EMAIL,
        role: 'admin',
      });

      res.status(201).json({
        token,
        user: {
          id: 0,
          email: INITIAL_ADMIN_EMAIL,
          fullName: 'CODEXA Admin',
          role: 'admin',
        },
      });
    } catch (error) {
      console.error('POST /api/admin/claim failed:', error);
      res.status(500).json({ error: 'Failed to initialize admin console.' });
    }
  });

  app.post('/api/admin/login', async (req, res) => {
    try {
      const passcode = String(req.body?.passcode ?? '');
      if (!passcode) {
        res.status(400).json({ error: 'Please enter the admin passcode.' });
        return;
      }

      const envPasscode = process.env['ADMIN_PASSCODE']?.trim() ?? '';
      let valid = false;

      if (envPasscode.length > 0) {
        const a = Buffer.from(passcode);
        const b = Buffer.from(envPasscode);
        valid = a.length === b.length && crypto.timingSafeEqual(a, b);
      } else {
        const claimedHash = await getAdminSetting('claimed_admin_hash');
        if (!claimedHash) {
          res.status(400).json({
            error: 'Admin passcode has not been set up yet. Complete first-run setup.',
          });
          return;
        }
        valid = verifyPassword(passcode, claimedHash);
      }

      if (!valid) {
        res.status(401).json({ error: 'Incorrect admin passcode.' });
        return;
      }

      const token = signSessionToken({
        userId: 0,
        uid: 'admin:passcode',
        email: INITIAL_ADMIN_EMAIL,
        role: 'admin',
      });

      res.json({
        token,
        user: {
          id: 0,
          email: INITIAL_ADMIN_EMAIL,
          fullName: 'CODEXA Admin',
          role: 'admin',
        },
      });
    } catch (error) {
      console.error('POST /api/admin/login failed:', error);
      res.status(500).json({ error: 'Admin sign in failed.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Internships Explorer & Real-Time Weighted Recommendations
  // ---------------------------------------------------------------------------

  app.get('/api/internships', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const allInternships = await getAllInternshipsWithSkills(true);

      const q = String(req.query['q'] ?? '').trim().toLowerCase();
      const domain = String(req.query['domain'] ?? '').trim();
      const skillFilter = String(req.query['skill'] ?? '').trim().toLowerCase();
      const locationFilter = String(req.query['location'] ?? '').trim().toLowerCase();
      const workMode = String(req.query['workMode'] ?? '').trim();
      const minStipend = Number(req.query['minStipend'] ?? 0) || 0;
      const maxDuration = Number(req.query['maxDuration'] ?? 0) || 0;
      const sort = String(req.query['sort'] ?? 'relevance');

      let studentInput = null;
      let appliedIds: number[] = [];
      let savedIds: number[] = [];
      let recommendedSkillsToLearn: Array<{
        skill: string;
        demandCount: number;
        potentialLift: number;
      }> = [];

      if (req.authUser && req.authUser.role === 'student') {
        const [sInput, apps, saved] = await Promise.all([
          getStudentScoringInput(req.authUser.id),
          getStudentApplications(req.authUser.id),
          getStudentSavedIds(req.authUser.id),
        ]);
        studentInput = sInput;
        appliedIds = apps.map((a) => a.internshipId);
        savedIds = saved;
      }

      let scored = allInternships.map((item) => ({
        ...item,
        match: studentInput
          ? calculateInternshipMatch(studentInput, item)
          : null,
      }));

      if (studentInput) {
        const rankedResult = rankInternshipsForStudent(studentInput, allInternships);
        recommendedSkillsToLearn = rankedResult.recommendedSkillsToLearn;
      }

      // Apply filters
      scored = scored.filter((item) => {
        if (q) {
          const hay = `${item.title} ${item.companyName} ${item.domain} ${item.location} ${item.requiredSkills.join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (domain && domain !== 'All' && item.domain !== domain) return false;
        if (
          skillFilter &&
          skillFilter !== 'all' &&
          !item.requiredSkills.some((s) => s.toLowerCase() === skillFilter)
        ) {
          return false;
        }
        if (
          locationFilter &&
          locationFilter !== 'all' &&
          !item.location.toLowerCase().includes(locationFilter)
        ) {
          return false;
        }
        if (workMode && workMode !== 'All' && item.workMode !== workMode) {
          return false;
        }
        if (minStipend > 0 && item.stipendAmount < minStipend) return false;
        if (maxDuration > 0 && item.durationMonths > maxDuration) return false;
        return true;
      });

      if (sort === 'newest') {
        scored.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
      } else if (sort === 'stipend') {
        scored.sort((a, b) => b.stipendAmount - a.stipendAmount);
      } else if (studentInput) {
        scored.sort(
          (a, b) => (b.match?.finalScore ?? 0) - (a.match?.finalScore ?? 0),
        );
      }

      res.json({
        internships: scored,
        recommendedSkillsToLearn,
        appliedIds,
        savedIds,
      });
    } catch (error) {
      console.error('GET /api/internships failed:', error);
      res.status(500).json({ error: 'Failed to load internships.' });
    }
  });

  app.get('/api/internships/:id', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params['id']);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid internship ID.' });
        return;
      }

      const all = await getAllInternshipsWithSkills(false);
      const target = all.find((i) => i.id === id);
      if (!target) {
        res.status(404).json({ error: 'Internship not found.' });
        return;
      }

      let match = null;
      if (req.authUser && req.authUser.role === 'student') {
        const sInput = await getStudentScoringInput(req.authUser.id);
        if (sInput) {
          match = calculateInternshipMatch(sInput, target);
        }
        await recordRecentlyViewed(req.authUser.id, target.id);
      }

      res.json({ internship: { ...target, match } });
    } catch (error) {
      console.error('GET /api/internships/:id failed:', error);
      res.status(500).json({ error: 'Failed to load internship details.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Student Dashboard, Profile, Applications, Saved, Notifications
  // ---------------------------------------------------------------------------

  app.get('/api/student/dashboard', requireAuth, async (req: AuthRequest, res) => {
    try {
      const authUser = req.authUser!;
      if (authUser.role === 'admin' && authUser.id === 0) {
        res.status(403).json({
          error: 'Please sign in with a student account to view the student dashboard.',
        });
        return;
      }

      const full = await getFullStudentProfile(authUser.id);
      if (!full) {
        res.status(404).json({ error: 'Student profile not found.' });
        return;
      }

      const [
        allInternships,
        myApplications,
        savedIds,
        recentIds,
        myNotifications,
        mySearchHistory,
      ] = await Promise.all([
        getAllInternshipsWithSkills(true),
        getStudentApplications(authUser.id),
        getStudentSavedIds(authUser.id),
        getRecentlyViewedIds(authUser.id),
        getNotificationsForUser(authUser.id),
        getSearchHistoryForUser(authUser.id),
      ]);

      const scoringInput = {
        branch: full.profile.branch,
        interests: full.profile.interests,
        experienceLevel: full.profile.experienceLevel,
        preferredLocation: full.profile.preferredLocation,
        preferredWorkMode: full.profile.preferredWorkMode,
        skills: full.skills,
      };

      const { ranked, recommendedSkillsToLearn } = rankInternshipsForStudent(
        scoringInput,
        allInternships,
      );

      const completionPercentage = computeProfileCompletion(
        full.user.fullName,
        full.profile,
        full.skills,
      );

      const topMatches = ranked.slice(0, 6);
      const savedList = ranked.filter((item) => savedIds.includes(item.id));
      const recentlyViewedList = recentIds
        .map((rid) => ranked.find((item) => item.id === rid))
        .filter((x): x is NonNullable<typeof x> => Boolean(x));

      const strongMatchesCount = ranked.filter(
        (r) => r.match.finalScore >= 60,
      ).length;
      const topScore = ranked[0]?.match.finalScore ?? 0;

      res.json({
        user: full.user,
        profile: full.profile,
        skills: full.skills,
        completionPercentage,
        metrics: {
          recommendedCount: strongMatchesCount || ranked.length,
          applicationsCount: myApplications.length,
          savedCount: savedIds.length,
          topMatchPercentage: topScore,
        },
        topMatches,
        allRanked: ranked,
        recommendedSkillsToLearn,
        applications: myApplications,
        savedInternships: savedList,
        savedIds,
        recentlyViewed: recentlyViewedList,
        notifications: myNotifications,
        searchHistory: mySearchHistory,
      });
    } catch (error) {
      console.error('GET /api/student/dashboard failed:', error);
      res.status(500).json({ error: 'Failed to load student dashboard.' });
    }
  });

  app.put('/api/student/profile', requireAuth, async (req: AuthRequest, res) => {
    try {
      const authUser = req.authUser!;
      if (authUser.id === 0) {
        res.status(403).json({ error: 'Admin passcode session has no student profile.' });
        return;
      }

      const body = req.body ?? {};
      const fullName = String(body.fullName ?? authUser.fullName).trim();
      if (fullName.length < 2) {
        res.status(400).json({ error: 'Full name must be at least 2 characters.' });
        return;
      }

      const updated = await updateStudentProfileData(authUser.id, {
        fullName,
        collegeName: String(body.collegeName ?? ''),
        degree: String(body.degree ?? ''),
        branch: String(body.branch ?? ''),
        academicYear: String(body.academicYear ?? ''),
        experienceLevel: String(body.experienceLevel ?? 'Beginner'),
        experienceSummary: String(body.experienceSummary ?? ''),
        interests: Array.isArray(body.interests)
          ? body.interests.map((i: unknown) => String(i).trim()).filter(Boolean)
          : [],
        preferredLocation: String(body.preferredLocation ?? ''),
        preferredWorkMode: String(body.preferredWorkMode ?? 'Any'),
        bio: String(body.bio ?? ''),
        githubUrl: String(body.githubUrl ?? ''),
        linkedinUrl: String(body.linkedinUrl ?? ''),
        skills: Array.isArray(body.skills)
          ? body.skills.map((s: unknown) => String(s).trim()).filter(Boolean)
          : [],
      });

      await db.insert(notifications).values({
        userId: authUser.id,
        title: 'Profile Updated',
        message:
          'Your recommendation scores have been recalculated based on your updated skills and preferences.',
      });

      const completionPercentage = updated
        ? computeProfileCompletion(
            updated.user.fullName,
            updated.profile,
            updated.skills,
          )
        : 0;

      res.json({
        ...updated,
        completionPercentage,
      });
    } catch (error) {
      console.error('PUT /api/student/profile failed:', error);
      res.status(500).json({ error: 'Failed to update profile.' });
    }
  });

  app.post('/api/student/applications', requireAuth, async (req: AuthRequest, res) => {
    try {
      const authUser = req.authUser!;
      if (authUser.id === 0) {
        res.status(403).json({ error: 'Sign in as a student to apply.' });
        return;
      }

      const internshipId = Number(req.body?.internshipId);
      const coverNote = String(req.body?.coverNote ?? '').trim();

      if (!Number.isInteger(internshipId) || internshipId <= 0) {
        res.status(400).json({ error: 'Valid internship ID is required.' });
        return;
      }

      const existing = await db
        .select()
        .from(applications)
        .where(
          and(
            eq(applications.studentUserId, authUser.id),
            eq(applications.internshipId, internshipId),
          ),
        )
        .limit(1);

      if (existing[0]) {
        res.status(409).json({
          error: 'You have already applied to this internship.',
        });
        return;
      }

      const allInternships = await getAllInternshipsWithSkills(true);
      const target = allInternships.find((i) => i.id === internshipId);
      if (!target) {
        res.status(404).json({ error: 'Internship is no longer accepting applications.' });
        return;
      }

      const scoringInput = await getStudentScoringInput(authUser.id);
      const score = scoringInput
        ? calculateInternshipMatch(scoringInput, target).finalScore
        : 0;

      const [created] = await db
        .insert(applications)
        .values({
          studentUserId: authUser.id,
          internshipId,
          status: 'Pending',
          coverNote,
          matchScoreAtApply: score,
        })
        .returning();

      await db.insert(notifications).values({
        userId: authUser.id,
        title: 'Application Submitted',
        message: `Your application for ${target.title} at ${target.companyName} (${score}% match) is now Pending review.`,
      });

      res.status(201).json({ application: created });
    } catch (error) {
      console.error('POST /api/student/applications failed:', error);
      res.status(500).json({ error: 'Failed to submit application.' });
    }
  });

  app.get('/api/student/applications', requireAuth, async (req: AuthRequest, res) => {
    try {
      const authUser = req.authUser!;
      const rows = await getStudentApplications(authUser.id);
      res.json({ applications: rows });
    } catch (error) {
      console.error('GET /api/student/applications failed:', error);
      res.status(500).json({ error: 'Failed to fetch applications.' });
    }
  });

  app.post('/api/student/saved', requireAuth, async (req: AuthRequest, res) => {
    try {
      const authUser = req.authUser!;
      if (authUser.id === 0) {
        res.status(403).json({ error: 'Sign in as a student to save internships.' });
        return;
      }
      const internshipId = Number(req.body?.internshipId);
      if (!Number.isInteger(internshipId) || internshipId <= 0) {
        res.status(400).json({ error: 'Valid internship ID is required.' });
        return;
      }

      const existing = await db
        .select()
        .from(savedInternships)
        .where(
          and(
            eq(savedInternships.studentUserId, authUser.id),
            eq(savedInternships.internshipId, internshipId),
          ),
        )
        .limit(1);

      if (existing[0]) {
        await db
          .delete(savedInternships)
          .where(eq(savedInternships.id, existing[0].id));
        res.json({ saved: false });
      } else {
        await db.insert(savedInternships).values({
          studentUserId: authUser.id,
          internshipId,
        });
        res.json({ saved: true });
      }
    } catch (error) {
      console.error('POST /api/student/saved failed:', error);
      res.status(500).json({ error: 'Failed to toggle saved internship.' });
    }
  });

  app.post('/api/student/notifications/read-all', requireAuth, async (req: AuthRequest, res) => {
    try {
      await markAllNotificationsRead(req.authUser!.id);
      res.json({ ok: true });
    } catch (error) {
      console.error('POST /api/student/notifications/read-all failed:', error);
      res.status(500).json({ error: 'Failed to update notifications.' });
    }
  });

  app.post('/api/student/notifications/:id/read', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params['id']);
      if (Number.isInteger(id) && id > 0) {
        await markNotificationRead(req.authUser!.id, id);
      }
      res.json({ ok: true });
    } catch (error) {
      console.error('POST /api/student/notifications/:id/read failed:', error);
      res.status(500).json({ error: 'Failed to update notification.' });
    }
  });

  app.post('/api/student/search-history', requireAuth, async (req: AuthRequest, res) => {
    try {
      if (req.authUser!.id === 0) {
        res.json({ ok: true });
        return;
      }
      const query = String(req.body?.query ?? '');
      const filtersJson = JSON.stringify(req.body?.filters ?? {});
      await saveSearchHistoryItem(req.authUser!.id, query, filtersJson);
      res.status(201).json({ ok: true });
    } catch (error) {
      console.error('POST /api/student/search-history failed:', error);
      res.status(500).json({ error: 'Failed to record search history.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Admin Console Routes (Protected by requireAuth + requireAdmin)
  // ---------------------------------------------------------------------------

  app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const [
        stats,
        allInternships,
        allCategories,
        allSkills,
        rawApps,
        rawStudents,
        messages,
      ] = await Promise.all([
        getPlatformStats(),
        getAllInternshipsWithSkills(false),
        db.select().from(categories).orderBy(categories.name),
        db.select().from(skills).orderBy(skills.name),
        db
          .select({
            id: applications.id,
            status: applications.status,
            coverNote: applications.coverNote,
            matchScoreAtApply: applications.matchScoreAtApply,
            appliedAt: applications.appliedAt,
            studentId: users.id,
            studentName: users.fullName,
            studentEmail: users.email,
            internshipId: internships.id,
            internshipTitle: internships.title,
            companyName: internships.companyName,
          })
          .from(applications)
          .innerJoin(users, eq(applications.studentUserId, users.id))
          .innerJoin(internships, eq(applications.internshipId, internships.id))
          .orderBy(desc(applications.appliedAt)),
        db
          .select({
            id: users.id,
            fullName: users.fullName,
            email: users.email,
            createdAt: users.createdAt,
            profileId: studentProfiles.id,
            collegeName: studentProfiles.collegeName,
            degree: studentProfiles.degree,
            branch: studentProfiles.branch,
            academicYear: studentProfiles.academicYear,
            experienceLevel: studentProfiles.experienceLevel,
            preferredLocation: studentProfiles.preferredLocation,
            interests: studentProfiles.interests,
          })
          .from(users)
          .leftJoin(studentProfiles, eq(users.id, studentProfiles.userId))
          .where(eq(users.role, 'student'))
          .orderBy(desc(users.createdAt)),
        db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(25),
      ]);

      const allStudentSkillRows = await db
        .select({
          studentId: studentSkills.studentId,
          skillName: skills.name,
        })
        .from(studentSkills)
        .innerJoin(skills, eq(studentSkills.skillId, skills.id));

      const studentSkillMap = new Map<number, string[]>();
      for (const row of allStudentSkillRows) {
        const list = studentSkillMap.get(row.studentId) ?? [];
        list.push(row.skillName);
        studentSkillMap.set(row.studentId, list);
      }

      const students = rawStudents.map((s) => ({
        ...s,
        createdAt: s.createdAt.toISOString(),
        skills: s.profileId ? (studentSkillMap.get(s.profileId) ?? []) : [],
      }));

      const formattedApps = rawApps.map((a) => ({
        ...a,
        appliedAt: a.appliedAt.toISOString(),
      }));

      res.json({
        stats,
        internships: allInternships,
        categories: allCategories,
        skills: allSkills,
        applications: formattedApps,
        students,
        messages: messages.map((m) => ({
          ...m,
          createdAt: m.createdAt.toISOString(),
        })),
      });
    } catch (error) {
      console.error('GET /api/admin/overview failed:', error);
      res.status(500).json({ error: 'Failed to load admin dashboard data.' });
    }
  });

  app.post('/api/admin/internships', requireAuth, requireAdmin, async (req, res) => {
    try {
      const body = req.body ?? {};
      const title = String(body.title ?? '').trim();
      const companyName = String(body.companyName ?? '').trim();
      const domain = String(body.domain ?? '').trim();
      const description = String(body.description ?? '').trim();
      const responsibilities = String(body.responsibilities ?? '').trim();
      const stipendAmount = Number(body.stipendAmount ?? 0) || 0;
      const durationMonths = Number(body.durationMonths ?? 3) || 3;
      const location = String(body.location ?? '').trim();
      const workMode = String(body.workMode ?? 'Hybrid').trim();
      const experienceRequired = String(body.experienceRequired ?? 'Beginner').trim();
      const preferredBranches = Array.isArray(body.preferredBranches)
        ? body.preferredBranches.map((b: unknown) => String(b).trim()).filter(Boolean)
        : ['All Branches'];
      const requiredSkillNames = Array.isArray(body.requiredSkills)
        ? body.requiredSkills.map((s: unknown) => String(s).trim()).filter(Boolean)
        : [];
      const companyColor = String(body.companyColor ?? '#1E40AF').trim();

      if (!title || !companyName || !domain || !description || !location) {
        res.status(400).json({
          error: 'Title, company name, domain, description, and location are required.',
        });
        return;
      }

      const stipendDisplay =
        stipendAmount > 0
          ? `₹${stipendAmount.toLocaleString('en-IN')} / month`
          : 'Unpaid / Academic Credit';

      const [created] = await db
        .insert(internships)
        .values({
          title,
          companyName,
          companyMonogram: makeMonogram(companyName),
          companyColor,
          domain,
          description,
          responsibilities: responsibilities || description,
          stipendAmount,
          stipendDisplay,
          durationMonths,
          location,
          workMode,
          experienceRequired,
          preferredBranches,
          isSampleDemo: Boolean(body.isSampleDemo ?? true),
          isActive: body.isActive !== false,
        })
        .returning();

      for (const sName of requiredSkillNames) {
        await db
          .insert(skills)
          .values({ name: sName, category: 'Technical' })
          .onConflictDoNothing({ target: skills.name });
      }
      const allSkills = await db.select().from(skills);
      const skillMap = new Map(allSkills.map((s) => [s.name.toLowerCase(), s.id]));

      for (const sName of requiredSkillNames) {
        const sId = skillMap.get(sName.toLowerCase());
        if (sId) {
          await db
            .insert(internshipSkills)
            .values({ internshipId: created.id, skillId: sId })
            .onConflictDoNothing();
        }
      }

      res.status(201).json({ internship: created });
    } catch (error) {
      console.error('POST /api/admin/internships failed:', error);
      res.status(500).json({ error: 'Failed to create internship.' });
    }
  });

  app.put('/api/admin/internships/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params['id']);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid internship ID.' });
        return;
      }

      const body = req.body ?? {};
      const title = String(body.title ?? '').trim();
      const companyName = String(body.companyName ?? '').trim();
      const domain = String(body.domain ?? '').trim();
      const description = String(body.description ?? '').trim();
      const responsibilities = String(body.responsibilities ?? '').trim();
      const stipendAmount = Number(body.stipendAmount ?? 0) || 0;
      const durationMonths = Number(body.durationMonths ?? 3) || 3;
      const location = String(body.location ?? '').trim();
      const workMode = String(body.workMode ?? 'Hybrid').trim();
      const experienceRequired = String(body.experienceRequired ?? 'Beginner').trim();
      const preferredBranches = Array.isArray(body.preferredBranches)
        ? body.preferredBranches.map((b: unknown) => String(b).trim()).filter(Boolean)
        : ['All Branches'];
      const requiredSkillNames = Array.isArray(body.requiredSkills)
        ? body.requiredSkills.map((s: unknown) => String(s).trim()).filter(Boolean)
        : [];
      const isActive = body.isActive !== false;

      if (!title || !companyName || !domain || !description || !location) {
        res.status(400).json({
          error: 'Title, company name, domain, description, and location are required.',
        });
        return;
      }

      const stipendDisplay =
        stipendAmount > 0
          ? `₹${stipendAmount.toLocaleString('en-IN')} / month`
          : 'Unpaid / Academic Credit';

      const [updated] = await db
        .update(internships)
        .set({
          title,
          companyName,
          companyMonogram: makeMonogram(companyName),
          domain,
          description,
          responsibilities: responsibilities || description,
          stipendAmount,
          stipendDisplay,
          durationMonths,
          location,
          workMode,
          experienceRequired,
          preferredBranches,
          isActive,
        })
        .where(eq(internships.id, id))
        .returning();

      if (!updated) {
        res.status(404).json({ error: 'Internship not found.' });
        return;
      }

      await db
        .delete(internshipSkills)
        .where(eq(internshipSkills.internshipId, id));

      for (const sName of requiredSkillNames) {
        await db
          .insert(skills)
          .values({ name: sName, category: 'Technical' })
          .onConflictDoNothing({ target: skills.name });
      }
      const allSkills = await db.select().from(skills);
      const skillMap = new Map(allSkills.map((s) => [s.name.toLowerCase(), s.id]));

      for (const sName of requiredSkillNames) {
        const sId = skillMap.get(sName.toLowerCase());
        if (sId) {
          await db
            .insert(internshipSkills)
            .values({ internshipId: id, skillId: sId })
            .onConflictDoNothing();
        }
      }

      res.json({ internship: updated });
    } catch (error) {
      console.error('PUT /api/admin/internships/:id failed:', error);
      res.status(500).json({ error: 'Failed to update internship.' });
    }
  });

  app.delete('/api/admin/internships/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params['id']);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid internship ID.' });
        return;
      }
      await db.delete(internships).where(eq(internships.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/admin/internships/:id failed:', error);
      res.status(500).json({ error: 'Failed to delete internship.' });
    }
  });

  app.patch(
    '/api/admin/applications/:id/status',
    requireAuth,
    requireAdmin,
    async (req, res) => {
      try {
        const id = Number(req.params['id']);
        const status = String(req.body?.status ?? '');
        if (
          !Number.isInteger(id) ||
          id <= 0 ||
          !VALID_STATUSES.includes(status as (typeof VALID_STATUSES)[number])
        ) {
          res.status(400).json({ error: 'Valid application ID and status are required.' });
          return;
        }

        const [updated] = await db
          .update(applications)
          .set({ status, updatedAt: new Date() })
          .where(eq(applications.id, id))
          .returning();

        if (!updated) {
          res.status(404).json({ error: 'Application not found.' });
          return;
        }

        const [internshipRow] = await db
          .select({ title: internships.title, companyName: internships.companyName })
          .from(internships)
          .where(eq(internships.id, updated.internshipId))
          .limit(1);

        if (internshipRow) {
          await db.insert(notifications).values({
            userId: updated.studentUserId,
            title: `Application Status: ${status}`,
            message: `Your application for ${internshipRow.title} at ${internshipRow.companyName} was updated to ${status}.`,
          });
        }

        res.json({ application: updated });
      } catch (error) {
        console.error('PATCH /api/admin/applications/:id/status failed:', error);
        res.status(500).json({ error: 'Failed to update application status.' });
      }
    },
  );

  app.post('/api/admin/skills', requireAuth, requireAdmin, async (req, res) => {
    try {
      const name = String(req.body?.name ?? '').trim();
      const category = String(req.body?.category ?? 'Technical').trim();
      if (!name) {
        res.status(400).json({ error: 'Skill name is required.' });
        return;
      }
      const [created] = await db
        .insert(skills)
        .values({ name, category })
        .onConflictDoNothing({ target: skills.name })
        .returning();
      res.status(201).json({ skill: created ?? null });
    } catch (error) {
      console.error('POST /api/admin/skills failed:', error);
      res.status(500).json({ error: 'Failed to add skill.' });
    }
  });

  app.delete('/api/admin/skills/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params['id']);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid skill ID.' });
        return;
      }
      await db.delete(skills).where(eq(skills.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/admin/skills/:id failed:', error);
      res.status(500).json({ error: 'Failed to delete skill.' });
    }
  });

  app.post('/api/admin/categories', requireAuth, requireAdmin, async (req, res) => {
    try {
      const name = String(req.body?.name ?? '').trim();
      const description = String(req.body?.description ?? '').trim();
      if (!name) {
        res.status(400).json({ error: 'Category name is required.' });
        return;
      }
      const [created] = await db
        .insert(categories)
        .values({ name, description })
        .onConflictDoNothing({ target: categories.name })
        .returning();
      res.status(201).json({ category: created ?? null });
    } catch (error) {
      console.error('POST /api/admin/categories failed:', error);
      res.status(500).json({ error: 'Failed to add category.' });
    }
  });

  app.delete('/api/admin/categories/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params['id']);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid category ID.' });
        return;
      }
      await db.delete(categories).where(eq(categories.id, id));
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/admin/categories/:id failed:', error);
      res.status(500).json({ error: 'Failed to delete category.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Vite / Static Frontend Serving
  // ---------------------------------------------------------------------------

  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CODEXA server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
