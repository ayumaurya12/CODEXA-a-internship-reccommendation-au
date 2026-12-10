import React, { useEffect, useState } from 'react';
import {
  Award,
  Bell,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Plus,
  Send,
  Sparkles,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../lib/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { InternshipCard } from './InternshipCard.tsx';
import type {
  AppView,
  ApplicationStatus,
  CategoryRecord,
  InternshipItem,
  SkillRecord,
  StudentDashboardData,
} from '../types/codexa.ts';

interface StudentDashboardProps {
  activeSection: 'dashboard' | 'applications' | 'saved' | 'profile';
  dashboardData: StudentDashboardData | null;
  loading: boolean;
  error: string;
  categories: CategoryRecord[];
  skillsList: SkillRecord[];
  onRefreshDashboard: () => Promise<void>;
  onNavigate: (view: AppView) => void;
  onApply: (internship: InternshipItem) => void;
  onToggleSave: (internshipId: number) => void;
  onViewDetails: (internship: InternshipItem) => void;
}

function StatusBadge({ status }: { status: ApplicationStatus }) {
  if (status === 'Selected') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
        <Award className="w-3.5 h-3.5" />
        Selected
      </span>
    );
  }
  if (status === 'Shortlisted') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
        <CheckCircle2 className="w-3.5 h-3.5" />
        Shortlisted
      </span>
    );
  }
  if (status === 'Rejected') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800">
        <XCircle className="w-3.5 h-3.5" />
        Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
      <Clock className="w-3.5 h-3.5" />
      Pending
    </span>
  );
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  activeSection,
  dashboardData,
  loading,
  error,
  categories,
  skillsList,
  onRefreshDashboard,
  onNavigate,
  onApply,
  onToggleSave,
  onViewDetails,
}) => {
  const { refreshUser } = useAuth();

  // Profile editor state
  const [fullName, setFullName] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [degree, setDegree] = useState('');
  const [branch, setBranch] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('Beginner');
  const [experienceSummary, setExperienceSummary] = useState('');
  const [preferredLocation, setPreferredLocation] = useState('');
  const [preferredWorkMode, setPreferredWorkMode] = useState('Any');
  const [bio, setBio] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [customSkill, setCustomSkill] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  useEffect(() => {
    if (!dashboardData) return;
    setFullName(dashboardData.user.fullName);
    setCollegeName(dashboardData.profile.collegeName);
    setDegree(dashboardData.profile.degree || 'B.Tech');
    setBranch(dashboardData.profile.branch);
    setAcademicYear(dashboardData.profile.academicYear || '3rd Year');
    setExperienceLevel(dashboardData.profile.experienceLevel || 'Beginner');
    setExperienceSummary(dashboardData.profile.experienceSummary);
    setPreferredLocation(dashboardData.profile.preferredLocation);
    setPreferredWorkMode(dashboardData.profile.preferredWorkMode || 'Any');
    setBio(dashboardData.profile.bio);
    setGithubUrl(dashboardData.profile.githubUrl);
    setLinkedinUrl(dashboardData.profile.linkedinUrl);
    setSelectedSkills(dashboardData.skills);
    setSelectedInterests(dashboardData.profile.interests);
  }, [dashboardData]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    setSavingProfile(true);
    try {
      await apiFetch('/api/student/profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName,
          collegeName,
          degree,
          branch,
          academicYear,
          experienceLevel,
          experienceSummary,
          interests: selectedInterests,
          preferredLocation,
          preferredWorkMode,
          bio,
          githubUrl,
          linkedinUrl,
          skills: selectedSkills,
        }),
      });
      await Promise.all([refreshUser(), onRefreshDashboard()]);
      setProfileMsg('Profile saved and AI recommendations recalculated.');
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleQuickAddSkill = async (skillName: string) => {
    if (!dashboardData) return;
    const nextSkills = Array.from(new Set([...dashboardData.skills, skillName]));
    try {
      await apiFetch('/api/student/profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName: dashboardData.user.fullName,
          ...dashboardData.profile,
          skills: nextSkills,
        }),
      });
      await Promise.all([refreshUser(), onRefreshDashboard()]);
    } catch {
      // silent fallback
    }
  };

  const handleMarkAllNotifs = async () => {
    try {
      await apiFetch('/api/student/notifications/read-all', { method: 'POST' });
      await onRefreshDashboard();
    } catch {
      // ignore
    }
  };

  if (loading && !dashboardData) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error || !dashboardData) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-14 text-center space-y-3">
        <p className="text-sm font-medium text-red-600 dark:text-red-400">
          {error || 'Unable to load dashboard.'}
        </p>
        <button
          type="button"
          onClick={() => onRefreshDashboard()}
          className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  const appliedIds = dashboardData.applications.map((a) => a.internshipId);
  const topMatch = dashboardData.topMatches[0] ?? null;

  // Profile Editor View
  if (activeSection === 'profile') {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Student Profile & Preferences
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Changes immediately recalculate your weighted internship match percentages.
            </p>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Profile Completion
            </div>
            <div className="font-mono text-xl font-bold text-blue-700 dark:text-blue-400 tabular-nums">
              {dashboardData.completionPercentage}%
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                College / University
              </label>
              <input
                type="text"
                value={collegeName}
                onChange={(e) => setCollegeName(e.target.value)}
                placeholder="Your institute name"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Degree
              </label>
              <input
                type="text"
                value={degree}
                onChange={(e) => setDegree(e.target.value)}
                placeholder="B.Tech / BCA / M.Sc."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Academic Branch
              </label>
              <input
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder="Computer Science"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Current Year
              </label>
              <select
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              >
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
                <option value="Final / Postgrad">Final / Postgrad</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Experience Level
              </label>
              <select
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Preferred Location
              </label>
              <input
                type="text"
                value={preferredLocation}
                onChange={(e) => setPreferredLocation(e.target.value)}
                placeholder="Bengaluru / Mumbai / Remote"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Preferred Work Mode
              </label>
              <select
                value={preferredWorkMode}
                onChange={(e) => setPreferredWorkMode(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              >
                <option value="Any">Any</option>
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="On-site">On-site</option>
              </select>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Skills ({selectedSkills.length} selected)
            </label>
            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
              {Array.from(
                new Set([...skillsList.map((s) => s.name), ...selectedSkills]),
              ).map((name) => {
                const active = selectedSkills.includes(name);
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() =>
                      setSelectedSkills((prev) =>
                        prev.includes(name)
                          ? prev.filter((x) => x !== name)
                          : [...prev, name],
                      )
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border cursor-pointer ${
                      active
                        ? 'bg-blue-700 border-blue-700 text-white'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />}
                    <span>{name}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={customSkill}
                onChange={(e) => setCustomSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const clean = customSkill.trim();
                    if (clean && !selectedSkills.includes(clean)) {
                      setSelectedSkills((p) => [...p, clean]);
                    }
                    setCustomSkill('');
                  }
                }}
                placeholder="Add custom skill..."
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => {
                  const clean = customSkill.trim();
                  if (clean && !selectedSkills.includes(clean)) {
                    setSelectedSkills((p) => [...p, clean]);
                  }
                  setCustomSkill('');
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Add
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Domain Interests
            </label>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => {
                const active = selectedInterests.includes(cat.name);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() =>
                      setSelectedInterests((prev) =>
                        prev.includes(cat.name)
                          ? prev.filter((x) => x !== cat.name)
                          : [...prev, cat.name],
                      )
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium border cursor-pointer ${
                      active
                        ? 'bg-indigo-700 border-indigo-700 text-white'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />}
                    <span>{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Short Bio & Career Goal
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Brief summary of projects and internship goals..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Project / Experience Summary
              </label>
              <textarea
                rows={3}
                value={experienceSummary}
                onChange={(e) => setExperienceSummary(e.target.value)}
                placeholder="Hackathons, lab coursework, or prior internships..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                GitHub Profile URL (Optional)
              </label>
              <input
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/username"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                LinkedIn Profile URL (Optional)
              </label>
              <input
                type="url"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://linkedin.com/in/username"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {profileErr && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">
              {profileErr}
            </p>
          )}
          {profileMsg && (
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
              {profileMsg}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Back to Dashboard
            </button>
            <button
              type="submit"
              disabled={savingProfile}
              className="px-6 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
            >
              {savingProfile ? 'Saving & Recalculating...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  // Applied Internships View
  if (activeSection === 'applications') {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Applied Internships
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Track your application statuses across Pending, Shortlisted, Selected, and Rejected stages.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Explore More Roles
          </button>
        </div>

        {dashboardData.applications.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
            <Send className="w-8 h-8 text-slate-400 mx-auto" />
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              No applications submitted yet
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Browse recommended roles and click Apply Now to start tracking your pipeline.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="px-5 py-2.5 rounded-xl bg-blue-700 text-white text-xs font-semibold cursor-pointer"
            >
              Browse Internships
            </button>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <th className="py-3.5 px-5">Internship & Company</th>
                    <th className="py-3.5 px-4">Location / Mode</th>
                    <th className="py-3.5 px-4 text-right">Match at Apply</th>
                    <th className="py-3.5 px-4">Applied Date</th>
                    <th className="py-3.5 px-5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {dashboardData.applications.map((app) => (
                    <tr
                      key={app.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-4 px-5">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {app.title}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {app.companyName} · {app.stipendDisplay}
                        </div>
                      </td>
                      <td className="py-4 px-4 text-xs text-slate-600 dark:text-slate-300">
                        {app.location} ({app.workMode})
                      </td>
                      <td className="py-4 px-4 text-right font-mono font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                        {app.matchScoreAtApply}%
                      </td>
                      <td className="py-4 px-4 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {new Date(app.appliedAt).toLocaleDateString()}
                      </td>
                      <td className="py-4 px-5 text-right">
                        <StatusBadge status={app.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Saved Internships View
  if (activeSection === 'saved') {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Saved Internships
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Bookmarked roles ranked with your live match percentages.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer"
          >
            Explore More
          </button>
        </div>

        {dashboardData.savedInternships.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
            <Bookmark className="w-8 h-8 text-slate-400 mx-auto" />
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              No saved internships yet
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Click Save on any internship card to bookmark it for comparison.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="px-5 py-2.5 rounded-xl bg-blue-700 text-white text-xs font-semibold cursor-pointer"
            >
              Find Internships
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {dashboardData.savedInternships.map((item) => (
              <InternshipCard
                key={item.id}
                internship={item}
                isApplied={appliedIds.includes(item.id)}
                isSaved={true}
                onApply={onApply}
                onToggleSave={onToggleSave}
                onViewDetails={onViewDetails}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  // Primary Personalized Dashboard View
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Welcome & Profile Completion Banner */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
            Student Workspace · {dashboardData.profile.collegeName || 'Complete your college details'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Welcome back, {dashboardData.user.fullName}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {dashboardData.profile.degree} {dashboardData.profile.branch} ·{' '}
            {dashboardData.profile.academicYear || 'Year not set'} · Preferred:{' '}
            {dashboardData.profile.preferredLocation || 'Any Location'} (
            {dashboardData.profile.preferredWorkMode})
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="min-w-52 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600 dark:text-slate-300">
                Profile Completion
              </span>
              <span className="font-mono font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                {dashboardData.completionPercentage}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-700 to-indigo-600 transition-all"
                style={{ width: `${dashboardData.completionPercentage}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Profile</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Recommended Roles (60%+)
          </div>
          <div className="mt-2 font-mono text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {dashboardData.metrics.recommendedCount}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('applications')}
          className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-blue-400 transition-colors cursor-pointer"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Applications Submitted
          </div>
          <div className="mt-2 font-mono text-2xl sm:text-3xl font-bold text-blue-700 dark:text-blue-400 tabular-nums">
            {dashboardData.metrics.applicationsCount}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('saved')}
          className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-indigo-400 transition-colors cursor-pointer"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Saved Internships
          </div>
          <div className="mt-2 font-mono text-2xl sm:text-3xl font-bold text-indigo-700 dark:text-indigo-400 tabular-nums">
            {dashboardData.metrics.savedCount}
          </div>
        </button>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Highest Match Score
          </div>
          <div className="mt-2 font-mono text-2xl sm:text-3xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {dashboardData.metrics.topMatchPercentage}%
          </div>
        </div>
      </div>

      {/* Charts & Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Top 5 Match Comparison Chart */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Top Internship Match Comparison
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Weighted score across your highest-ranked opportunities
              </p>
            </div>
            <TrendingUp className="w-4 h-4 text-blue-700 dark:text-blue-400" />
          </div>

          <div className="space-y-3.5 pt-2">
            {dashboardData.topMatches.slice(0, 5).map((item) => (
              <div key={item.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                    {item.title} · <span className="text-slate-500">{item.companyName}</span>
                  </span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums shrink-0">
                    {item.match.finalScore}%
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-700 to-indigo-600"
                    style={{ width: `${item.match.finalScore}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* #1 Match Factor Breakdown + Skills Overview */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Best Match Factor Breakdown
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {topMatch
                ? `${topMatch.title} at ${topMatch.companyName}`
                : 'Add skills to see factor scores'}
            </p>
          </div>

          {topMatch && (
            <div className="flex items-center gap-5">
              {/* SVG Circular Gauge */}
              <div className="relative w-24 h-24 shrink-0">
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="10"
                    className="text-slate-100 dark:text-slate-800"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="#1E40AF"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={`${2 * Math.PI * 40}`}
                    strokeDashoffset={`${2 * Math.PI * 40 * (1 - topMatch.match.finalScore / 100)}`}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                    {topMatch.match.finalScore}%
                  </span>
                  <span className="text-[10px] text-slate-500">Match</span>
                </div>
              </div>

              <div className="flex-1 grid grid-cols-2 gap-2.5 text-xs">
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Skills (50%)</div>
                  <div className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                    {topMatch.match.skillsScore}%
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Domain (20%)</div>
                  <div className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                    {topMatch.match.interestScore}%
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Exp (15%)</div>
                  <div className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                    {topMatch.match.experienceScore}%
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Location (15%)</div>
                  <div className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                    {topMatch.match.locationScore}%
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Student Skills Overview */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Your Active Skills ({dashboardData.skills.length})
              </span>
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="text-blue-700 dark:text-blue-400 font-medium hover:underline cursor-pointer"
              >
                Manage
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {dashboardData.skills.length === 0 ? (
                <span className="text-xs text-slate-500">
                  No skills added yet—edit profile to add skills.
                </span>
              ) : (
                dashboardData.skills.map((s) => (
                  <span
                    key={s}
                    className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    {s}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Recommended Skills to Learn */}
      {dashboardData.recommendedSkillsToLearn.length > 0 && (
        <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/60 dark:bg-indigo-950/30 p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-700 dark:text-indigo-400" />
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Recommended Skills to Learn Next
              </h2>
            </div>
            <span className="text-xs text-slate-600 dark:text-slate-400">
              High-demand missing skills from your top-ranked matches
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {dashboardData.recommendedSkillsToLearn.map((gap) => (
              <div
                key={gap.skill}
                className="rounded-xl border border-indigo-200/80 dark:border-indigo-800 bg-white dark:bg-slate-900 p-3.5 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    {gap.skill}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    Required in {gap.demandCount} top {gap.demandCount === 1 ? 'role' : 'roles'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleQuickAddSkill(gap.skill)}
                  title="Mark skill as learned & recalculate scores"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>I Know This</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top Matching Opportunities */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Top Matching Internships
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ranked from highest to lowest calculated match percentage
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
          >
            View all in Explorer →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {dashboardData.topMatches.slice(0, 4).map((item, idx) => (
            <InternshipCard
              key={item.id}
              internship={item}
              isApplied={appliedIds.includes(item.id)}
              isSaved={dashboardData.savedIds.includes(item.id)}
              onApply={onApply}
              onToggleSave={onToggleSave}
              onViewDetails={onViewDetails}
              showMatchBreakdownByDefault={idx === 0}
            />
          ))}
        </div>
      </div>

      {/* Recently Viewed + Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Recently Viewed Internships
          </h2>
          {dashboardData.recentlyViewed.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Open Details on any internship card to inspect it and track your recently viewed history here.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {dashboardData.recentlyViewed.map((rv) => (
                <div
                  key={rv.id}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {rv.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {rv.companyName} · {rv.location} ·{' '}
                      <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                        {rv.match.finalScore}% Match
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onViewDetails(rv)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 shrink-0 cursor-pointer"
                  >
                    Reopen
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Recent Notifications
              </h2>
            </div>
            {dashboardData.notifications.some((n) => !n.isRead) && (
              <button
                type="button"
                onClick={handleMarkAllNotifs}
                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Mark all read
              </button>
            )}
          </div>
          {dashboardData.notifications.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Application status updates and profile insights will appear here.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-64 overflow-y-auto">
              {dashboardData.notifications.slice(0, 6).map((n) => (
                <div key={n.id} className="py-2.5 space-y-0.5">
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">
                    {n.title}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {n.message}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
