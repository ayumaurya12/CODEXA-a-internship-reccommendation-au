import React, { useCallback, useEffect, useState } from 'react';
import { History, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { apiFetch } from '../lib/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { InternshipCard } from './InternshipCard.tsx';
import type {
  AppView,
  CategoryRecord,
  InternshipItem,
  RecommendedSkillGap,
  SearchHistoryItem,
  SkillRecord,
} from '../types/codexa.ts';

interface InternshipExplorerProps {
  categories: CategoryRecord[];
  skillsList: SkillRecord[];
  appliedIds: number[];
  savedIds: number[];
  searchHistory?: SearchHistoryItem[];
  onApply: (internship: InternshipItem) => void;
  onToggleSave: (internshipId: number) => void;
  onViewDetails: (internship: InternshipItem) => void;
  onNavigate: (view: AppView) => void;
}

export const InternshipExplorer: React.FC<InternshipExplorerProps> = ({
  categories,
  skillsList,
  appliedIds,
  savedIds,
  searchHistory = [],
  onApply,
  onToggleSave,
  onViewDetails,
  onNavigate,
}) => {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [domain, setDomain] = useState('All');
  const [skill, setSkill] = useState('all');
  const [location, setLocation] = useState('all');
  const [workMode, setWorkMode] = useState('All');
  const [minStipend, setMinStipend] = useState('0');
  const [maxDuration, setMaxDuration] = useState('0');
  const [sort, setSort] = useState(user?.role === 'student' ? 'relevance' : 'newest');

  const [items, setItems] = useState<InternshipItem[]>([]);
  const [skillGaps, setSkillGaps] = useState<RecommendedSkillGap[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchInternships = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (domain !== 'All') params.set('domain', domain);
      if (skill !== 'all') params.set('skill', skill);
      if (location !== 'all') params.set('location', location);
      if (workMode !== 'All') params.set('workMode', workMode);
      if (minStipend !== '0') params.set('minStipend', minStipend);
      if (maxDuration !== '0') params.set('maxDuration', maxDuration);
      params.set('sort', sort);

      const data = await apiFetch<{
        internships: InternshipItem[];
        recommendedSkillsToLearn: RecommendedSkillGap[];
      }>(`/api/internships?${params.toString()}`);

      setItems(data.internships);
      setSkillGaps(data.recommendedSkillsToLearn ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load internships.',
      );
    } finally {
      setLoading(false);
    }
  }, [query, domain, skill, location, workMode, minStipend, maxDuration, sort]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchInternships();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchInternships]);

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetchInternships();
    if (user?.role === 'student' && (query.trim() || domain !== 'All' || skill !== 'all')) {
      try {
        await apiFetch('/api/student/search-history', {
          method: 'POST',
          body: JSON.stringify({
            query: query.trim() || domain,
            filters: { domain, skill, location, workMode },
          }),
        });
      } catch {
        // non-blocking
      }
    }
  };

  const resetFilters = () => {
    setQuery('');
    setDomain('All');
    setSkill('all');
    setLocation('all');
    setWorkMode('All');
    setMinStipend('0');
    setMaxDuration('0');
    setSort(user?.role === 'student' ? 'relevance' : 'newest');
  };

  const uniqueLocations = ['Bengaluru', 'Mumbai', 'Hyderabad', 'Pune', 'Delhi NCR', 'Chennai', 'Remote'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
            Sample Demonstration Directory · Live Weighted Scoring
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Explore Internships
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {user?.role === 'student'
              ? 'Ranked against your skills, academic branch, experience, and location preferences.'
              : 'Sign in or register as a student to see personalized AI match scores on every listing.'}
          </p>
        </div>

        {!user && (
          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Create Profile for Match Scores
          </button>
        )}
      </div>

      {/* Search & Filter Panel */}
      <form
        onSubmit={handleSearchSubmit}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title, company, skill (e.g. React, Python, SQL)..."
              aria-label="Search internships"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Search
          </button>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Domain
            </label>
            <select
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-white"
            >
              <option value="All">All Domains</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Required Skill
            </label>
            <select
              value={skill}
              onChange={(e) => setSkill(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-white"
            >
              <option value="all">Any Skill</option>
              {skillsList.map((s) => (
                <option key={s.id} value={s.name.toLowerCase()}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Location
            </label>
            <select
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-white"
            >
              <option value="all">All Locations</option>
              {uniqueLocations.map((loc) => (
                <option key={loc} value={loc.toLowerCase()}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Work Mode
            </label>
            <select
              value={workMode}
              onChange={(e) => setWorkMode(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-white"
            >
              <option value="All">All Modes</option>
              <option value="Remote">Remote</option>
              <option value="Hybrid">Hybrid</option>
              <option value="On-site">On-site</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Min Stipend
            </label>
            <select
              value={minStipend}
              onChange={(e) => setMinStipend(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-white"
            >
              <option value="0">Any Stipend</option>
              <option value="10000">₹10,000+ / mo</option>
              <option value="15000">₹15,000+ / mo</option>
              <option value="20000">₹20,000+ / mo</option>
              <option value="25000">₹25,000+ / mo</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Max Duration & Sort
            </label>
            <div className="flex gap-1.5">
              <select
                value={maxDuration}
                onChange={(e) => setMaxDuration(e.target.value)}
                aria-label="Maximum duration"
                className="w-1/2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-2 text-xs text-slate-900 dark:text-white"
              >
                <option value="0">Any Dur.</option>
                <option value="3">≤ 3 mo</option>
                <option value="4">≤ 4 mo</option>
                <option value="6">≤ 6 mo</option>
              </select>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label="Sort internships"
                className="w-1/2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-2 text-xs text-slate-900 dark:text-white"
              >
                <option value="relevance">Relevance</option>
                <option value="newest">Newest</option>
                <option value="stipend">Stipend</option>
              </select>
            </div>
          </div>
        </div>

        {/* Recent Search History Chips */}
        {searchHistory.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
            <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
              <History className="w-3.5 h-3.5" />
              Recent searches:
            </span>
            {searchHistory.slice(0, 5).map((sh) => (
              <button
                key={sh.id}
                type="button"
                onClick={() => setQuery(sh.query)}
                className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-blue-400 cursor-pointer"
              >
                {sh.query}
              </button>
            ))}
          </div>
        )}
      </form>

      {/* Recommended Skills Hint for Logged-In Students */}
      {user?.role === 'student' && skillGaps.length > 0 && (
        <div className="rounded-xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-indigo-950 dark:text-indigo-200">
            <span className="font-semibold">Top skills to boost your match scores: </span>
            {skillGaps.slice(0, 4).map((g, i) => (
              <span key={g.skill}>
                {i > 0 ? ' · ' : ''}
                <button
                  type="button"
                  onClick={() => setSkill(g.skill.toLowerCase())}
                  className="font-semibold underline hover:text-blue-700 dark:hover:text-blue-300 cursor-pointer"
                >
                  {g.skill}
                </button>{' '}
                ({g.demandCount} roles)
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Update my skills →
          </button>
        </div>
      )}

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span className="tabular-nums font-medium">
          Showing {items.length} {items.length === 1 ? 'internship' : 'internships'}
        </span>
        <span className="inline-flex items-center gap-1">
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Sorted by {sort === 'relevance' ? 'AI Match Relevance' : sort === 'stipend' ? 'Highest Stipend' : 'Newest'}
        </span>
      </div>

      {/* Loading / Error / Empty / List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-60 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 animate-pulse"
            />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-6 text-center space-y-2">
          <p className="text-sm font-medium text-red-700 dark:text-red-300">{error}</p>
          <button
            type="button"
            onClick={() => fetchInternships()}
            className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
          <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
            No internships match your current filters
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Try widening your location, stipend threshold, or clearing skill filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {items.map((item) => (
            <InternshipCard
              key={item.id}
              internship={item}
              isApplied={appliedIds.includes(item.id)}
              isSaved={savedIds.includes(item.id)}
              onApply={onApply}
              onToggleSave={onToggleSave}
              onViewDetails={onViewDetails}
            />
          ))}
        </div>
      )}
    </div>
  );
};
