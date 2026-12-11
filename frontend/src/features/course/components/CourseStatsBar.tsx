"use client";

import React from "react";
import {
  BookOpen,
  CheckCircle2,
  FileText,
  Archive,
  Clock,
  XCircle,
  Pencil,
} from "lucide-react";
import { cn } from "@/utils/cn";
import { StitchStatCard } from "./stitch";

interface CourseStatsBarProps {
  total: number;
  published: number;
  draft: number;
  archived: number;
  pending_review?: number;
  // Courses in institution review (backend status inst_pending_review,
  // set by the educator submit path). The two review stages are counted
  // separately — institution approval moves a course from one to the
  // other, and that move must be visible. They used to be summed into
  // one "In Review" card, so an institution approval changed nothing.
  inst_pending_review?: number;
  revision_required?: number;
  rejected?: number;
  className?: string;
}

/**
 * Stitch screen 1 metric cards. Every count is computed from the real
 * course list by the caller — no invented totals. The KPIs match the
 * Stitch View 1 row (total / editable / awaiting review / published),
 * with the remaining real status counts kept so no information is
 * dropped. "Editable" is draft + revision_required — the two statuses
 * the backend edit lock allows.
 */
export const CourseStatsBar: React.FC<CourseStatsBarProps> = ({
  total,
  published,
  draft,
  archived,
  pending_review = 0,
  inst_pending_review = 0,
  revision_required = 0,
  rejected = 0,
  className = "",
}) => (
  <div
    className={cn(
      "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4",
      className,
    )}
    role="region"
    aria-label="Course statistics"
  >
    <StitchStatCard
      label="Total Courses"
      value={total}
      icon={<BookOpen className="h-4 w-4" />}
      sub="All courses"
      accent="bg-[#F8FAFC] text-[#1E293B]"
    />
    <StitchStatCard
      label="Published"
      value={published}
      icon={<CheckCircle2 className="h-4 w-4" />}
      sub="Live for learners"
      accent="bg-[#059669]/10 text-[#059669]"
    />
    <StitchStatCard
      label="Editable"
      value={draft + revision_required}
      icon={<Pencil className="h-4 w-4" />}
      sub={`${draft} draft${draft !== 1 ? "s" : ""} · ${revision_required} revision${revision_required !== 1 ? "s" : ""}`}
      accent="bg-[#D97706]/10 text-[#D97706]"
    />
    <StitchStatCard
      label="Drafts"
      value={draft}
      icon={<FileText className="h-4 w-4" />}
      sub="Not yet submitted"
      accent="bg-[#D97706]/10 text-[#D97706]"
    />
    <StitchStatCard
      label="Awaiting Institution Review"
      value={inst_pending_review}
      icon={<Clock className="h-4 w-4" />}
      sub="With your institution"
      accent="bg-[#4F46E5]/10 text-[#4F46E5]"
    />
    <StitchStatCard
      label="Awaiting Platform Approval"
      value={pending_review}
      icon={<Clock className="h-4 w-4" />}
      sub="With the platform admin"
      accent="bg-[#4F46E5]/10 text-[#4F46E5]"
    />
    <StitchStatCard
      label="Rejected"
      value={rejected}
      icon={<XCircle className="h-4 w-4" />}
      sub="Needs a decision"
      accent="bg-[#DC2626]/10 text-[#DC2626]"
    />
    <StitchStatCard
      label="Archived"
      value={archived}
      icon={<Archive className="h-4 w-4" />}
      sub="No longer active"
      accent="bg-[#64748B]/10 text-[#64748B]"
    />
  </div>
);
