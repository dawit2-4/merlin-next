"use client";

import React from "react";
import { cn } from "@/utils/cn";
import { BookOpen, Search, Filter, PlusCircle, ArrowRight } from "lucide-react";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  variant?: "default" | "search" | "filter" | "create";
}

const variantIcons = {
  default: BookOpen,
  search: Search,
  filter: Filter,
  create: PlusCircle,
};

const variantColors = {
  default: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
  search: "bg-orange-50 text-primary-hover dark:bg-orange-900/30 dark:text-orange-400",
  filter: "bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400",
  create: "bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400",
};

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className = "",
  variant = "default",
}) => {
  const IconComponent = variantIcons[variant];
  const iconColor = variantColors[variant];

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center py-16 px-6 animate-in fade-in duration-300",
        className
      )}
    >
      <div className={cn("w-20 h-20 rounded-2xl flex items-center justify-center mb-6 shadow-lg", iconColor)}>
        {icon || <IconComponent className="w-10 h-10" />}
      </div>
      <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">{title}</h3>
      {description && (
        <p className="text-base text-slate-500 dark:text-slate-400 mb-8 max-w-md leading-relaxed">
          {description}
        </p>
      )}
      {action && (
        <div className="flex items-center gap-2">
          {action}
        </div>
      )}
    </div>
  );
};

export const CourseEmptyState: React.FC<{
  variant?: "search" | "filter" | "default";
  onClearFilters?: () => void;
}> = ({ variant = "default", onClearFilters }) => {
  const configs = {
    search: {
      title: "No courses match your search",
      description: "Try different keywords or check your spelling. You can also browse all courses below.",
      action: onClearFilters && (
        <button
          onClick={onClearFilters}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold shadow-md shadow-orange-500/25 transition-all active:scale-[0.98]"
        >
          <ArrowRight className="w-4 h-4" />
          Clear Search
        </button>
      ),
    },
    filter: {
      title: "No courses match your filters",
      description: "Try adjusting your filters or clear them to see all available courses.",
      action: onClearFilters && (
        <button
          onClick={onClearFilters}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold shadow-md shadow-orange-500/25 transition-all active:scale-[0.98]"
        >
          <Filter className="w-4 h-4" />
          Clear Filters
        </button>
      ),
    },
    default: {
      title: "No courses available yet",
      description: "Be the first to create a course or check back later for new additions.",
      action: undefined,
    },
  };

  const config = configs[variant];

  return (
    <EmptyState
      variant={variant === "default" ? "default" : variant}
      title={config.title}
      description={config.description}
      action={config.action}
    />
  );
};