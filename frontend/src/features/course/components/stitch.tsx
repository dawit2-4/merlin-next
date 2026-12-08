"use client";

import React from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Clock,
  FileText,
  History,
  Layers,
  Send,
  XCircle,
} from "lucide-react";
import { cn } from "@/utils/cn";
import { formatDateTime } from "@/utils/formatters";

/**
 * Stitch design tokens for the AdadiNEXT Educator Lifecycle flow
 * (Google Stitch project 5910592735500251325).
 *
 * Scoped to the course-management pages and the public course detail
 * page only — the global design system and Tailwind tokens are untouched.
 *
 * Colours: Dark Slate #1E293B, Slate 900 #0F172A, Brand Orange #FF7A00
 * (dark slate text on orange, never white), Deep Orange #C2410C,
 * Light Slate #F8FAFC canvas, white cards, Emerald #059669,
 * Amber #D97706, Red #DC2626, Indigo #4F46E5, border #E2E8F0.
 * Type: H1 28/36 bold, H2 22/30, H3 18/26, Body 16/26.
 * Layout: max content 1200px, radius 8px inputs / 12px cards /
 * 16px modals / 999px pills.
 */

export const STITCH = {
  canvas: "bg-[#F8FAFC]",
  card: "bg-white border border-[#E2E8F0] rounded-[12px] shadow-sm",
  ink: "text-[#1E293B]",
  body: "text-[#475569]",
  muted: "text-[#64748B]",
  border: "border-[#E2E8F0]",
  shell: "mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8",
  h1: "text-[28px] leading-[36px] font-bold text-[#1E293B]",
  h2: "text-[22px] leading-[30px] font-bold text-[#1E293B]",
  h3: "text-[18px] leading-[26px] font-bold text-[#1E293B]",
  eyebrow:
    "text-[11px] font-bold uppercase tracking-wider text-primary-hover",
  input:
    "w-full rounded-[8px] border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#1E293B] placeholder:text-[#64748B] outline-none transition-all focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/25 disabled:bg-[#F8FAFC]",
  /** Brand-orange primary action: dark slate text on #FF7A00, never white. */
  primary:
    "inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#FF7A00] px-4 py-2.5 text-sm font-bold text-[#1E293B] shadow-sm transition-all hover:bg-[#FF8C1A] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50",
  secondary:
    "inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-semibold text-[#1E293B] transition-all hover:bg-[#F8FAFC] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50",
  danger:
    "inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#DC2626] px-4 py-2.5 text-sm font-bold text-white transition-all hover:bg-[#B91C1C] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50",
  pill: "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold",
} as const;

/** Course-local sub-navigation used by the Stitch Educator Suite screens. */
export interface CourseSubNavItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  badge?: number;
}

export const CourseSubNav: React.FC<{
  items: CourseSubNavItem[];
  active: string;
  onChange: (id: string) => void;
}> = ({ items, active, onChange }) => (
  <nav
    className="flex items-center gap-1 overflow-x-auto rounded-[12px] border border-[#E2E8F0] bg-white p-1 shadow-sm"
    aria-label="Course sections"
  >
    {items.map((item) => {
      const isActive = item.id === active;
      return (
        <button
          key={item.id}
          type="button"
          onClick={() => onChange(item.id)}
          aria-current={isActive ? "page" : undefined}
          className={cn(
            "flex shrink-0 items-center gap-2 rounded-[8px] px-3.5 py-2 text-sm font-semibold transition-all",
            isActive
              ? "bg-[#FF7A00] text-[#1E293B]"
              : "text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]",
          )}
        >
          {item.icon}
          {item.label}
          {item.badge !== undefined && item.badge > 0 && (
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[10px] font-bold",
                isActive
                  ? "bg-[#1E293B]/10 text-[#1E293B]"
                  : "bg-[#F8FAFC] text-[#64748B] ring-1 ring-[#E2E8F0]",
              )}
            >
              {item.badge}
            </span>
          )}
        </button>
      );
    })}
  </nav>
);

/** Stitch metric card (screen 1): big dark-slate number, small label. */
export const StitchStatCard: React.FC<{
  label: string;
  value: number | string;
  icon: React.ReactNode;
  sub?: string;
  accent?: string;
}> = ({ label, value, icon, sub, accent = "bg-[#FFF7ED] text-[#C2410C]" }) => (
  <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 shadow-sm sm:p-5">
    <div className="flex items-center justify-between gap-2">
      <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
        {label}
      </span>
      <span
        className={cn(
          "flex h-8 w-8 items-center justify-center rounded-[8px]",
          accent,
        )}
      >
        {icon}
      </span>
    </div>
    <p className="mt-2 text-[28px] leading-[36px] font-bold text-[#1E293B]">
      {value}
    </p>
    {sub && <p className="mt-1 text-xs text-[#64748B]">{sub}</p>}
  </div>
);

/** Stitch screen 7 — publishing readiness checklist (5 real checks). */
export interface ReadinessCheckItem {
  label: string;
  met: boolean;
  detail?: string;
  actionHref?: string;
  actionLabel?: string;
}

export const ReadinessChecklist: React.FC<{
  checks: ReadinessCheckItem[];
  courseId: string;
}> = ({ checks }) => {
  const metCount = checks.filter((c) => c.met).length;
  const percent = Math.round((metCount / Math.max(checks.length, 1)) * 100);
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h3 className={STITCH.h3}>Publishing Readiness</h3>
        <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-[#FFF7ED] px-2.5 py-1 text-xs font-bold text-[#C2410C] ring-1 ring-[#FF7A00]/30">
          {metCount} / {checks.length} ready · {percent}%
        </span>
      </div>
      <div className="mb-4 h-2 overflow-hidden rounded-full bg-[#F1F5F9]">
        <div
          className="h-full rounded-full bg-[#059669] transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>
      <ul className="space-y-3" aria-label="Publishing requirements">
        {checks.map((check, index) => (
          <li
            key={index}
            className={cn(
              "flex items-start gap-3 rounded-[12px] border p-3",
              check.met
                ? "border-[#059669]/30 bg-[#059669]/[0.04]"
                : "border-[#DC2626]/25 bg-[#DC2626]/[0.03]",
            )}
          >
            <span
              className={cn(
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full",
                check.met ? "bg-[#059669] text-white" : "bg-white text-[#DC2626] ring-2 ring-[#DC2626]/40",
              )}
            >
              {check.met ? <Check className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
            </span>
            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  "text-sm font-semibold",
                  check.met ? "text-[#1E293B]" : "text-[#1E293B]",
                )}
              >
                {check.label}
              </p>
              {check.detail && (
                <p className="mt-0.5 text-sm text-[#475569]">{check.detail}</p>
              )}
              {check.actionHref && check.actionLabel && (
                <Link
                  href={check.actionHref}
                  className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-[#C2410C] hover:underline"
                >
                  {check.actionLabel}
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

/**
 * Stitch screen 10 — review tracking pipeline.
 * Stages are derived only from the real course status; there is no
 * compliance score or event log in the backend, so none is shown.
 * The two review stages are separate stages: institution approval moves
 * a course from "Institution Review" to "Platform Approval", and the
 * pipeline must move with it. They used to share one stage, so an
 * institution approval left the pipeline showing the same current stage.
 */
export const REVIEW_STAGES: {
  id: string;
  label: string;
  statuses: string[];
}[] = [
  { id: "draft", label: "Draft", statuses: ["draft"] },
  {
    id: "institution",
    label: "Institution Review",
    statuses: ["inst_pending_review"],
  },
  {
    id: "platform",
    label: "Platform Approval",
    statuses: ["pending_review"],
  },
  {
    id: "decision",
    label: "Review Decision",
    statuses: ["revision_required", "rejected"],
  },
  { id: "published", label: "Published", statuses: ["published"] },
];

export const ReviewPipeline: React.FC<{
  status: string;
  reviewFeedback?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewDecision?: string;
}> = ({ status, reviewFeedback, reviewedAt, reviewedBy, reviewDecision }) => {
  const currentIndex = Math.max(
    0,
    REVIEW_STAGES.findIndex((stage) => stage.statuses.includes(status)),
  );
  const isArchived = status === "archived";
  return (
    <div>
      <ol className="space-y-0">
        {REVIEW_STAGES.map((stage, index) => {
          const isCurrent = !isArchived && index === currentIndex;
          const isDone = !isArchived && index < currentIndex;
          const isPublishedStage = stage.id === "published";
          return (
            <li key={stage.id} className="relative flex gap-4 pb-6 last:pb-0">
              {index < REVIEW_STAGES.length - 1 && (
                <span
                  className={cn(
                    "absolute left-[15px] top-8 h-[calc(100%-24px)] w-0.5",
                    isDone ? "bg-[#059669]" : "bg-[#E2E8F0]",
                  )}
                  aria-hidden="true"
                />
              )}
              <span
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                  isDone
                    ? "bg-success-solid text-white"
                    : isCurrent
                      ? "bg-[#FF7A00] text-[#1E293B] ring-4 ring-[#FF7A00]/20"
                      : "bg-white text-[#64748B] ring-2 ring-[#E2E8F0]",
                )}
              >
                {isDone ? (
                  <Check className="h-4 w-4" />
                ) : isCurrent ? (
                  <Clock className="h-4 w-4" />
                ) : (
                  index + 1
                )}
              </span>
              <div className="min-w-0 flex-1 pt-0.5">
                <p className="text-sm font-bold text-[#1E293B]">
                  {stage.label}
                  {isCurrent && (
                    <span className="ml-2 rounded-full bg-[#FF7A00] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#1E293B]">
                      Current stage
                    </span>
                  )}
                  {isDone && (
                    <span className="ml-2 rounded-full bg-[#059669]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#059669]">
                      Done
                    </span>
                  )}
                </p>
                {isCurrent && stage.id === "institution" && (
                  <p className="mt-1 text-sm text-[#475569]">
                    Your course is with your institution for review. Editing
                    is disabled until the review is complete.
                  </p>
                )}
                {isCurrent && stage.id === "decision" && reviewFeedback && (
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[#475569]">
                    {reviewFeedback}
                  </p>
                )}
                {isPublishedStage && status === "published" && (
                  <p className="mt-1 text-sm text-[#475569]">
                    Your course is live and available to learners.
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {isArchived && (
        <p className="mt-4 rounded-[12px] bg-[#F8FAFC] p-3 text-sm text-[#475569] ring-1 ring-[#E2E8F0]">
          This course is archived. It is outside the review pipeline.
        </p>
      )}
      {(reviewedAt || reviewedBy || reviewDecision) && (
        <div className="mt-5 space-y-2 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm">
          {reviewDecision && (
            <p className="text-[#475569]">
              <span className="font-semibold text-[#1E293B]">Decision: </span>
              {reviewDecision}
            </p>
          )}
          {reviewedAt && (
            <p className="text-[#475569]">
              <span className="font-semibold text-[#1E293B]">Reviewed: </span>
              {formatDateTime(reviewedAt)}
            </p>
          )}
          {reviewedBy && (
            <p className="break-all text-[#475569]">
              <span className="font-semibold text-[#1E293B]">Reviewed by: </span>
              <span className="font-mono text-xs">{reviewedBy}</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
};

/**
 * Stitch screen 15 — review history & audit trail (legacy).
 * Superseded by ReviewHistoryTimeline (features/course/components),
 * which renders the real append-only timeline from
 * GET /courses/:id/review-history. This component only shows the
 * course record's own timestamps / latest-review fields and is kept
 * for reference; prefer the timeline component for new uses.
 */
export const ReviewHistory: React.FC<{
  status: string;
  createdAt?: string;
  updatedAt?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewDecision?: string;
  reviewFeedback?: string;
}> = ({
  status,
  createdAt,
  updatedAt,
  reviewedAt,
  reviewedBy,
  reviewDecision,
  reviewFeedback,
}) => {
  const events: {
    icon: React.ReactNode;
    title: string;
    detail?: string;
    at?: string;
  }[] = [
    {
      icon: <FileText className="h-4 w-4" />,
      title: "Course created",
      at: createdAt,
    },
    {
      icon: <Send className="h-4 w-4" />,
      title: `Current status: ${status.replace(/_/g, " ")}`,
      detail: "Last updated",
      at: updatedAt,
    },
  ];
  if (reviewedAt || reviewDecision || reviewFeedback) {
    events.push({
      icon: <CheckCircle2 className="h-4 w-4" />,
      title: reviewDecision
        ? `Review decision: ${reviewDecision}`
        : "Review recorded",
      detail: reviewFeedback,
      at: reviewedAt,
    });
  }
  return (
    <div>
      <div className="mb-4 flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#FFF7ED] text-[#C2410C]">
          <History className="h-4 w-4" />
        </span>
        <h3 className={STITCH.h3}>Review History</h3>
      </div>
      <p className="mb-5 text-sm leading-6 text-[#475569]">
        The history below comes only from the course record itself. The
        backend does not keep a separate event log, so no other review
        events are available.
      </p>
      <ol className="space-y-0">
        {events.map((event, index) => (
          <li key={index} className="relative flex gap-4 pb-6 last:pb-0">
            {index < events.length - 1 && (
              <span
                className="absolute left-[15px] top-8 h-[calc(100%-24px)] w-0.5 bg-[#E2E8F0]"
                aria-hidden="true"
              />
            )}
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[#1E293B] ring-2 ring-[#E2E8F0]">
              {event.icon}
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-sm font-bold text-[#1E293B]">{event.title}</p>
              {event.detail && (
                <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[#475569]">
                  {event.detail}
                </p>
              )}
              {event.at ? (
                <p className="mt-1 text-xs text-[#64748B]">
                  {formatDateTime(event.at)}
                </p>
              ) : (
                <p className="mt-1 text-xs text-[#64748B]">Date not recorded</p>
              )}
              {index === events.length - 1 && reviewedBy && (
                <p className="mt-1 break-all text-xs text-[#64748B]">
                  Reviewed by{" "}
                  <span className="font-mono">{reviewedBy}</span>
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-2 flex items-start gap-3 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-4">
        <Layers className="mt-0.5 h-4 w-4 shrink-0 text-[#64748B]" />
        <p className="text-sm leading-6 text-[#475569]">
          Course ID{" "}
          <span className="font-mono text-xs text-[#1E293B]">
            (shown on the course overview)
          </span>{" "}
          is the only identifier recorded for this course. No integrity
          checksum is provided by the backend.
        </p>
      </div>
    </div>
  );
};
