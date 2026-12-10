import React, { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { apiFetch } from './lib/api.ts';
import { Navbar } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { InternshipExplorer } from './components/InternshipExplorer.tsx';
import { AuthPages } from './components/AuthPages.tsx';
import { StudentDashboard } from './components/StudentDashboard.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { InfoPages } from './components/InfoPages.tsx';
import { InternshipModals } from './components/InternshipCard.tsx';
import type {
  AppView,
  CategoryRecord,
  InternshipItem,
  PlatformStats,
  SkillRecord,
  StudentDashboardData,
} from './types/codexa.ts';

function CodexaShell() {
  const { user, loading: authLoading } = useAuth();
  const [view, setView] = useState<AppView>('home');
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [skillsList, setSkillsList] = useState<SkillRecord[]>([]);
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [featuredInternships, setFeaturedInternships] = useState<InternshipItem[]>([]);
  const [dashboardData, setDashboardData] = useState<StudentDashboardData | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState('');

  const [detailItem, setDetailItem] = useState<InternshipItem | null>(null);
  const [applyItem, setApplyItem] = useState<InternshipItem | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null);

  const showToast = useCallback((msg: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const loadPublicMeta = useCallback(async () => {
    try {
      const [meta, list] = await Promise.all([
        apiFetch<{
          skills: SkillRecord[];
          categories: CategoryRecord[];
          stats: PlatformStats;
        }>('/api/meta'),
        apiFetch<{ internships: InternshipItem[] }>('/api/internships?sort=newest'),
      ]);
      setSkillsList(meta.skills);
      setCategories(meta.categories);
      setStats(meta.stats);
      setFeaturedInternships(list.internships);
    } catch {
      // gracefully handled by individual views
    }
  }, []);

  const loadStudentDashboard = useCallback(async () => {
    if (!user || user.role !== 'student') {
      setDashboardData(null);
      return;
    }
    setDashboardLoading(true);
    setDashboardError('');
    try {
      const data = await apiFetch<StudentDashboardData>('/api/student/dashboard');
      setDashboardData(data);
    } catch (err) {
      setDashboardError(
        err instanceof Error ? err.message : 'Unable to load dashboard.',
      );
    } finally {
      setDashboardLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadPublicMeta();
  }, [loadPublicMeta]);

  useEffect(() => {
    if (user?.role === 'student') {
      void loadStudentDashboard();
      if (view === 'login' || view === 'register' || view === 'forgot-password') {
        setView('dashboard');
      }
    } else if (user?.role === 'admin') {
      if (view === 'admin-login' || view === 'login') {
        setView('admin');
      }
    } else {
      setDashboardData(null);
    }
  }, [user, loadStudentDashboard, view]);

  const navigate = useCallback((nextView: AppView) => {
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleViewDetails = async (item: InternshipItem) => {
    setDetailItem(item);
    try {
      const res = await apiFetch<{ internship: InternshipItem }>(
        `/api/internships/${item.id}`,
      );
      setDetailItem(res.internship);
      if (user?.role === 'student') {
        void loadStudentDashboard();
      }
    } catch {
      // keep initial item in modal
    }
  };

  const handleOpenApply = (item: InternshipItem) => {
    if (!user) {
      showToast('Please sign in or register to apply for internships.', 'err');
      navigate('login');
      return;
    }
    if (user.role !== 'student') {
      showToast('Only student accounts can submit internship applications.', 'err');
      return;
    }
    setDetailItem(null);
    setApplyItem(item);
  };

  const handleSubmitApplication = async (
    internshipId: number,
    coverNote: string,
  ) => {
    await apiFetch('/api/student/applications', {
      method: 'POST',
      body: JSON.stringify({ internshipId, coverNote }),
    });
    showToast('Application submitted successfully.');
    await loadStudentDashboard();
  };

  const handleToggleSave = async (internshipId: number) => {
    if (!user) {
      showToast('Sign in to bookmark internships.', 'err');
      navigate('login');
      return;
    }
    if (user.role !== 'student') {
      showToast('Only student accounts can save internships.', 'err');
      return;
    }
    try {
      const res = await apiFetch<{ saved: boolean }>('/api/student/saved', {
        method: 'POST',
        body: JSON.stringify({ internshipId }),
      });
      showToast(res.saved ? 'Internship saved to your list.' : 'Removed from saved list.');
      await loadStudentDashboard();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save.', 'err');
    }
  };

  const handleMarkAllNotifsRead = async () => {
    try {
      await apiFetch('/api/student/notifications/read-all', { method: 'POST' });
      await loadStudentDashboard();
    } catch {
      // ignore
    }
  };

  const appliedIds = dashboardData?.applications.map((a) => a.internshipId) ?? [];
  const savedIds = dashboardData?.savedIds ?? [];

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <div className="text-sm font-medium text-slate-600 dark:text-slate-300">
          Loading CODEXA...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Navbar
        currentView={view}
        onNavigate={navigate}
        notifications={dashboardData?.notifications ?? []}
        onMarkAllRead={handleMarkAllNotifsRead}
      />

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl border shadow-lg text-xs font-semibold ${
            toast.type === 'ok'
              ? 'bg-slate-900 dark:bg-blue-700 border-slate-800 dark:border-blue-600 text-white'
              : 'bg-red-600 border-red-500 text-white'
          }`}
        >
          {toast.msg}
        </div>
      )}

      <main className="flex-1">
        {view === 'home' && (
          <LandingPage
            featuredInternships={featuredInternships}
            stats={stats}
            onNavigate={navigate}
            onSelectInternship={handleViewDetails}
          />
        )}

        {view === 'explore' && (
          <InternshipExplorer
            categories={categories}
            skillsList={skillsList}
            appliedIds={appliedIds}
            savedIds={savedIds}
            searchHistory={dashboardData?.searchHistory ?? []}
            onApply={handleOpenApply}
            onToggleSave={handleToggleSave}
            onViewDetails={handleViewDetails}
            onNavigate={navigate}
          />
        )}

        {(view === 'how-it-works' || view === 'about' || view === 'contact') && (
          <InfoPages page={view} onNavigate={navigate} />
        )}

        {(view === 'login' ||
          view === 'register' ||
          view === 'forgot-password' ||
          view === 'admin-login') && (
          <AuthPages
            mode={view}
            categories={categories}
            skillsList={skillsList}
            onNavigate={navigate}
          />
        )}

        {(view === 'dashboard' ||
          view === 'applications' ||
          view === 'saved' ||
          view === 'profile') && (
          user?.role === 'student' ? (
            <StudentDashboard
              activeSection={view}
              dashboardData={dashboardData}
              loading={dashboardLoading}
              error={dashboardError}
              categories={categories}
              skillsList={skillsList}
              onRefreshDashboard={loadStudentDashboard}
              onNavigate={navigate}
              onApply={handleOpenApply}
              onToggleSave={handleToggleSave}
              onViewDetails={handleViewDetails}
            />
          ) : (
            <AuthPages
              mode="login"
              categories={categories}
              skillsList={skillsList}
              onNavigate={navigate}
            />
          )
        )}

        {view === 'admin' && (
          <AdminDashboard
            onNavigate={navigate}
            onRefreshPublicMeta={loadPublicMeta}
          />
        )}
      </main>

      <Footer onNavigate={navigate} />

      <InternshipModals
        detailItem={detailItem}
        applyItem={applyItem}
        isApplied={
          detailItem
            ? appliedIds.includes(detailItem.id)
            : applyItem
              ? appliedIds.includes(applyItem.id)
              : false
        }
        onCloseDetail={() => setDetailItem(null)}
        onCloseApply={() => setApplyItem(null)}
        onOpenApplyFromDetail={handleOpenApply}
        onSubmitApplication={handleSubmitApplication}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CodexaShell />
    </AuthProvider>
  );
}
