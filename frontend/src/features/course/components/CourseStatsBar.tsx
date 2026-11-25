"use client";

import React from "react";
import { BookOpen, CheckCircle2, FileText, Archive } from "lucide-react";
import { cn } from "@/utils/cn";
import { formatNumber } from "@/utils/formatters";

interface StatItem {
  label: string;
  value: number;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
  darkBgColor: string;
}

interface CourseStatsBarProps {
  total: number;
  published: number;
  draft: number;
  archived: number;
  pending_review?: number;
  revision_required?: number;
  rejected?: number;
  className?: string;
}

export const CourseStatsBar: React.FC<CourseStatsBarProps> = ({
  total,
  published,
  draft,
  archived,
  pending_review = 0,
  revision_required = 0,
  rejected = 0,
  className = "",
}) => {
  const stats: StatItem[] = [
    {
      label: "Total Courses",
      value: total,
      icon: <BookOpen className="w-4 h-4" />,
      color: "text-slate-900 dark:text-white",
      bgColor: "bg-white dark:bg-slate-800",
      darkBgColor: "dark:bg-slate-800",
    },
    {
      label: "Published",
      value: published,
      icon: <CheckCircle2 className="w-4 h-4" />,
      color: "text-emerald-700 dark:text-emerald-400",
      bgColor: "bg-emerald-50 dark:bg-emerald-900/20",
      darkBgColor: "dark:bg-emerald-900/20",
    },
    {
      label: "Drafts",
      value: draft,
      icon: <FileText className="w-4 h-4" />,
      color: "text-yellow-700 dark:text-yellow-400",
      bgColor: "bg-yellow-50 dark:bg-yellow-900/20",
      darkBgColor: "dark:bg-yellow-900/20",
    },
    {
      label: "In Review",
      value: pending_review + revision_required,
      icon: <FileText className="w-4 h-4" />,
      color: "text-blue-700 dark:text-blue-400",
      bgColor: "bg-blue-50 dark:bg-blue-900/20",
      darkBgColor: "dark:bg-blue-900/20",
    },
    {
      label: "Rejected",
      value: rejected,
      icon: <Archive className="w-4 h-4" />,
      color: "text-red-700 dark:text-red-400",
      bgColor: "bg-red-50 dark:bg-red-900/20",
      darkBgColor: "dark:bg-red-900/20",
    },
    {
      label: "Archived",
      value: archived,
      icon: <Archive className="w-4 h-4" />,
      color: "text-slate-700 dark:text-slate-400",
      bgColor: "bg-slate-50 dark:bg-slate-800",
      darkBgColor: "dark:bg-slate-800",
    },
  ];

  return (
    <div
      className={cn(
        "grid grid-cols-2 md:grid-cols-4 gap-4 mb-8",
        className,
      )}
      role="region"
      aria-label="Course statistics"
    >
      {stats.map((stat) => (
        <div
          key={stat.label}
          className={cn(
            "rounded-2xl p-5 border border-slate-200/80 shadow-sm transition-shadow hover:shadow-md",
            stat.bgColor,
            stat.darkBgColor,
          )}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {stat.label}
            </span>
            <div className={cn("w-8 h-8 rounded-xl flex items-center justify-center", stat.color)}>
              {stat.icon}
            </div>
          </div>
          <p className={cn("text-2xl font-bold", stat.color)}>
            {formatNumber(stat.value)}
          </p>
        </div>
      ))}
    </div>
  );
};