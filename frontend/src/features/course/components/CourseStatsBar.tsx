"use client";

import React from "react";
import {
  BookOpen,
  CheckCircle2,
  FileText,
  Archive,
  Clock,
  XCircle,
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
  // set by the educator submit path). Counted together with
  // pending_review in the "In Review" card.
  inst_pending_review?: number;
  revision_required?: number;
  rejected?: number;
  className?: string;
}

/**
 * Stitch screen 1 metric cards. Every count is computed from the real
 * course list by the caller — no invented totals. All six real status
 * counts are kept (Stitch shows five cards; the sixth, Archived, is
 * kept so no real information is dropped).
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
      "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6",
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
      label="Drafts"
      value={draft}
      icon={<FileText className="h-4 w-4" />}
      sub="Not yet submitted"
      accent="bg-[#D97706]/10 text-[#D97706]"
    />
    <StitchStatCard
      label="In Review"
      value={pending_review + inst_pending_review + revision_required}
      icon={<Clock className="h-4 w-4" />}
      sub={`${pending_review + inst_pending_review} pending · ${revision_required} revision`}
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
