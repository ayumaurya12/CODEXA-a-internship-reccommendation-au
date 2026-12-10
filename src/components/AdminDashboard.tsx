import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Edit3,
  Plus,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import type {
  AdminOverviewData,
  AppView,
  ApplicationStatus,
  InternshipItem,
} from '../types/codexa.ts';

interface AdminDashboardProps {
  onNavigate: (view: AppView) => void;
  onRefreshPublicMeta: () => Promise<void>;
}

type AdminTab = 'overview' | 'internships' | 'applications' | 'students' | 'taxonomy';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onNavigate,
  onRefreshPublicMeta,
}) => {
  const { user } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Internship Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formCompany, setFormCompany] = useState('');
  const [formDomain, setFormDomain] = useState('Full-Stack Web Development');
  const [formDescription, setFormDescription] = useState('');
  const [formResponsibilities, setFormResponsibilities] = useState('');
  const [formStipend, setFormStipend] = useState('18000');
  const [formDuration, setFormDuration] = useState('3');
  const [formLocation, setFormLocation] = useState('Bengaluru');
  const [formWorkMode, setFormWorkMode] = useState('Hybrid');
  const [formExperience, setFormExperience] = useState('Beginner');
  const [formBranches, setFormBranches] = useState('Computer Science, Information Technology');
  const [formSkills, setFormSkills] = useState<string[]>(['React', 'TypeScript']);
  const [formIsActive, setFormIsActive] = useState(true);
  const [savingInternship, setSavingInternship] = useState(false);

  // Taxonomy inputs
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCategory, setNewSkillCategory] = useState('Technical');
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  // Student search filter
  const [studentFilter, setStudentFilter] = useState('');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch<AdminOverviewData>('/api/admin/overview');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin console.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === 'admin') {
      void loadOverview();
    } else {
      setLoading(false);
    }
  }, [user, loadOverview]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="rounded-2xl border border-red-200 dark:border-red-900 bg-white dark:bg-slate-900 p-8 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-red-600 mx-auto" />
          <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Administrator Access Required
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            This console is restricted to platform administrators. Student accounts cannot access admin operations.
          </p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('admin-login')}
              className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
            >
              Admin Login
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Go Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const openCreateModal = () => {
    setEditingId(null);
    setFormTitle('');
    setFormCompany('');
    setFormDomain(data?.categories[0]?.name ?? 'Full-Stack Web Development');
    setFormDescription('');
    setFormResponsibilities('');
    setFormStipend('18000');
    setFormDuration('3');
    setFormLocation('Bengaluru');
    setFormWorkMode('Hybrid');
    setFormExperience('Beginner');
    setFormBranches('Computer Science, Information Technology');
    setFormSkills(['React', 'TypeScript']);
    setFormIsActive(true);
    setModalOpen(true);
  };

  const openEditModal = (item: InternshipItem) => {
    setEditingId(item.id);
    setFormTitle(item.title);
    setFormCompany(item.companyName);
    setFormDomain(item.domain);
    setFormDescription(item.description);
    setFormResponsibilities(item.responsibilities);
    setFormStipend(String(item.stipendAmount));
    setFormDuration(String(item.durationMonths));
    setFormLocation(item.location);
    setFormWorkMode(item.workMode);
    setFormExperience(item.experienceRequired);
    setFormBranches(item.preferredBranches.join(', '));
    setFormSkills(item.requiredSkills);
    setFormIsActive(item.isActive);
    setModalOpen(true);
  };

  const handleSaveInternship = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingInternship(true);
    try {
      const payload = {
        title: formTitle,
        companyName: formCompany,
        domain: formDomain,
        description: formDescription,
        responsibilities: formResponsibilities || formDescription,
        stipendAmount: Number(formStipend) || 0,
        durationMonths: Number(formDuration) || 3,
        location: formLocation,
        workMode: formWorkMode,
        experienceRequired: formExperience,
        preferredBranches: formBranches
          .split(',')
          .map((b) => b.trim())
          .filter(Boolean),
        requiredSkills: formSkills,
        isActive: formIsActive,
      };

      if (editingId) {
        await apiFetch(`/api/admin/internships/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/admin/internships', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      await Promise.all([loadOverview(), onRefreshPublicMeta()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save internship.');
    } finally {
      setSavingInternship(false);
    }
  };

  const handleDeleteInternship = async (id: number) => {
    try {
      await apiFetch(`/api/admin/internships/${id}`, { method: 'DELETE' });
      await Promise.all([loadOverview(), onRefreshPublicMeta()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const handleStatusChange = async (appId: number, status: ApplicationStatus) => {
    try {
      await apiFetch(`/api/admin/applications/${appId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed.');
    }
  };

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkillName.trim()) return;
    try {
      await apiFetch('/api/admin/skills', {
        method: 'POST',
        body: JSON.stringify({ name: newSkillName.trim(), category: newSkillCategory }),
      });
      setNewSkillName('');
      await Promise.all([loadOverview(), onRefreshPublicMeta()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add skill.');
    }
  };

  const handleDeleteSkill = async (id: number) => {
    try {
      await apiFetch(`/api/admin/skills/${id}`, { method: 'DELETE' });
      await Promise.all([loadOverview(), onRefreshPublicMeta()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete skill.');
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      await apiFetch('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({ name: newCatName.trim(), description: newCatDesc.trim() }),
      });
      setNewCatName('');
      setNewCatDesc('');
      await Promise.all([loadOverview(), onRefreshPublicMeta()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add category.');
    }
  };

  const handleDeleteCategory = async (id: number) => {
    try {
      await apiFetch(`/api/admin/categories/${id}`, { method: 'DELETE' });
      await Promise.all([loadOverview(), onRefreshPublicMeta()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete category.');
    }
  };

  if (loading && !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
        <div className="h-64 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
      </div>
    );
  }

  const statusCounts = {
    Pending: data?.applications.filter((a) => a.status === 'Pending').length ?? 0,
    Shortlisted: data?.applications.filter((a) => a.status === 'Shortlisted').length ?? 0,
    Selected: data?.applications.filter((a) => a.status === 'Selected').length ?? 0,
    Rejected: data?.applications.filter((a) => a.status === 'Rejected').length ?? 0,
  };

  const domainCounts = new Map<string, number>();
  for (const item of data?.internships ?? []) {
    domainCounts.set(item.domain, (domainCounts.get(item.domain) ?? 0) + 1);
  }

  const filteredStudents = (data?.students ?? []).filter((s) => {
    if (!studentFilter.trim()) return true;
    const q = studentFilter.toLowerCase();
    return (
      s.fullName.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      (s.collegeName ?? '').toLowerCase().includes(q) ||
      (s.branch ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">
            Protected Coordinator Workspace
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            CODEXA Admin Console
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap rounded-xl bg-slate-100 dark:bg-slate-900 p-1 gap-1 border border-slate-200 dark:border-slate-800">
            {(
              [
                ['overview', 'Overview'],
                ['internships', 'Internships'],
                ['applications', 'Applications'],
                ['students', 'Students'],
                ['taxonomy', 'Skills & Categories'],
              ] as Array<[AdminTab, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  tab === key
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Internship</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-xs font-medium text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* TAB 1: Overview */}
      {tab === 'overview' && data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Active Internships
              </div>
              <div className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {data.stats.activeInternships}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Registered Students
              </div>
              <div className="mt-1 font-mono text-2xl font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                {data.stats.registeredStudents}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Total Applications
              </div>
              <div className="mt-1 font-mono text-2xl font-bold text-indigo-700 dark:text-indigo-400 tabular-nums">
                {data.stats.totalApplications}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Tracked Skills
              </div>
              <div className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {data.stats.trackedSkills}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Categories
              </div>
              <div className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {data.stats.domainsCount}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Application Pipeline Breakdown
              </h2>
              <div className="space-y-3">
                {Object.entries(statusCounts).map(([status, count]) => {
                  const total = Math.max(1, data.applications.length);
                  const pct = Math.round((count / total) * 100);
                  return (
                    <div key={status} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {status}
                        </span>
                        <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-blue-700"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Internships by Domain
              </h2>
              <div className="space-y-2.5">
                {Array.from(domainCounts.entries()).map(([dom, cnt]) => (
                  <div
                    key={dom}
                    className="flex items-center justify-between text-xs py-1 border-b border-slate-100 dark:border-slate-800 last:border-0"
                  >
                    <span className="text-slate-700 dark:text-slate-300">{dom}</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                      {cnt}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Contact Inquiries */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Recent Contact Inquiries
            </h2>
            {data.messages.length === 0 ? (
              <p className="text-xs text-slate-500">No contact inquiries received yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.messages.map((m) => (
                  <div key={m.id} className="py-3 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {m.subject} — {m.name} ({m.email})
                      </span>
                      <span className="text-slate-400 tabular-nums">
                        {new Date(m.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-400">{m.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Internships Management */}
      {tab === 'internships' && data && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-5">Internship & Company</th>
                  <th className="py-3.5 px-4">Domain</th>
                  <th className="py-3.5 px-4">Location / Mode</th>
                  <th className="py-3.5 px-4">Stipend</th>
                  <th className="py-3.5 px-4">State</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {data.internships.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-5">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {item.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {item.companyName} · {item.requiredSkills.slice(0, 3).join(', ')}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700 dark:text-slate-300">
                      {item.domain}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-400">
                      {item.location} ({item.workMode})
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono text-slate-900 dark:text-white tabular-nums">
                      {item.stipendDisplay}
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <span
                        className={`px-2 py-0.5 rounded-md font-medium ${
                          item.isActive
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                        }`}
                      >
                        {item.isActive ? 'Active' : 'Hidden'}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          aria-label={`Edit ${item.title}`}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteInternship(item.id)}
                          aria-label={`Delete ${item.title}`}
                          className="p-1.5 rounded-lg border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Applications Review */}
      {tab === 'applications' && data && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-5">Student</th>
                  <th className="py-3.5 px-4">Internship</th>
                  <th className="py-3.5 px-4 text-right">Match Score</th>
                  <th className="py-3.5 px-4">Applied</th>
                  <th className="py-3.5 px-5 text-right">Update Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {data.applications.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-5">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {app.studentName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {app.studentEmail}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-900 dark:text-white">
                        {app.internshipTitle}
                      </div>
                      <div className="text-xs text-slate-500">{app.companyName}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                      {app.matchScoreAtApply}%
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 tabular-nums">
                      {new Date(app.appliedAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <select
                        value={app.status}
                        onChange={(e) =>
                          handleStatusChange(app.id, e.target.value as ApplicationStatus)
                        }
                        aria-label={`Status for ${app.studentName}`}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-white"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Shortlisted">Shortlisted</option>
                        <option value="Selected">Selected</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: Registered Students */}
      {tab === 'students' && data && (
        <div className="space-y-4">
          <input
            type="text"
            value={studentFilter}
            onChange={(e) => setStudentFilter(e.target.value)}
            placeholder="Filter students by name, email, college, or branch..."
            className="w-full max-w-md rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2 text-sm text-slate-900 dark:text-white"
          />

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <th className="py-3.5 px-5">Student</th>
                    <th className="py-3.5 px-4">College & Degree</th>
                    <th className="py-3.5 px-4">Branch & Year</th>
                    <th className="py-3.5 px-4">Skills</th>
                    <th className="py-3.5 px-5">Preferred Location</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {filteredStudents.map((stu) => (
                    <tr key={stu.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3.5 px-5">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {stu.fullName}
                        </div>
                        <div className="text-xs text-slate-500">{stu.email}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700 dark:text-slate-300">
                        <div>{stu.collegeName || '—'}</div>
                        <div className="text-slate-500">{stu.degree || '—'}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700 dark:text-slate-300">
                        <div>{stu.branch || '—'}</div>
                        <div className="text-slate-500">
                          {stu.academicYear || '—'} · {stu.experienceLevel || 'Beginner'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 max-w-xs">
                        {stu.skills.length > 0 ? stu.skills.join(', ') : 'None listed'}
                      </td>
                      <td className="py-3.5 px-5 text-xs text-slate-600 dark:text-slate-300">
                        {stu.preferredLocation || 'Any'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: Skills & Categories */}
      {tab === 'taxonomy' && data && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Manage Skills ({data.skills.length})
            </h2>
            <form onSubmit={handleAddSkill} className="flex gap-2">
              <input
                type="text"
                required
                value={newSkillName}
                onChange={(e) => setNewSkillName(e.target.value)}
                placeholder="Skill name (e.g. GraphQL)"
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
              <select
                value={newSkillCategory}
                onChange={(e) => setNewSkillCategory(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-white"
              >
                <option value="Programming">Programming</option>
                <option value="Web">Web</option>
                <option value="AI/ML">AI/ML</option>
                <option value="Data">Data</option>
                <option value="Cloud">Cloud</option>
                <option value="Design">Design</option>
                <option value="Security">Security</option>
                <option value="Technical">Technical</option>
              </select>
              <button
                type="submit"
                className="px-3.5 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer"
              >
                Add
              </button>
            </form>

            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {data.skills.map((s) => (
                <div
                  key={s.id}
                  className="py-2 flex items-center justify-between text-xs"
                >
                  <span>
                    <strong className="text-slate-900 dark:text-white">{s.name}</strong>{' '}
                    <span className="text-slate-500">· {s.category}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteSkill(s.id)}
                    aria-label={`Delete skill ${s.name}`}
                    className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Manage Internship Categories ({data.categories.length})
            </h2>
            <form onSubmit={handleAddCategory} className="space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Category name (e.g. Blockchain Engineering)"
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-lg bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Add
                </button>
              </div>
              <input
                type="text"
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                placeholder="Short category description (optional)"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </form>

            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {data.categories.map((c) => (
                <div
                  key={c.id}
                  className="py-2.5 flex items-start justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {c.name}
                    </div>
                    {c.description && (
                      <div className="text-slate-500">{c.description}</div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(c.id)}
                    aria-label={`Delete category ${c.name}`}
                    className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Internship Modal */}
      {modalOpen && data && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveInternship}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {editingId ? 'Edit Internship' : 'Add New Internship'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Internship Title *
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Company Name *
                </label>
                <input
                  type="text"
                  required
                  value={formCompany}
                  onChange={(e) => setFormCompany(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Domain *
                </label>
                <select
                  value={formDomain}
                  onChange={(e) => setFormDomain(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                >
                  {data.categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Location *
                </label>
                <input
                  type="text"
                  required
                  value={formLocation}
                  onChange={(e) => setFormLocation(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Work Mode
                </label>
                <select
                  value={formWorkMode}
                  onChange={(e) => setFormWorkMode(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                >
                  <option value="Remote">Remote</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="On-site">On-site</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Experience Required
                </label>
                <select
                  value={formExperience}
                  onChange={(e) => setFormExperience(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Monthly Stipend (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={formStipend}
                  onChange={(e) => setFormStipend(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Duration (Months)
                </label>
                <input
                  type="number"
                  min="1"
                  max="12"
                  value={formDuration}
                  onChange={(e) => setFormDuration(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Preferred Branches (comma-separated)
              </label>
              <input
                type="text"
                value={formBranches}
                onChange={(e) => setFormBranches(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Required Skills ({formSkills.length} selected)
              </label>
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                {data.skills.map((s) => {
                  const active = formSkills.includes(s.name);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() =>
                        setFormSkills((prev) =>
                          prev.includes(s.name)
                            ? prev.filter((x) => x !== s.name)
                            : [...prev, s.name],
                        )
                      }
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium border cursor-pointer ${
                        active
                          ? 'bg-blue-700 border-blue-700 text-white'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" />}
                      <span>{s.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Description *
              </label>
              <textarea
                required
                rows={3}
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Responsibilities
              </label>
              <textarea
                rows={2}
                value={formResponsibilities}
                onChange={(e) => setFormResponsibilities(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={formIsActive}
                onChange={(e) => setFormIsActive(e.target.checked)}
              />
              <span>Active & visible to students</span>
            </label>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingInternship}
                className="px-5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
              >
                {savingInternship ? 'Saving...' : editingId ? 'Save Changes' : 'Create Internship'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
