"use client";

import React from "react";
import { cn } from "@/utils/cn";

export type CourseStatus = "published" | "draft" | "archived" | "pending_review" | "revision_required" | "rejected";
export type BadgeSize = "xs" | "sm" | "md";

interface StatusBadgeProps {
  status: CourseStatus;
  size?: BadgeSize;
  className?: string;
}

const sizeClasses: Record<BadgeSize, string> = {
  xs: "px-1.5 py-0.5 text-[9px]",
  sm: "px-2 py-0.5 text-[10px]",
  md: "px-2.5 py-1 text-xs",
};

const statusConfig = {
  published: {
    label: "Published",
    bg: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400",
  },
  draft: {
    label: "Draft",
    bg: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  },
  archived: {
    label: "Archived",
    bg: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  },
  pending_review: {
    label: "Pending Review",
    bg: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  },
  revision_required: {
    label: "Revision Required",
    bg: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400",
  },
  rejected: {
    label: "Rejected",
    bg: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  size = "sm",
  className = "",
}) => {
  const config = statusConfig[status] || statusConfig.draft;

  return (
    <span
      className={cn(
        "inline-flex items-center font-bold uppercase tracking-wider rounded-full",
        sizeClasses[size],
        config.bg,
        className,
      )}
    >
      {config.label}
    </span>
  );
};