'use client';

import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { useInstitution } from '@/store/InstitutionContext';
import { StatusBadge } from '@/components/shared/StatusBadge';
import type { ModuleStatus } from '@/types/institution';

export function ReviewQueueView() {
  const {
    modules,
    institution,
    selectedReviewId,
    setSelectedReviewId,
    updateModuleStatus,
    switchView,
    showToast,
  } = useInstitution();

  const [filterMode, setFilterMode] = useState<'all' | 'pending'>('all');
  const [reviewNote, setReviewNote] = useState('');

  const queueItems = useMemo(() => {
    if (filterMode === 'pending') {
      return modules.filter((m) => m.status === 'Under Review');
    }
    return modules;
  }, [modules, filterMode]);

  const activeModule = useMemo(() => {
    return (
      modules.find((m) => m.id === selectedReviewId) ||
      queueItems[0] ||
      modules[0]
    );
  }, [modules, queueItems, selectedReviewId]);

  const handleDecision = (status: ModuleStatus) => {
    if (!activeModule) return;
    const trimmedNote = reviewNote.trim();
    updateModuleStatus(activeModule.id, status);
    showToast(
      status === 'Published'
        ? `"${activeModule.title}" approved & published to learners.`
        : trimmedNote
          ? `"${activeModule.title}" returned to Draft: ${trimmedNote}`
          : `"${activeModule.title}" returned to Draft status.`,
      status === 'Published' ? 'success' : 'warning'
    );
    setReviewNote('');
  };

  const pendingCount = modules.filter((m) => m.status === 'Under Review').length;

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-9 font-bold tracking-tight text-light-on-surface">
            Academic Review Queue
          </h1>
          <p className="text-base text-light-on-surface-secondary">
            Dual-pane curriculum review with {institution.reviewSlaHours}-hour SLA tracking.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded border border-light-border-strong bg-light-surface overflow-hidden">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-3 py-2 text-sm font-semibold ${
                filterMode === 'all'
                  ? 'bg-chrome text-on-chrome'
                  : 'text-light-on-surface-secondary hover:bg-light-surface-subtle'
              }`}
            >
              All ({modules.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('pending')}
              className={`px-3 py-2 text-sm font-semibold ${
                filterMode === 'pending'
                  ? 'bg-chrome text-on-chrome'
                  : 'text-light-on-surface-secondary hover:bg-light-surface-subtle'
              }`}
            >
              Pending ({pendingCount})
            </button>
          </div>
          <button
            type="button"
            onClick={() => switchView('content-all', 'Content Catalogue')}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded border border-light-border-strong bg-light-surface text-light-on-surface text-sm font-semibold hover:bg-light-surface-subtle whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            <span>Content Catalogue</span>
          </button>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 5 Cols: Queue List */}
        <div className="lg:col-span-5 bg-light-surface border border-light-border rounded-xl divide-y divide-light-border overflow-hidden">
          {queueItems.length === 0 ? (
            <div className="p-6 text-center text-sm text-light-on-surface-muted">
              No modules currently waiting in this queue.
            </div>
          ) : (
            queueItems.map((m) => {
              const isSelected = activeModule?.id === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedReviewId(m.id)}
                  className={`w-full p-4 text-start flex items-start justify-between gap-3 transition-colors ${
                    isSelected
                      ? 'bg-primary-tint/40 border-s-4 border-primary'
                      : 'hover:bg-light-surface-subtle'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-light-on-surface-muted tabular-nums">
                      {m.code} · {m.grade}
                    </p>
                    <p className="text-sm font-semibold text-light-on-surface truncate mt-0.5">
                      {m.title}
                    </p>
                    <p className="text-xs text-light-on-surface-secondary mt-0.5">
                      {m.author} · {m.lessons} lessons
                    </p>
                  </div>
                  <StatusBadge status={m.status} size="sm" />
                </button>
              );
            })
          )}
        </div>

        {/* Right 7 Cols: Content Preview & Decision */}
        {activeModule && (
          <article className="lg:col-span-7 bg-light-surface border border-light-border rounded-xl p-6 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">
                  {activeModule.grade} · {activeModule.subject} · {activeModule.code}
                </p>
                <h2 className="text-xl font-bold text-light-on-surface mt-1">
                  {activeModule.title}
                </h2>
                <p className="text-sm text-light-on-surface-secondary mt-0.5">
                  Submitted by {activeModule.author} · {activeModule.semester}
                </p>
              </div>
              <StatusBadge status={activeModule.status} />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-lg bg-light-surface-subtle border border-light-border">
                <p className="text-xs font-semibold uppercase text-light-on-surface-muted">
                  Lessons
                </p>
                <p className="text-lg font-bold text-light-on-surface tabular-nums mt-0.5">
                  {activeModule.lessons}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-light-surface-subtle border border-light-border">
                <p className="text-xs font-semibold uppercase text-light-on-surface-muted">
                  Credits
                </p>
                <p className="text-lg font-bold text-light-on-surface tabular-nums mt-0.5">
                  {activeModule.credits}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-light-surface-subtle border border-light-border">
                <p className="text-xs font-semibold uppercase text-light-on-surface-muted">
                  SLA Target
                </p>
                <p className="text-lg font-bold text-light-on-surface tabular-nums mt-0.5 flex items-center gap-1">
                  <Clock className="w-4 h-4 text-warning" aria-hidden="true" />
                  <span>{institution.reviewSlaHours}h</span>
                </p>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-light-surface-subtle border border-light-border text-sm leading-relaxed text-light-on-surface-secondary">
              <p className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted mb-1">
                Curriculum Summary &amp; Alignment
              </p>
              <p>{activeModule.summary}</p>
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-light-on-surface">
                Reviewer Feedback (Optional)
              </span>
              <textarea
                rows={2}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="Add alignment notes or revision guidance for the author..."
                className="w-full p-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </label>

            <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-light-border">
              <button
                type="button"
                onClick={() => handleDecision('Published')}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded bg-success-solid text-on-success-solid text-sm font-semibold hover:opacity-90"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Approve &amp; Publish</span>
              </button>
              <button
                type="button"
                onClick={() => handleDecision('Draft')}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded bg-error text-on-error text-sm font-semibold hover:opacity-90"
              >
                <XCircle className="w-4 h-4" aria-hidden="true" />
                <span>Return to Draft</span>
              </button>
            </div>
          </article>
        )}
      </section>
    </div>
  );
}
