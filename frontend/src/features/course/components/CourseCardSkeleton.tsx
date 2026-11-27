"use client";

import React from "react";
import { cn } from "@/utils/cn";

interface CourseCardSkeletonProps {
  variant?: "default" | "compact" | "featured";
  className?: string;
}

export const CourseCardSkeleton: React.FC<CourseCardSkeletonProps> = ({
  variant = "default",
  className = "",
}) => {
  const baseClasses = "group bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden animate-pulse";

  if (variant === "compact") {
    return (
      <article className={cn(baseClasses, "rounded-2xl flex", className)}>
        <div className="flex items-center gap-4 p-4 w-full">
          <div className="w-20 h-20 rounded-xl bg-slate-200 dark:bg-slate-700 flex-shrink-0" />
          <div className="flex-1 min-w-0 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="h-4 w-3/4 bg-slate-200 dark:bg-slate-700 rounded" />
              <div className="h-4 w-16 bg-slate-200 dark:bg-slate-700 rounded" />
            </div>
            <div className="h-3 w-1/2 bg-slate-200 dark:bg-slate-700 rounded" />
            <div className="flex flex-wrap gap-3">
              <div className="h-3 w-20 bg-slate-200 dark:bg-slate-700 rounded" />
              <div className="h-3 w-24 bg-slate-200 dark:bg-slate-700 rounded" />
              <div className="h-3 w-24 bg-slate-200 dark:bg-slate-700 rounded" />
              <div className="h-3 w-28 bg-slate-200 dark:bg-slate-700 rounded" />
            </div>
          </div>
          <div className="flex flex-col items-end gap-2 px-2">
            <div className="h-5 w-20 bg-slate-200 dark:bg-slate-700 rounded-full" />
            <div className="h-8 w-8 bg-slate-200 dark:bg-slate-700 rounded-xl" />
          </div>
        </div>
      </article>
    );
  }

  if (variant === "featured") {
    return (
      <article className={cn(baseClasses, className)}>
        <div className="h-56 bg-slate-200 dark:bg-slate-700" />
        <div className="p-6 space-y-4">
          <div className="flex items-start justify-between">
            <div className="h-6 w-3/4 bg-slate-200 dark:bg-slate-700 rounded" />
            <div className="h-6 w-24 bg-slate-200 dark:bg-slate-700 rounded-full" />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-full bg-slate-200 dark:bg-slate-700 rounded" />
            <div className="h-4 w-5/6 bg-slate-200 dark:bg-slate-700 rounded" />
            <div className="h-4 w-2/3 bg-slate-200 dark:bg-slate-700 rounded" />
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="h-7 w-24 bg-slate-200 dark:bg-slate-700 rounded-lg" />
            <div className="h-7 w-28 bg-slate-200 dark:bg-slate-700 rounded-lg" />
            <div className="h-7 w-28 bg-slate-200 dark:bg-slate-700 rounded-lg" />
            <div className="h-7 w-32 bg-slate-200 dark:bg-slate-700 rounded-lg" />
          </div>
          <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-700" />
              <div className="space-y-1">
                <div className="h-3 w-24 bg-slate-200 dark:bg-slate-700 rounded" />
                <div className="h-2 w-16 bg-slate-200 dark:bg-slate-700 rounded" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-5 w-20 bg-slate-200 dark:bg-slate-700 rounded" />
              <div className="h-10 w-10 bg-slate-200 dark:bg-slate-700 rounded-xl" />
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className={cn(baseClasses, className)}>
      <div className="h-48 bg-slate-200 dark:bg-slate-700" />
      <div className="p-5 space-y-3">
        <div className="h-5 w-3/4 bg-slate-200 dark:bg-slate-700 rounded" />
        <div className="space-y-2">
          <div className="h-4 w-full bg-slate-200 dark:bg-slate-700 rounded" />
          <div className="h-4 w-5/6 bg-slate-200 dark:bg-slate-700 rounded" />
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="h-7 w-24 bg-slate-200 dark:bg-slate-700 rounded-lg" />
          <div className="h-7 w-28 bg-slate-200 dark:bg-slate-700 rounded-lg" />
          <div className="h-7 w-28 bg-slate-200 dark:bg-slate-700 rounded-lg" />
          <div className="h-7 w-32 bg-slate-200 dark:bg-slate-700 rounded-lg" />
        </div>
        <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="h-5 w-20 bg-slate-200 dark:bg-slate-700 rounded-full" />
            <div className="h-5 w-16 bg-slate-200 dark:bg-slate-700 rounded" />
          </div>
          <div className="h-8 w-10 bg-slate-200 dark:bg-slate-700 rounded-xl" />
        </div>
      </div>
      <div className="border-t border-slate-100 dark:border-slate-800 p-4 bg-slate-50/50 dark:bg-slate-800/50">
        <div className="w-full h-10 bg-slate-200 dark:bg-slate-700 rounded-xl" />
      </div>
    </article>
  );
};