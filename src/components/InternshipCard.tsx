import React, { useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  MapPin,
  Plus,
  Send,
  X,
} from 'lucide-react';
import type { InternshipItem } from '../types/codexa.ts';

interface InternshipCardProps {
  internship: InternshipItem;
  isApplied?: boolean;
  isSaved?: boolean;
  onApply?: (internship: InternshipItem) => void;
  onToggleSave?: (internshipId: number) => void;
  onViewDetails?: (internship: InternshipItem) => void;
  showMatchBreakdownByDefault?: boolean;
}

export const InternshipCard: React.FC<InternshipCardProps> = ({
  internship,
  isApplied = false,
  isSaved = false,
  onApply,
  onToggleSave,
  onViewDetails,
  showMatchBreakdownByDefault = false,
}) => {
  const [expanded, setExpanded] = useState(showMatchBreakdownByDefault);
  const match = internship.match;

  const scoreTone = !match
    ? ''
    : match.finalScore >= 75
      ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800'
      : match.finalScore >= 50
        ? 'text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800'
        : 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800';

  return (
    <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4 transition-colors hover:border-slate-300 dark:hover:border-slate-700">
      <div className="space-y-4">
        {/* Top Row: Company Monogram + Title + Match Score */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div
              className="w-11 h-11 rounded-lg flex items-center justify-center text-white font-display font-bold text-sm shrink-0"
              style={{ backgroundColor: internship.companyColor || '#1E40AF' }}
              aria-hidden="true"
            >
              {internship.companyMonogram}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-medium text-slate-700 dark:text-slate-300 truncate">
                  {internship.companyName}
                </span>
                <span aria-hidden="true">·</span>
                <span>{internship.domain}</span>
                {internship.isSampleDemo && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-indigo-700 dark:text-indigo-400 font-medium">
                      Sample Demo
                    </span>
                  </>
                )}
              </div>
              <h3 className="mt-1 font-display text-base font-bold text-slate-900 dark:text-white leading-snug">
                {internship.title}
              </h3>
            </div>
          </div>

          {match && (
            <div
              className={`shrink-0 px-2.5 py-1.5 rounded-lg border text-right ${scoreTone}`}
            >
              <div className="font-mono text-sm font-bold tabular-nums leading-none">
                {match.finalScore}%
              </div>
              <div className="text-[11px] font-medium mt-0.5 leading-none">
                Match
              </div>
            </div>
          )}
        </div>

        {/* Clean Unboxed Metadata Row */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            {internship.location} ({internship.workMode})
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
            ·
          </span>
          <span className="tabular-nums font-medium text-slate-900 dark:text-white">
            {internship.stipendDisplay}
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
            ·
          </span>
          <span className="tabular-nums">
            {internship.durationMonths} {internship.durationMonths === 1 ? 'month' : 'months'}
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
            ·
          </span>
          <span>{internship.experienceRequired}</span>
        </div>

        <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
          {internship.description}
        </p>

        {/* Required Skills */}
        <div className="flex flex-wrap gap-1.5">
          {internship.requiredSkills.map((skill) => {
            const isMatched = match?.matchedSkills.some(
              (m) => m.toLowerCase() === skill.toLowerCase(),
            );
            return (
              <span
                key={skill}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium border ${
                  isMatched
                    ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200'
                    : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {isMatched && <Check className="w-3 h-3" />}
                <span>{skill}</span>
              </span>
            );
          })}
        </div>

        {/* Expandable Weighted Match Explanation */}
        {match && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setExpanded((p) => !p)}
              className="w-full flex items-center justify-between text-xs font-semibold text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 py-1 cursor-pointer"
            >
              <span>
                {expanded
                  ? 'Hide match score breakdown'
                  : 'Why this matches & skill gaps'}
              </span>
              {expanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>

            {expanded && (
              <div className="mt-3 space-y-3 text-xs">
                {/* 4-Factor Breakdown */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                    <div className="text-slate-500 dark:text-slate-400">
                      Skills (50%)
                    </div>
                    <div className="font-mono font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {match.skillsScore}%
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                    <div className="text-slate-500 dark:text-slate-400">
                      Domain (20%)
                    </div>
                    <div className="font-mono font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {match.interestScore}%
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                    <div className="text-slate-500 dark:text-slate-400">
                      Exp (15%)
                    </div>
                    <div className="font-mono font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {match.experienceScore}%
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                    <div className="text-slate-500 dark:text-slate-400">
                      Location (15%)
                    </div>
                    <div className="font-mono font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {match.locationScore}%
                    </div>
                  </div>
                </div>

                {/* Explanation Reasons */}
                <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                  {match.reasons.map((reason, idx) => (
                    <li key={idx} className="leading-relaxed">
                      • {reason}
                    </li>
                  ))}
                </ul>

                {match.missingSkills.length > 0 && (
                  <div className="pt-1">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      Suggested skills to learn:{' '}
                    </span>
                    <span className="text-indigo-700 dark:text-indigo-300">
                      {match.missingSkills.join(', ')}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {onViewDetails && (
            <button
              type="button"
              onClick={() => onViewDetails(internship)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Details</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          )}
          {onToggleSave && (
            <button
              type="button"
              onClick={() => onToggleSave(internship.id)}
              aria-label={isSaved ? 'Remove from saved' : 'Save internship'}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isSaved
                  ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>
          )}
        </div>

        {onApply && (
          <button
            type="button"
            disabled={isApplied}
            onClick={() => onApply(internship)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              isApplied
                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 cursor-default'
                : 'bg-blue-700 hover:bg-blue-800 text-white cursor-pointer'
            }`}
          >
            {isApplied ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Applied</span>
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                <span>Apply Now</span>
              </>
            )}
          </button>
        )}
      </div>
    </article>
  );
};

interface InternshipModalsProps {
  detailItem: InternshipItem | null;
  applyItem: InternshipItem | null;
  isApplied: boolean;
  onCloseDetail: () => void;
  onCloseApply: () => void;
  onOpenApplyFromDetail: (item: InternshipItem) => void;
  onSubmitApplication: (internshipId: number, coverNote: string) => Promise<void>;
}

export const InternshipModals: React.FC<InternshipModalsProps> = ({
  detailItem,
  applyItem,
  isApplied,
  onCloseDetail,
  onCloseApply,
  onOpenApplyFromDetail,
  onSubmitApplication,
}) => {
  const [coverNote, setCoverNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [applyError, setApplyError] = useState('');

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyItem) return;
    setApplyError('');
    setSubmitting(true);
    try {
      await onSubmitApplication(applyItem.id, coverNote);
      setCoverNote('');
      onCloseApply();
    } catch (err) {
      setApplyError(
        err instanceof Error ? err.message : 'Unable to submit application.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {detailItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                  {detailItem.companyName} · {detailItem.domain}
                  {detailItem.isSampleDemo ? ' · Sample Demonstration Record' : ''}
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
                  {detailItem.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onCloseDetail}
                aria-label="Close modal"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border-y border-slate-200 dark:border-slate-800 py-4">
              <div>
                <div className="text-slate-500 dark:text-slate-400">Location</div>
                <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
                  {detailItem.location}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Work Mode</div>
                <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
                  {detailItem.workMode}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Stipend</div>
                <div className="font-semibold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                  {detailItem.stipendDisplay}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Duration</div>
                <div className="font-semibold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                  {detailItem.durationMonths} months
                </div>
              </div>
            </div>

            <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              <div>
                <h3 className="font-display font-semibold text-slate-900 dark:text-white mb-1">
                  Role Overview
                </h3>
                <p>{detailItem.description}</p>
              </div>
              <div>
                <h3 className="font-display font-semibold text-slate-900 dark:text-white mb-1">
                  Key Responsibilities
                </h3>
                <p>{detailItem.responsibilities}</p>
              </div>
              <div>
                <h3 className="font-display font-semibold text-slate-900 dark:text-white mb-1.5">
                  Required Skills & Branches
                </h3>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {detailItem.requiredSkills.map((s) => (
                    <span
                      key={s}
                      className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                    >
                      {s}
                    </span>
                  ))}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Preferred Academic Branches: {detailItem.preferredBranches.join(', ') || 'All Branches'} · Experience: {detailItem.experienceRequired}
                </p>
              </div>
            </div>

            {detailItem.match && (
              <div className="rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-blue-900 dark:text-blue-200">
                    Your Weighted Match Analysis
                  </span>
                  <span className="font-mono text-sm font-bold text-blue-700 dark:text-blue-300 tabular-nums">
                    {detailItem.match.finalScore}% Total Match
                  </span>
                </div>
                <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1">
                  {detailItem.match.reasons.map((r, i) => (
                    <li key={i}>• {r}</li>
                  ))}
                </ul>
                {detailItem.match.missingSkills.length > 0 && (
                  <p className="text-xs text-indigo-700 dark:text-indigo-300 font-medium pt-1">
                    Learn next to boost score: {detailItem.match.missingSkills.join(', ')}
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={onCloseDetail}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                disabled={isApplied}
                onClick={() => onOpenApplyFromDetail(detailItem)}
                className={`px-5 py-2 rounded-lg text-sm font-semibold ${
                  isApplied
                    ? 'bg-emerald-600 text-white cursor-default'
                    : 'bg-blue-700 hover:bg-blue-800 text-white cursor-pointer'
                }`}
              >
                {isApplied ? 'Already Applied' : 'Apply for This Internship'}
              </button>
            </div>
          </div>
        </div>
      )}

      {applyItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleApplySubmit}
            className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                  {applyItem.companyName}
                </p>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  Apply: {applyItem.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onCloseApply}
                aria-label="Close application form"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {applyItem.match && (
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 text-xs flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-300">
                  Calculated Profile Match Score
                </span>
                <span className="font-mono font-bold text-blue-700 dark:text-blue-300 tabular-nums">
                  {applyItem.match.finalScore}%
                </span>
              </div>
            )}

            <div>
              <label
                htmlFor="cover-note-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
              >
                Why are you a great fit? (Optional cover note)
              </label>
              <textarea
                id="cover-note-input"
                rows={4}
                value={coverNote}
                onChange={(e) => setCoverNote(e.target.value)}
                placeholder="Highlight relevant coursework, GitHub projects, or availability..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {applyError && (
              <p className="text-xs text-red-600 dark:text-red-400 font-medium">
                {applyError}
              </p>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onCloseApply}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{submitting ? 'Submitting...' : 'Confirm Application'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};
