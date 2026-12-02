"use client";

import React from "react";
import {
  Check,
  CheckCircle2,
  Clock,
  FileText,
  History,
  Send,
  Undo2,
  Archive,
  XCircle,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/utils/cn";
import { formatDateTime } from "@/utils/formatters";
import { STITCH } from "./stitch";
import type { CourseReviewHistory } from "@/types/course";

/** Human label for a review-history decision recorded by the backend. */
export function reviewDecisionLabel(decision?: string): string {
  switch ((decision || "").toLowerCase()) {
    case "submitted_for_review":
      return "Submitted for admin review";
    case "submitted_for_institution_review":
      return "Submitted for institution review";
    case "approved":
      return "Approved";
    case "published":
      return "Published";
    case "revision_requested":
    case "revisions_requested":
      return "Revisions requested";
    case "rejected":
      return "Rejected";
    case "withdrawn":
      return "Withdrawn from review";
    case "archived":
      return "Archived";
    case "institution_approved":
      return "Approved by institution";
    case "institution_revision_requested":
      return "Revisions requested by institution";
    case "institution_rejected":
      return "Rejected by institution";
    default:
      return decision ? decision.replace(/_/g, " ") : "Status changed";
  }
}

function decisionIcon(decision?: string): React.ReactNode {
  const d = (decision || "").toLowerCase();
  if (d.includes("reject")) return <XCircle className="h-4 w-4" />;
  if (d.includes("revision")) return <AlertCircle className="h-4 w-4" />;
  if (d.includes("withdraw")) return <Undo2 className="h-4 w-4" />;
  if (d.includes("archiv")) return <Archive className="h-4 w-4" />;
  if (d.includes("submit")) return <Send className="h-4 w-4" />;
  if (d.includes("approv") || d.includes("publish"))
    return <CheckCircle2 className="h-4 w-4" />;
  return <FileText className="h-4 w-4" />;
}

function decisionTone(decision?: string): string {
  const d = (decision || "").toLowerCase();
  if (d.includes("reject"))
    return "bg-[#DC2626]/10 text-[#DC2626] ring-[#DC2626]/30";
  if (d.includes("revision"))
    return "bg-[#D97706]/10 text-[#D97706] ring-[#D97706]/30";
  if (d.includes("approv") || d.includes("publish"))
    return "bg-[#059669]/10 text-[#059669] ring-[#059669]/30";
  return "bg-[#FFF7ED] text-[#C2410C] ring-[#FF7A00]/30";
}

function formatStatus(status?: string): string {
  return (status || "—").replace(/_/g, " ");
}

function formatActorRole(role?: string): string {
  return (role || "unknown").replace(/_/g, " ");
}

/**
 * Full review-history timeline from GET /courses/:id/review-history
 * (Stitch screen 15). Shows every recorded transition — submission and
 * resubmission events included — with actor role, decision, feedback and
 * timestamp. The API returns actor id + role only, so no actor display
 * name is shown (none is available).
 */
export const ReviewHistoryTimeline: React.FC<{
  history: CourseReviewHistory[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}> = ({ history, loading, error, onRetry }) => (
  <div>
    <div className="mb-4 flex items-center gap-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#FFF7ED] text-[#C2410C]">
        <History className="h-4 w-4" />
      </span>
      <h3 className={STITCH.h3}>Review History</h3>
      {history.length > 0 && (
        <span className="ml-auto rounded-full bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-bold text-[#64748B] ring-1 ring-[#E2E8F0]">
          {history.length} event{history.length !== 1 ? "s" : ""}
        </span>
      )}
    </div>

    <p className="mb-5 text-sm leading-6 text-[#475569]">
      Every status change recorded for this course, oldest first — submissions,
      institution and admin decisions, publishing, withdrawals and archiving.
      The latest review is also shown on the course record itself.
    </p>

    {loading ? (
      <div className="space-y-4" aria-label="Loading review history">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex gap-4">
            <div className="h-8 w-8 shrink-0 animate-pulse rounded-full bg-[#E2E8F0]" />
            <div className="flex-1 space-y-2 pt-1">
              <div className="h-4 w-2/3 animate-pulse rounded bg-[#E2E8F0]" />
              <div className="h-3 w-1/3 animate-pulse rounded bg-[#E2E8F0]" />
            </div>
          </div>
        ))}
      </div>
    ) : error ? (
      <div className="rounded-[12px] border border-[#DC2626]/25 bg-[#DC2626]/[0.03] p-4">
        <p className="text-sm font-bold text-[#1E293B]">
          Could not load review history
        </p>
        <p className="mt-1 text-sm text-[#475569]">{error}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 inline-flex items-center gap-1.5 rounded-[8px] bg-[#DC2626]/10 px-3 py-1.5 text-xs font-bold text-[#DC2626] transition hover:bg-[#DC2626]/15"
          >
            Try again
          </button>
        )}
      </div>
    ) : history.length === 0 ? (
      <div className="rounded-[12px] border border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 py-10 text-center">
        <Clock className="mx-auto mb-3 h-8 w-8 text-[#CBD5E1]" />
        <p className="text-sm font-bold text-[#1E293B]">No review events yet</p>
        <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-[#475569]">
          No status transitions have been recorded for this course yet. The
          first event appears here as soon as the course is submitted for
          review.
        </p>
      </div>
    ) : (
      <ol className="space-y-0">
        {history.map((event, index) => (
          <li key={event.id} className="relative flex gap-4 pb-6 last:pb-0">
            {index < history.length - 1 && (
              <span
                className="absolute left-[15px] top-8 h-[calc(100%-24px)] w-0.5 bg-[#E2E8F0]"
                aria-hidden="true"
              />
            )}
            <span
              className={cn(
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white ring-2",
                decisionTone(event.decision),
              )}
            >
              {decisionIcon(event.decision)}
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-sm font-bold text-[#1E293B]">
                {reviewDecisionLabel(event.decision)}
              </p>
              <p className="mt-1 text-sm text-[#475569]">
                {formatStatus(event.previous_status)}
                {" → "}
                <span className="font-semibold text-[#1E293B]">
                  {formatStatus(event.new_status)}
                </span>
              </p>
              {event.feedback && (
                <p className="mt-2 whitespace-pre-wrap rounded-[8px] bg-[#F8FAFC] p-3 text-sm leading-6 text-[#475569] ring-1 ring-[#E2E8F0]">
                  {event.feedback}
                </p>
              )}
              <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748B]">
                <span className="inline-flex items-center gap-1">
                  <Check className="h-3 w-3" />
                  {formatActorRole(event.actor_role)}
                </span>
                <span>{formatDateTime(event.created_at)}</span>
              </p>
            </div>
          </li>
        ))}
      </ol>
    )}
  </div>
);
