import React from 'react';
import type { AppView } from '../types/codexa.ts';

interface FooterProps {
  onNavigate: (view: AppView) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-slate-200 dark:border-slate-800">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <svg width="24" height="24" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                <rect width="32" height="32" rx="8" fill="#1E40AF" />
                <path
                  d="M10 16C10 12.6863 12.6863 10 16 10H21V13.5H16C14.6193 13.5 13.5 14.6193 13.5 16C13.5 17.3807 14.6193 18.5 16 18.5H21V22H16C12.6863 22 10 19.3137 10 16Z"
                  fill="#FFFFFF"
                />
                <circle cx="21" cy="16" r="2.5" fill="#A78BFA" />
              </svg>
              <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                CODEXA
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md leading-relaxed">
              CODEXA is an AI-based internship recommendation platform engineered for
              college students. All match percentages are computed deterministically
              using weighted skills, academic alignment, experience level, and
              location preferences.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-500">
              Academic Demonstration Platform · Pre-populated internship records are sample demonstration listings, not verified live vacancies.
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
              Platform
            </h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('explore')}
                  className="hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer"
                >
                  Explore Internships
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('how-it-works')}
                  className="hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer"
                >
                  How It Works
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer"
                >
                  About CODEXA
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
              Portals & Support
            </h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer"
                >
                  Student Login
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer"
                >
                  Student Registration
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('admin-login')}
                  className="hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer"
                >
                  Admin Console Login
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer"
                >
                  Contact & Help
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p>© {new Date().getFullYear()} CODEXA Internship Recommendation System.</p>
          <p>Weighted Recommendation Engine: Skills 50% · Domain 20% · Experience 15% · Location 15%</p>
        </div>
      </div>
    </footer>
  );
};
