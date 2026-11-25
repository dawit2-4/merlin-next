"use client";

import React from "react";
import { cn } from "@/utils/cn";

export type CourseLevel = "beginner" | "intermediate" | "advanced";
export type BadgeSize = "xs" | "sm" | "md";

interface LevelBadgeProps {
  level: CourseLevel;
  size?: BadgeSize;
  className?: string;
}

const sizeClasses: Record<BadgeSize, string> = {
  xs: "px-1.5 py-0.5 text-[9px]",
  sm: "px-2 py-0.5 text-[10px]",
  md: "px-2.5 py-1 text-xs",
};

const levelConfig = {
  beginner: {
    label: "Beginner",
    bg: "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    icon: "🌱",
  },
  intermediate: {
    label: "Intermediate",
    bg: "bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
    icon: "📈",
  },
  advanced: {
    label: "Advanced",
    bg: "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400",
    icon: "🚀",
  },
};

export const LevelBadge: React.FC<LevelBadgeProps> = ({
  level,
  size = "sm",
  className = "",
}) => {
  const config = levelConfig[level] || levelConfig.beginner;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 font-bold uppercase tracking-wider rounded-full",
        sizeClasses[size],
        config.bg,
        className,
      )}
    >
      <span aria-hidden="true">{config.icon}</span>
      {config.label}
    </span>
  );
};