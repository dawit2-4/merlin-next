"use client";

import React from "react";
import { cn } from "@/utils/cn";
import { Sprout, TrendingUp, Rocket } from "lucide-react";

export type CourseLevel = "beginner" | "intermediate" | "advanced";
export type BadgeSize = "xs" | "sm" | "md" | "lg";

interface LevelBadgeProps {
  level: CourseLevel;
  size?: BadgeSize;
  className?: string;
  showIcon?: boolean;
  variant?: "default" | "soft" | "outline" | "pill";
}

const sizeClasses: Record<BadgeSize, string> = {
  xs: "px-1.5 py-0.5 text-[9px] gap-0.5",
  sm: "px-2 py-0.5 text-[10px] gap-1",
  md: "px-2.5 py-1 text-xs gap-1",
  lg: "px-3 py-1.5 text-sm gap-1.5",
};

const levelConfig = {
  beginner: {
    label: "Beginner",
    icon: Sprout,
    color: "emerald",
    bg: "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400",
    border: "border-emerald-100 dark:border-emerald-900/30",
    soft: "bg-emerald-100/50 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400",
    outline: "border-emerald-300 text-emerald-700 dark:border-emerald-600 dark:text-emerald-400",
    gradient: "from-emerald-500 to-emerald-600",
  },
  intermediate: {
    label: "Intermediate",
    icon: TrendingUp,
    color: "purple",
    bg: "bg-purple-50 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400",
    border: "border-purple-100 dark:border-purple-900/30",
    soft: "bg-purple-100/50 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
    outline: "border-purple-300 text-purple-700 dark:border-purple-600 dark:text-purple-400",
    gradient: "from-purple-500 to-purple-600",
  },
  advanced: {
    label: "Advanced",
    icon: Rocket,
    color: "orange",
    bg: "bg-orange-50 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400",
    border: "border-orange-100 dark:border-orange-900/30",
    soft: "bg-orange-100/50 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400",
    outline: "border-orange-300 text-orange-700 dark:border-orange-600 dark:text-orange-400",
    gradient: "from-orange-500 to-orange-600",
  },
};

const variantStyles = {
  default: (config: typeof levelConfig.beginner) => config.bg,
  soft: (config: typeof levelConfig.beginner) => config.soft,
  outline: (config: typeof levelConfig.beginner) => `border-2 ${config.outline} bg-transparent`,
  pill: (config: typeof levelConfig.beginner) => `bg-gradient-to-r ${config.gradient} text-white shadow-lg shadow-orange-500/25`,
};

export const LevelBadge: React.FC<LevelBadgeProps> = ({
  level,
  size = "sm",
  className = "",
  showIcon = true,
  variant = "default",
}) => {
  const config = levelConfig[level] || levelConfig.beginner;
  const IconComponent = config.icon;

  const isPill = variant === "pill";
  const baseClasses = isPill
    ? "inline-flex items-center font-bold uppercase tracking-wider rounded-full shadow-lg transition-all duration-300 hover:shadow-xl hover:scale-[1.02]"
    : "inline-flex items-center font-bold uppercase tracking-wider rounded-2xl border transition-all duration-200";

  return (
    <span
      className={cn(
        baseClasses,
        sizeClasses[size],
        variantStyles[variant](config),
        isPill && "border-0",
        className
      )}
    >
      {showIcon && <IconComponent className={cn("flex-shrink-0", size === "xs" && "w-2.5 h-2.5", size === "sm" && "w-3 h-3", size === "md" && "w-3.5 h-3.5", size === "lg" && "w-4 h-4")} aria-hidden="true" />}
      {config.label}
    </span>
  );
};

export const LevelIndicator: React.FC<{ level: CourseLevel; size?: "sm" | "md" | "lg"; className?: string }> = ({
  level,
  size = "md",
  className = "",
}) => {
  const config = levelConfig[level] || levelConfig.beginner;
  const sizeMap = { sm: "w-2 h-2", md: "w-3 h-3", lg: "w-4 h-4" };
  const colorMap: Record<string, string> = {
    emerald: "bg-emerald-500",
    purple: "bg-purple-500",
    orange: "bg-orange-500",
  };

  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <span
        className={cn(
          "rounded-full ring-2 ring-white dark:ring-slate-900 shadow-sm",
          sizeMap[size],
          colorMap[config.color] || "bg-slate-400"
        )}
      />
      <span className={cn("font-medium text-slate-700 dark:text-slate-300", size === "sm" && "text-xs", size === "md" && "text-sm", size === "lg" && "text-base")}>
        {config.label}
      </span>
    </div>
  );
};

export const LevelProgress: React.FC<{ level: CourseLevel; className?: string }> = ({ level, className = "" }) => {
  const config = levelConfig[level] || levelConfig.beginner;
  const progressMap = { beginner: 33, intermediate: 66, advanced: 100 };
  const colorMap: Record<string, string> = {
    emerald: "bg-emerald-500",
    purple: "bg-purple-500",
    orange: "bg-orange-500",
  };

  return (
    <div className={cn("w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden", className)}>
      <div
        className={cn(
          "h-full rounded-full transition-all duration-500 ease-out",
          colorMap[config.color] || "bg-slate-400"
        )}
        style={{ width: `${progressMap[level]}%` }}
      />
    </div>
  );
};