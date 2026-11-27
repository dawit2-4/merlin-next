"use client";

import React from "react";
import { cn } from "@/utils/cn";
import { CheckCircle2, FileText, Archive, Clock, AlertCircle, XCircle } from "lucide-react";

export type CourseStatus = "published" | "draft" | "archived" | "pending_review" | "revision_required" | "rejected";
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
    label: "Published",
    icon: CheckCircle2,
    bg: "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400",
    border: "border-emerald-100 dark:border-emerald-900/30",
    soft: "bg-emerald-100/50 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400",
    outline: "border-emerald-300 text-emerald-700 dark:border-emerald-600 dark:text-emerald-400",
  },
  draft: {
    label: "Draft",
    icon: FileText,
    bg: "bg-amber-50 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400",
    border: "border-amber-100 dark:border-amber-900/30",
    soft: "bg-amber-100/50 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
    outline: "border-amber-300 text-amber-700 dark:border-amber-600 dark:text-amber-400",
  },
  archived: {
    label: "Archived",
    icon: Archive,
    bg: "bg-rose-50 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400",
    border: "border-rose-100 dark:border-rose-900/30",
    soft: "bg-rose-100/50 text-rose-800 dark:bg-rose-900/30 dark:text-rose-400",
    outline: "border-rose-300 text-rose-700 dark:border-rose-600 dark:text-rose-400",
  },
  pending_review: {
    label: "Pending Review",
    icon: Clock,
    bg: "bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400",
    border: "border-blue-100 dark:border-blue-900/30",
    soft: "bg-blue-100/50 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
    outline: "border-blue-300 text-blue-700 dark:border-blue-600 dark:text-blue-400",
  },
  revision_required: {
    label: "Revision Required",
    icon: AlertCircle,
    bg: "bg-orange-50 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400",
    border: "border-orange-100 dark:border-orange-900/30",
    soft: "bg-orange-100/50 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400",
    outline: "border-orange-300 text-orange-700 dark:border-orange-600 dark:text-orange-400",
  },
  rejected: {
    label: "Rejected",
    icon: XCircle,
    bg: "bg-red-50 text-red-700 dark:bg-red-900/40 dark:text-red-400",
    border: "border-red-100 dark:border-red-900/30",
    soft: "bg-red-100/50 text-red-800 dark:bg-red-900/30 dark:text-red-400",
    outline: "border-red-300 text-red-700 dark:border-red-600 dark:text-red-400",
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
        "inline-flex items-center font-bold uppercase tracking-wider rounded-2xl border transition-all duration-200",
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
    "amber-50": "bg-amber-500",
    "rose-50": "bg-rose-500",
    "blue-50": "bg-blue-500",
    "orange-50": "bg-orange-500",
    "red-50": "bg-red-500",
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