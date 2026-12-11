"use client";

import React from "react";
import { cn } from "@/utils/cn";
import { CheckCircle2, FileText, Archive, Clock, AlertCircle, XCircle } from "lucide-react";
import { COURSE_STATUS_LABELS } from "@/types/course";

export type CourseStatus =
  | "published"
  | "draft"
  | "archived"
  | "pending_review"
  | "inst_pending_review"
  | "revision_required"
  | "rejected";
export type BadgeSize = "xs" | "sm" | "md" | "lg";

interface StatusBadgeProps {
  status: CourseStatus;
  size?: BadgeSize;
  className?: string;
  showIcon?: boolean;
  variant?: "default" | "soft" | "outline";
}

const sizeClasses: Record<BadgeSize, string> = {
  xs: "px-1.5 py-0.5 text-[9px] gap-0.5",
  sm: "px-2 py-0.5 text-[10px] gap-1",
  md: "px-2.5 py-1 text-xs gap-1",
  lg: "px-3 py-1.5 text-sm gap-1.5",
};

const statusConfig = {
  published: {
    // Labels come from COURSE_STATUS_LABELS (types/course.ts), the single
    // source of truth — do not hardcode a different label here.
    label: COURSE_STATUS_LABELS.published,
    icon: CheckCircle2,
    bg: "bg-[#059669]/10 text-[#059669] ring-1 ring-[#059669]/30",
    border: "border-[#059669]/30",
    soft: "bg-[#059669]/10 text-[#059669]",
    outline: "border-[#059669] text-[#059669]",
  },
  draft: {
    label: COURSE_STATUS_LABELS.draft,
    icon: FileText,
    bg: "bg-[#D97706]/10 text-[#D97706] ring-1 ring-[#D97706]/30",
    border: "border-[#D97706]/30",
    soft: "bg-[#D97706]/10 text-[#D97706]",
    outline: "border-[#D97706] text-[#D97706]",
  },
  archived: {
    label: COURSE_STATUS_LABELS.archived,
    icon: Archive,
    bg: "bg-[#64748B]/10 text-[#64748B] ring-1 ring-[#64748B]/30",
    border: "border-[#64748B]/30",
    soft: "bg-[#64748B]/10 text-[#64748B]",
    outline: "border-[#64748B] text-[#64748B]",
  },
  pending_review: {
    label: COURSE_STATUS_LABELS.pending_review,
    icon: Clock,
    bg: "bg-[#4F46E5]/10 text-[#4F46E5] ring-1 ring-[#4F46E5]/30",
    border: "border-[#4F46E5]/30",
    soft: "bg-[#4F46E5]/10 text-[#4F46E5]",
    outline: "border-[#4F46E5] text-[#4F46E5]",
  },
  inst_pending_review: {
    label: COURSE_STATUS_LABELS.inst_pending_review,
    icon: Clock,
    bg: "bg-[#4F46E5]/10 text-[#4F46E5] ring-1 ring-[#4F46E5]/30",
    border: "border-[#4F46E5]/30",
    soft: "bg-[#4F46E5]/10 text-[#4F46E5]",
    outline: "border-[#4F46E5] text-[#4F46E5]",
  },
  revision_required: {
    label: COURSE_STATUS_LABELS.revision_required,
    icon: AlertCircle,
    bg: "bg-[#D97706]/10 text-[#D97706] ring-1 ring-[#D97706]/30",
    border: "border-[#D97706]/30",
    soft: "bg-[#D97706]/10 text-[#D97706]",
    outline: "border-[#D97706] text-[#D97706]",
  },
  rejected: {
    label: COURSE_STATUS_LABELS.rejected,
    icon: XCircle,
    bg: "bg-[#DC2626]/10 text-[#DC2626] ring-1 ring-[#DC2626]/30",
    border: "border-[#DC2626]/30",
    soft: "bg-[#DC2626]/10 text-[#DC2626]",
    outline: "border-[#DC2626] text-[#DC2626]",
  },
};

const variantStyles = {
  default: (config: typeof statusConfig.published) => config.bg,
  soft: (config: typeof statusConfig.published) => config.soft,
  outline: (config: typeof statusConfig.published) => `border-2 ${config.outline} bg-transparent`,
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  size = "sm",
  className = "",
  showIcon = true,
  variant = "default",
}) => {
  const config = statusConfig[status] || statusConfig.draft;
  const IconComponent = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center font-bold uppercase tracking-wider rounded-full transition-all duration-200",
        sizeClasses[size],
        variantStyles[variant](config),
        className
      )}
    >
      {showIcon && <IconComponent className={cn("flex-shrink-0", size === "xs" && "w-2.5 h-2.5", size === "sm" && "w-3 h-3", size === "md" && "w-3.5 h-3.5", size === "lg" && "w-4 h-4")} aria-hidden="true" />}
      {config.label}
    </span>
  );
};

export const StatusDot: React.FC<{ status: CourseStatus; size?: "sm" | "md" | "lg"; className?: string }> = ({
  status,
  size = "md",
  className = "",
}) => {
  const config = statusConfig[status] || statusConfig.draft;
  const sizeMap = { sm: "w-2 h-2", md: "w-3 h-3", lg: "w-4 h-4" };
  const bgColor = config.bg.replace("bg-", "").replace("text-", "").replace("dark:", "").split(" ")[0];
  const colorMap: Record<string, string> = {
    "emerald-50": "bg-emerald-500",
    "#059669]/10": "bg-[#059669]",
    "amber-50": "bg-amber-500",
    "rose-50": "bg-rose-500",
    "blue-50": "bg-blue-500",
    "orange-50": "bg-orange-500",
    "red-50": "bg-red-500",
    "#DC2626]/10": "bg-[#DC2626]",
    "#D97706]/10": "bg-[#D97706]",
    "#4F46E5]/10": "bg-[#4F46E5]",
    "#64748B]/10": "bg-[#64748B]",
  };

  return (
    <span
      className={cn(
        "rounded-full ring-2 ring-white dark:ring-slate-900 shadow-sm",
        sizeMap[size],
        colorMap[bgColor] || "bg-slate-400",
        className
      )}
      title={config.label}
    />
  );
};