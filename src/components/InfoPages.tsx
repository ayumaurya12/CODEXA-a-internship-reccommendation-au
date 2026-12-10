import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Send } from 'lucide-react';
import { apiFetch } from '../lib/api.ts';
import type { AppView } from '../types/codexa.ts';

interface InfoPagesProps {
  page: 'how-it-works' | 'about' | 'contact';
  onNavigate: (view: AppView) => void;
}

export const InfoPages: React.FC<InfoPagesProps> = ({ page, onNavigate }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await apiFetch('/api/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, subject, message }),
      });
      setSent(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSubmitting(false);
    }
  };

  if (page === 'how-it-works') {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <div className="space-y-3">
          <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
            Recommendation Engine Architecture
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white [text-wrap:balance]">
            How CODEXA Computes Internship Match Scores
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
            Every recommendation on CODEXA is computed deterministically from your
            stored PostgreSQL student profile and the internship requirements—never
            random estimates.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
          <div className="rounded-xl bg-slate-900 text-white p-5 font-mono text-xs sm:text-sm overflow-x-auto">
            Final Score = (Skills × 0.50) + (Interest & Branch × 0.20) + (Experience × 0.15) + (Location × 0.15)
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-slate-900 dark:text-white">
                  01. Skills Matching
                </h2>
                <span className="font-mono text-sm font-bold text-blue-700 dark:text-blue-400">
                  50% Weight
                </span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Compares your verified profile skills against each internship&apos;s
                required skill list. Matched skills contribute directly while missing
                skills are surfaced as actionable learning recommendations.
              </p>
            </div>

            <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-slate-900 dark:text-white">
                  02. Domain & Branch Alignment
                </h2>
                <span className="font-mono text-sm font-bold text-indigo-700 dark:text-indigo-400">
                  20% Weight
                </span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Evaluates overlap between your chosen career domains (such as AI/ML or
                Full-Stack Web), the internship domain, and your academic branch.
              </p>
            </div>

            <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-slate-900 dark:text-white">
                  03. Experience Level Fit
                </h2>
                <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                  15% Weight
                </span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Maps Beginner, Intermediate, and Advanced tiers against role expectations
                so freshers see achievable roles while stretch roles remain transparent.
              </p>
            </div>

            <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-slate-900 dark:text-white">
                  04. Location & Work Mode
                </h2>
                <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                  15% Weight
                </span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Matches preferred city and Remote/Hybrid/On-site mode. Remote roles
                receive full compatibility when your preference is flexible or Remote.
              </p>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
            >
              Test With Your Profile
            </button>
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              Browse Internships
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (page === 'about') {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <div className="space-y-3">
          <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
            About CODEXA
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white [text-wrap:balance]">
            Transparent Career Matching for College Students
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
            CODEXA was designed as a modern full-stack academic recommendation system
            combining structured relational data in PostgreSQL with an explainable
            weighted scoring engine.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-2">
            <h2 className="font-display font-bold text-slate-900 dark:text-white">
              Relational Integrity
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Backed by normalized PostgreSQL tables for users, student profiles,
              skills, internships, applications, saved roles, notifications, and search
              history with unique duplicate-prevention constraints.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-2">
            <h2 className="font-display font-bold text-slate-900 dark:text-white">
              Explainable AI Scoring
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Rather than opaque scores, every card shows exact 50/20/15/15 factor
              percentages, matched skills, missing skills, and immediate recalculation
              when profiles change.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-2">
            <h2 className="font-display font-bold text-slate-900 dark:text-white">
              Role-Separated Portals
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Students manage profiles, applications, and saved opportunities while
              coordinators use a protected Admin Console to curate listings and update
              candidate statuses.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Contact Page
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 space-y-4">
          <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
            Contact & Support
          </p>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Get in Touch With CODEXA
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Questions about your student profile, recommendation weights, or college
            demonstration feedback? Send us a message and it will be logged in our
            coordinator inbox.
          </p>
          <div className="space-y-3 pt-2 text-sm text-slate-700 dark:text-slate-300">
            <div className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <span>support@codexa-campus.edu</span>
            </div>
            <div className="flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <span>Academic Placement & Innovation Cell</span>
            </div>
          </div>
        </div>

        <div className="md:col-span-7">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
            {sent ? (
              <div className="py-8 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  Message Received
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Thank you for reaching out. Coordinators can review your message in
                  the Admin Console.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Send Another Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@college.edu"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Subject *
                  </label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Profile matching inquiry or feedback"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Message *
                  </label>
                  <textarea
                    required
                    rows={4}
                    minLength={10}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Describe your question..."
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                {error && (
                  <p className="text-xs font-medium text-red-600 dark:text-red-400">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? 'Sending...' : 'Send Message'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
