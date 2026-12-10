import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash'),
  role: text('role').notNull().default('student'),
  fullName: text('full_name').notNull(),
  resetCodeHash: text('reset_code_hash'),
  resetExpiresAt: timestamp('reset_expires_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const studentProfiles = pgTable('student_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  collegeName: text('college_name').notNull().default(''),
  degree: text('degree').notNull().default(''),
  branch: text('branch').notNull().default(''),
  academicYear: text('academic_year').notNull().default(''),
  experienceLevel: text('experience_level').notNull().default('Beginner'),
  experienceSummary: text('experience_summary').notNull().default(''),
  interests: text('interests').array().notNull().default([]),
  preferredLocation: text('preferred_location').notNull().default(''),
  preferredWorkMode: text('preferred_work_mode').notNull().default('Any'),
  bio: text('bio').notNull().default(''),
  githubUrl: text('github_url').notNull().default(''),
  linkedinUrl: text('linkedin_url').notNull().default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const skills = pgTable('skills', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  category: text('category').notNull().default('Technical'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  description: text('description').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const studentSkills = pgTable(
  'student_skills',
  {
    id: serial('id').primaryKey(),
    studentId: integer('student_id')
      .references(() => studentProfiles.id, { onDelete: 'cascade' })
      .notNull(),
    skillId: integer('skill_id')
      .references(() => skills.id, { onDelete: 'cascade' })
      .notNull(),
    proficiency: text('proficiency').notNull().default('Intermediate'),
  },
  (table) => [
    uniqueIndex('student_skills_unique_idx').on(table.studentId, table.skillId),
  ],
);

export const internships = pgTable('internships', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  companyName: text('company_name').notNull(),
  companyMonogram: text('company_monogram').notNull(),
  companyColor: text('company_color').notNull().default('#1E40AF'),
  domain: text('domain').notNull(),
  description: text('description').notNull(),
  responsibilities: text('responsibilities').notNull(),
  stipendAmount: integer('stipend_amount').notNull().default(0),
  stipendDisplay: text('stipend_display').notNull(),
  durationMonths: integer('duration_months').notNull().default(3),
  location: text('location').notNull(),
  workMode: text('work_mode').notNull().default('Hybrid'),
  experienceRequired: text('experience_required').notNull().default('Beginner'),
  preferredBranches: text('preferred_branches').array().notNull().default([]),
  isSampleDemo: boolean('is_sample_demo').notNull().default(true),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const internshipSkills = pgTable(
  'internship_skills',
  {
    id: serial('id').primaryKey(),
    internshipId: integer('internship_id')
      .references(() => internships.id, { onDelete: 'cascade' })
      .notNull(),
    skillId: integer('skill_id')
      .references(() => skills.id, { onDelete: 'cascade' })
      .notNull(),
  },
  (table) => [
    uniqueIndex('internship_skills_unique_idx').on(
      table.internshipId,
      table.skillId,
    ),
  ],
);

export const applications = pgTable(
  'applications',
  {
    id: serial('id').primaryKey(),
    studentUserId: integer('student_user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    internshipId: integer('internship_id')
      .references(() => internships.id, { onDelete: 'cascade' })
      .notNull(),
    status: text('status').notNull().default('Pending'),
    coverNote: text('cover_note').notNull().default(''),
    matchScoreAtApply: integer('match_score_at_apply').notNull().default(0),
    appliedAt: timestamp('applied_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('applications_student_internship_unique_idx').on(
      table.studentUserId,
      table.internshipId,
    ),
  ],
);

export const savedInternships = pgTable(
  'saved_internships',
  {
    id: serial('id').primaryKey(),
    studentUserId: integer('student_user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    internshipId: integer('internship_id')
      .references(() => internships.id, { onDelete: 'cascade' })
      .notNull(),
    savedAt: timestamp('saved_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('saved_internships_unique_idx').on(
      table.studentUserId,
      table.internshipId,
    ),
  ],
);

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const searchHistory = pgTable('search_history', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  query: text('query').notNull().default(''),
  filtersJson: text('filters_json').notNull().default('{}'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const recentlyViewed = pgTable(
  'recently_viewed',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    internshipId: integer('internship_id')
      .references(() => internships.id, { onDelete: 'cascade' })
      .notNull(),
    viewedAt: timestamp('viewed_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('recently_viewed_unique_idx').on(
      table.userId,
      table.internshipId,
    ),
  ],
);

export const contactMessages = pgTable('contact_messages', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const adminSettings = pgTable('admin_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  value: text('value').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ one, many }) => ({
  profile: one(studentProfiles, {
    fields: [users.id],
    references: [studentProfiles.userId],
  }),
  applications: many(applications),
  savedInternships: many(savedInternships),
  notifications: many(notifications),
}));

export const studentProfilesRelations = relations(studentProfiles, ({ one, many }) => ({
  user: one(users, {
    fields: [studentProfiles.userId],
    references: [users.id],
  }),
  skills: many(studentSkills),
}));

export const studentSkillsRelations = relations(studentSkills, ({ one }) => ({
  student: one(studentProfiles, {
    fields: [studentSkills.studentId],
    references: [studentProfiles.id],
  }),
  skill: one(skills, {
    fields: [studentSkills.skillId],
    references: [skills.id],
  }),
}));

export const internshipsRelations = relations(internships, ({ many }) => ({
  skills: many(internshipSkills),
  applications: many(applications),
  savedBy: many(savedInternships),
}));

export const internshipSkillsRelations = relations(internshipSkills, ({ one }) => ({
  internship: one(internships, {
    fields: [internshipSkills.internshipId],
    references: [internships.id],
  }),
  skill: one(skills, {
    fields: [internshipSkills.skillId],
    references: [skills.id],
  }),
}));
