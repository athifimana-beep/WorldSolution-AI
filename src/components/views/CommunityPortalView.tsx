import { useEffect, useState, type FormEvent } from 'react';
import { Flag, MessageSquare, ShieldCheck, Check, X, AlertTriangle } from 'lucide-react';
import type { AppView, ModerationReport, ProblemRecord } from '../../types/platform';
import {
  decideModeration,
  fetchCommunity,
  submitFeedback,
  submitModerationFlag,
} from '../../lib/api';
import { DemoDataNotice } from '../StatusText';

interface CommunityPortalViewProps {
  problems: ProblemRecord[];
  activeProblem: ProblemRecord | null;
  onSelectProblem: (id: string) => void;
  onProblemUpdated: (problem: ProblemRecord) => void;
  onNavigate: (view: AppView) => void;
}

export function CommunityPortalView({
  problems,
  activeProblem,
  onSelectProblem,
  onProblemUpdated,
  onNavigate,
}: CommunityPortalViewProps) {
  const [reports, setReports] = useState<ModerationReport[]>([]);
  const [authorLabel, setAuthorLabel] = useState('');
  const [role, setRole] = useState('Community Collaborator');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [message, setMessage] = useState('');
  const [flagReason, setFlagReason] = useState('');
  const [showFlagForm, setShowFlagForm] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadModeration = async () => {
    try {
      const data = await fetchCommunity();
      setReports(data.moderationReports);
    } catch {
      // silent secondary refresh
    }
  };

  useEffect(() => {
    void loadModeration();
  }, []);

  const handleFeedbackSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeProblem) return;
    setErrorMsg(null);
    setStatusMsg(null);
    if (message.trim().length < 6) {
      setErrorMsg('Please write a constructive note (at least 6 characters).');
      return;
    }
    setSubmitting(true);
    try {
      const updated = await submitFeedback(activeProblem.id, {
        authorLabel: isAnonymous ? undefined : authorLabel.trim() || 'Community Member',
        role: role.trim() || 'Collaborator',
        isAnonymous,
        message: message.trim(),
      });
      onProblemUpdated(updated);
      setMessage('');
      setStatusMsg('Contribution recorded and queued for human review before broad publication.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not post feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFlagSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeProblem) return;
    setErrorMsg(null);
    setStatusMsg(null);
    if (flagReason.trim().length < 6) {
      setErrorMsg('Please explain why this submission requires human review.');
      return;
    }
    try {
      await submitModerationFlag(activeProblem.id, {
        targetType: 'problem',
        targetId: activeProblem.id,
        reason: flagReason.trim(),
      });
      setFlagReason('');
      setShowFlagForm(false);
      setStatusMsg('Review flag added to the human moderation queue.');
      await loadModeration();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not submit flag.');
    }
  };

  const handleModerationDecision = async (reportId: string, decision: 'approve' | 'remove') => {
    setErrorMsg(null);
    try {
      await decideModeration(reportId, decision);
      await loadModeration();
      setStatusMsg(
        decision === 'approve'
          ? 'Item marked Reviewed — Approved.'
          : 'Item marked Reviewed — Removed from public status.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not resolve moderation item.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1C2A45] pb-5">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-semibold text-white">
            Global Community Portal
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl">
            Submit local context, collaborate on solution design, or report potentially harmful or
            unverified content for human moderation. Personal data is never requested.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('discovery')}
          className="px-4 py-2 rounded-lg bg-cyan-400 text-[#060B18] text-xs font-semibold hover:bg-cyan-300 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Submit New Problem
        </button>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-emerald-500/35 bg-emerald-950/30 text-xs text-emerald-200">
          <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-rose-500/35 bg-rose-950/30 text-xs text-rose-200"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
          {errorMsg}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Collaboration Thread */}
        <section className="lg:col-span-7 rounded-xl border border-[#1C2A45] bg-[#0E172B] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-white inline-flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-cyan-300" aria-hidden="true" />
              Community Collaboration Thread
            </h2>
            <select
              aria-label="Select challenge thread"
              value={activeProblem?.id ?? ''}
              onChange={(e) => onSelectProblem(e.target.value)}
              className="max-w-[240px] px-3 py-1.5 rounded-lg bg-[#060B18] border border-[#293C5F] text-xs text-white truncate"
            >
              {problems.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.isDemoData ? 'DEMO' : 'LIVE'}] {p.title}
                </option>
              ))}
            </select>
          </div>

          {activeProblem?.isDemoData && <DemoDataNotice compact />}

          {activeProblem && (
            <>
              <div className="p-4 rounded-lg bg-[#0A1122] border border-[#1C2A45] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <span>
                    {activeProblem.category} · {activeProblem.country} · Moderation:{' '}
                    <strong className="text-slate-200 font-medium">
                      {activeProblem.moderationStatus}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowFlagForm((v) => !v)}
                    className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                    Flag for Review
                  </button>
                </div>
                <div className="text-sm font-semibold text-white">{activeProblem.title}</div>
                <p className="text-xs text-slate-300 leading-relaxed">{activeProblem.description}</p>
              </div>

              {showFlagForm && (
                <form
                  onSubmit={(e) => void handleFlagSubmit(e)}
                  className="p-4 rounded-lg border border-amber-500/35 bg-amber-950/20 space-y-3"
                >
                  <label htmlFor="flag-reason" className="block text-xs font-medium text-amber-200">
                    Reason for human moderation review
                  </label>
                  <textarea
                    id="flag-reason"
                    rows={2}
                    maxLength={400}
                    value={flagReason}
                    onChange={(e) => setFlagReason(e.target.value)}
                    placeholder="Identify any misleading claim, safety hazard, or privacy concern."
                    className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-amber-500/40 text-xs text-white"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-amber-400 text-[#060B18] text-xs font-semibold hover:bg-amber-300 cursor-pointer"
                    >
                      Submit Flag
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowFlagForm(false)}
                      className="px-3 py-1.5 rounded-lg text-xs text-slate-300 hover:text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {/* New Feedback Form */}
              <form onSubmit={(e) => void handleFeedbackSubmit(e)} className="space-y-3 pt-2 border-t border-[#1C2A45]">
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <label className="inline-flex items-center gap-2 text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isAnonymous}
                      onChange={(e) => setIsAnonymous(e.target.checked)}
                      className="accent-cyan-400"
                    />
                    Post anonymously
                  </label>
                  {!isAnonymous && (
                    <input
                      type="text"
                      maxLength={80}
                      value={authorLabel}
                      onChange={(e) => setAuthorLabel(e.target.value)}
                      placeholder="Display name or organization"
                      className="px-3 py-1.5 rounded-lg bg-[#060B18] border border-[#293C5F] text-xs text-white"
                    />
                  )}
                  <input
                    type="text"
                    maxLength={80}
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="Role (e.g., Teacher, Engineer)"
                    className="px-3 py-1.5 rounded-lg bg-[#060B18] border border-[#293C5F] text-xs text-white"
                  />
                </div>

                <textarea
                  rows={3}
                  maxLength={1000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share local constraints, alternative low-cost ideas, or project updates. Never include private personal data."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#060B18] border border-[#293C5F] text-sm text-white placeholder:text-slate-500 focus:border-cyan-400"
                />

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-cyan-400 text-[#060B18] text-xs font-semibold hover:bg-cyan-300 disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Submitting…' : 'Post Collaboration Note'}
                </button>
              </form>

              {/* Feedback List */}
              <div className="divide-y divide-[#1C2A45] border-t border-[#1C2A45]">
                {activeProblem.feedback.length === 0 ? (
                  <p className="py-5 text-xs text-slate-400">
                    No community contributions yet on this challenge.
                  </p>
                ) : (
                  activeProblem.feedback.map((fb) => (
                    <div key={fb.id} className="py-4 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                        <span>
                          <strong className="text-slate-100 font-medium">{fb.authorLabel}</strong> ·{' '}
                          {fb.role}
                        </span>
                        <span className="font-mono text-[11px]">{fb.moderationStatus}</span>
                      </div>
                      <p className="text-sm text-slate-300 leading-relaxed">{fb.message}</p>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </section>

        {/* Human Moderation Queue */}
        <section className="lg:col-span-5 rounded-xl border border-[#1C2A45] bg-[#0E172B] p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-white">Human Moderation Queue</h2>
            <p className="text-xs text-slate-400">
              Potentially harmful, misleading, or unverified submissions require human review.
            </p>
          </div>

          <div className="divide-y divide-[#1C2A45] border-t border-[#1C2A45]">
            {reports.length === 0 ? (
              <p className="py-5 text-xs text-slate-400">No review flags currently queued.</p>
            ) : (
              reports.map((rep) => (
                <div key={rep.id} className="py-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-amber-300">{rep.status}</span>
                    <span className="text-slate-500 font-mono">
                      {new Date(rep.reportedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="font-medium text-white leading-snug">{rep.problemTitle}</div>
                  <p className="text-slate-300 leading-relaxed">{rep.reason}</p>
                  {rep.status === 'Open' && (
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => void handleModerationDecision(rep.id, 'approve')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleModerationDecision(rep.id, 'remove')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-500/15 border border-rose-400/40 text-rose-200 hover:bg-rose-500/25 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                        Hold / Remove
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
