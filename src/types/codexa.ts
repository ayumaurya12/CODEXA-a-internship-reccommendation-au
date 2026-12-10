export type UserRole = 'student' | 'admin';

export type ApplicationStatus = 'Pending' | 'Shortlisted' | 'Rejected' | 'Selected';

export interface AuthUser {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  createdAt?: string;
}

export interface StudentProfile {
  id: number;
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
  updatedAt: string;
}

export interface ScoreBreakdown {
  skillsScore: number;
  interestScore: number;
  experienceScore: number;
  locationScore: number;
  finalScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  reasons: string[];
}

export interface InternshipItem {
  id: number;
  title: string;
  companyName: string;
  companyMonogram: string;
  companyColor: string;
  domain: string;
  description: string;
  responsibilities: string;
  stipendAmount: number;
  stipendDisplay: string;
  durationMonths: number;
  location: string;
  workMode: string;
  experienceRequired: string;
  preferredBranches: string[];
  requiredSkills: string[];
  isSampleDemo: boolean;
  isActive: boolean;
  createdAt: string;
  match: ScoreBreakdown | null;
}

export interface RecommendedSkillGap {
  skill: string;
  demandCount: number;
  potentialLift: number;
}

export interface ApplicationRecord {
  id: number;
  internshipId: number;
  status: ApplicationStatus;
  coverNote: string;
  matchScoreAtApply: number;
  appliedAt: string;
  updatedAt: string;
  title: string;
  companyName: string;
  companyMonogram: string;
  companyColor: string;
  domain: string;
  location: string;
  workMode: string;
  stipendDisplay: string;
  durationMonths: number;
  isSampleDemo: boolean;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface SearchHistoryItem {
  id: number;
  query: string;
  filtersJson: string;
  createdAt: string;
}

export interface SkillRecord {
  id: number;
  name: string;
  category: string;
}

export interface CategoryRecord {
  id: number;
  name: string;
  description: string;
}

export interface PlatformStats {
  activeInternships: number;
  registeredStudents: number;
  totalApplications: number;
  trackedSkills: number;
  domainsCount: number;
}

export interface StudentDashboardData {
  user: AuthUser;
  profile: StudentProfile;
  skills: string[];
  completionPercentage: number;
  metrics: {
    recommendedCount: number;
    applicationsCount: number;
    savedCount: number;
    topMatchPercentage: number;
  };
  topMatches: Array<InternshipItem & { match: ScoreBreakdown }>;
  allRanked: Array<InternshipItem & { match: ScoreBreakdown }>;
  recommendedSkillsToLearn: RecommendedSkillGap[];
  applications: ApplicationRecord[];
  savedInternships: Array<InternshipItem & { match: ScoreBreakdown }>;
  savedIds: number[];
  recentlyViewed: Array<InternshipItem & { match: ScoreBreakdown }>;
  notifications: NotificationItem[];
  searchHistory: SearchHistoryItem[];
}

export interface AdminStudentRecord {
  id: number;
  fullName: string;
  email: string;
  createdAt: string;
  profileId: number | null;
  collegeName: string | null;
  degree: string | null;
  branch: string | null;
  academicYear: string | null;
  experienceLevel: string | null;
  preferredLocation: string | null;
  interests: string[] | null;
  skills: string[];
}

export interface AdminApplicationRecord {
  id: number;
  status: ApplicationStatus;
  coverNote: string;
  matchScoreAtApply: number;
  appliedAt: string;
  studentId: number;
  studentName: string;
  studentEmail: string;
  internshipId: number;
  internshipTitle: string;
  companyName: string;
}

export interface AdminOverviewData {
  stats: PlatformStats;
  internships: InternshipItem[];
  categories: CategoryRecord[];
  skills: SkillRecord[];
  applications: AdminApplicationRecord[];
  students: AdminStudentRecord[];
  messages: Array<{
    id: number;
    name: string;
    email: string;
    subject: string;
    message: string;
    createdAt: string;
  }>;
}

export type AppView =
  | 'home'
  | 'explore'
  | 'how-it-works'
  | 'about'
  | 'contact'
  | 'login'
  | 'register'
  | 'forgot-password'
  | 'admin-login'
  | 'dashboard'
  | 'applications'
  | 'saved'
  | 'profile'
  | 'admin';
