import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Layers,
  Target,
} from 'lucide-react';
import { InternshipCard } from './InternshipCard.tsx';
import type { AppView, InternshipItem, PlatformStats } from '../types/codexa.ts';

interface LandingPageProps {
  featuredInternships: InternshipItem[];
  stats: PlatformStats | null;
  onNavigate: (view: AppView) => void;
  onSelectInternship: (internship: InternshipItem) => void;
  focusSection?: 'how-it-works' | null;
}

const DEMO_TESTIMONIALS = [
  {
    name: 'Ananya Sharma',
    role: 'B.Tech CSE, 3rd Year · Sample Student Case',
    avatar: '/src/assets/images/avatar_demo_ananya_1796918344742.jpg',
    quote:
      'Before CODEXA, I applied blindly to dozens of portals. Seeing that my 88% match hinged on adding Scikit-learn helped me bridge one missing skill and focus on roles that actually fit.',
  },
  {
    name: 'Rohan Kulkarni',
    role: 'B.E. IT, Final Year · Sample Student Case',
    avatar: '/src/assets/images/avatar_demo_rohan_1796918345628.jpg',
    quote:
      'The weighted breakdown showed exactly why a Cloud & DevOps role ranked 82% for me—Docker, Linux, and AWS matched immediately while Kubernetes appeared as my next learning target.',
  },
  {
    name: 'Meera Nair',
    role: 'M.Sc. Data Science · Sample Student Case',
    avatar: '/src/assets/images/avatar_demo_meera_1796918344665.jpg',
    quote:
      'Updating my preferred work mode and Python libraries recalculated my rankings on the spot. Having saved roles, status tracking, and skill suggestions in one workspace saved hours.',
  },
];

const FAQS = [
  {
    q: 'How does CODEXA calculate internship recommendation scores?',
    a: 'CODEXA uses a deterministic four-factor weighted formula: Skills Match (50%), Domain & Academic Branch Alignment (20%), Experience Level Compatibility (15%), and Location & Work Mode Fit (15%). Scores are never randomized and update immediately when you edit your profile.',
  },
  {
    q: 'Are the internships shown on CODEXA live verified vacancies?',
    a: 'No. Pre-loaded listings are clearly marked as Sample Demonstration records created for academic showcase and system verification. Administrators can also add, edit, or manage listings in the Admin Console.',
  },
  {
    q: 'How do I improve a low match percentage for my target role?',
    a: 'Open any internship breakdown to view missing skills. CODEXA also aggregates the most frequently requested missing skills across your top roles inside your Student Dashboard so you know which single skill raises your match score the fastest.',
  },
  {
    q: 'Can administrators review applications and update student statuses?',
    a: 'Yes. The protected Admin Console lets authorized coordinators create and edit internships, manage skills and domains, inspect student profiles, and update application statuses (Pending, Shortlisted, Rejected, Selected) with instant student notifications.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  featuredInternships,
  stats,
  onNavigate,
  onSelectInternship,
}) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [heroImgError, setHeroImgError] = useState(false);
  const [careerImgError, setCareerImgError] = useState(false);

  return (
    <div className="space-y-20 pb-20">
      {/* 1. Hero Card Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12">
        <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-700 text-white overflow-hidden shadow-lg">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 p-8 sm:p-12 lg:p-14 flex flex-col justify-center space-y-6">
              <p className="text-xs sm:text-sm font-medium text-blue-200">
                CODEXA · AI-Based Internship Recommendation System
              </p>

              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.1] max-w-2xl [text-wrap:balance]">
                Your Future Starts With the Right Internship.
              </h1>

              <p className="text-base sm:text-lg text-blue-100/90 max-w-xl leading-relaxed">
                Stop guessing across generic job boards. CODEXA scores every opportunity
                using your real skills, academic branch, experience level, and preferred
                location—and shows you the exact skill gaps to close next.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-slate-900 font-semibold text-sm hover:bg-blue-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('explore')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-white/30 bg-white/10 hover:bg-white/20 text-white font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Explore Internships</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 p-6 sm:p-10 flex items-center justify-center">
              <div className="w-full h-full min-h-[260px] rounded-2xl bg-white p-3 shadow-md flex items-center justify-center overflow-hidden">
                {!heroImgError ? (
                  <img
                    src="/src/assets/images/hero_codexa_illustration_1796918344705.jpg"
                    alt="College student analyzing internship match scores and skill nodes on CODEXA"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="w-full h-full object-cover rounded-xl"
                  />
                ) : (
                  <div className="w-full h-64 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-100 flex flex-col items-center justify-center text-slate-800 p-6 text-center">
                    <Compass className="w-10 h-10 text-blue-700 mb-3" />
                    <p className="font-display font-bold">Weighted Career Matching</p>
                    <p className="text-xs text-slate-600 mt-1">
                      50% Skills · 20% Domain · 15% Experience · 15% Location
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 2. Platform Statistics Strip (Sample Data) */}
        <div className="mt-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-5 border-b border-slate-100 dark:border-slate-800">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Platform Snapshot
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Sample demonstration metrics from live PostgreSQL records
            </span>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <div className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {stats?.activeInternships ?? 12}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Sample Demo Internships
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl sm:text-3xl font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                {stats?.trackedSkills ?? 32}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Indexed Technical & Design Skills
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl sm:text-3xl font-bold text-indigo-700 dark:text-indigo-400 tabular-nums">
                {stats?.domainsCount ?? 8}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Career & Engineering Domains
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {stats?.registeredStudents ?? 3}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Registered Student Profiles
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. How CODEXA Works */}
      <section
        id="how-it-works-section"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
              Transparent Scoring Architecture
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white [text-wrap:balance]">
              How CODEXA Ranks Your Best Opportunities
            </h2>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-4 py-2.5 text-xs font-mono text-slate-700 dark:text-slate-300">
            Score = (Skills × 0.50) + (Interest × 0.20) + (Exp × 0.15) + (Location × 0.15)
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              step: '01. Create Academic Profile',
              desc: 'Enter your degree, branch, current academic year, verified skills, career interests, and preferred internship city or remote mode.',
            },
            {
              step: '02. Weighted AI Scoring',
              desc: 'Every listing is evaluated across skills (50%), domain & branch fit (20%), experience compatibility (15%), and location alignment (15%).',
            },
            {
              step: '03. Explainable Skill Gaps',
              desc: 'Inspect matched skills, missing skills, and concrete reasons behind every score—plus the highest-leverage skills to learn next.',
            },
            {
              step: '04. Apply & Track Status',
              desc: 'Submit applications with duplicate-prevention safeguards, save roles for later, and follow real-time status updates from coordinators.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-2.5"
            >
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {item.step}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Featured Internships Section (Sample Demonstration Records) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">
              Sample Demonstration Listings
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Featured Internship Opportunities
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Explore all internships</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {featuredInternships.slice(0, 4).map((item) => (
            <InternshipCard
              key={item.id}
              internship={item}
              onViewDetails={onSelectInternship}
              onApply={() => onNavigate('login')}
            />
          ))}
        </div>
      </section>

      {/* 5. Skill Gap & Readiness Spotlight (Inspired by reference 2 clean split card) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 sm:p-12 shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-5">
              <h2 className="font-display text-2xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight [text-wrap:balance]">
                Not sure which skills unlock more roles?
              </h2>
              <p className="text-base text-slate-600 dark:text-slate-400 leading-relaxed">
                CODEXA analyzes missing skills across top-matching internships and ranks
                the exact technologies that raise your overall eligibility score.
              </p>
              <ul className="space-y-3 text-sm font-medium text-slate-800 dark:text-slate-200">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span>Weighted 4-factor recommendation breakdown</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span>Instant skill-gap suggestions tailored to your branch</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Live match recalculation whenever you update your profile</span>
                </li>
              </ul>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-700 hover:from-indigo-700 hover:to-blue-800 text-white text-sm font-semibold transition-all cursor-pointer"
                >
                  <span>Build My Student Profile</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 flex items-center justify-center">
              <div className="w-full max-w-md rounded-2xl overflow-hidden border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                {!careerImgError ? (
                  <img
                    src="/src/assets/images/career_skill_illustration_1796918344660.jpg"
                    alt="CODEXA talent profile skill graph and milestone analysis"
                    referrerPolicy="no-referrer"
                    onError={() => setCareerImgError(true)}
                    className="w-full h-auto object-cover"
                  />
                ) : (
                  <div className="h-64 flex flex-col items-center justify-center p-6 text-center text-slate-700 dark:text-slate-300">
                    <Layers className="w-10 h-10 text-indigo-600 mb-2" />
                    <p className="font-display font-semibold">Skill Graph Readiness</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Benefits for Students + Demo Testimonials */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-2.5">
            <Target className="w-6 h-6 text-blue-700 dark:text-blue-400" />
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Zero Black-Box Guesswork
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              See the exact percentage contribution from your skills, domain, experience,
              and location preferences on every single listing.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-2.5">
            <Layers className="w-6 h-6 text-indigo-700 dark:text-indigo-400" />
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Targeted Skill Roadmaps
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Instead of generic advice, CODEXA surfaces the specific missing skills
              shared across roles you almost qualify for.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-2.5">
            <Award className="w-6 h-6 text-slate-800 dark:text-slate-200" />
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              End-to-End Application Tracking
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Bookmark internships, prevent duplicate applications, and monitor Pending,
              Shortlisted, Selected, and Rejected updates cleanly.
            </p>
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Demo Content · Sample Student Stories
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
              Built for College Placement Readiness
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {DEMO_TESTIMONIALS.map((t) => (
              <div
                key={t.name}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between gap-4"
              >
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  “{t.quote}”
                </p>
                <div className="flex items-center gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <img
                    src={t.avatar}
                    alt={t.name}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-lg object-cover shrink-0 bg-slate-200 dark:bg-slate-800"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {t.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {t.role}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. FAQ Section */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="text-center space-y-2">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Frequently Asked Questions
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Clear answers on how CODEXA evaluates matches and protects student data.
          </p>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          {FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={faq.q} className="p-5">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                    {faq.q}
                  </span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
