"use client";

import React from "react";
import { cn } from "@/utils/cn";

interface CourseCardSkeletonProps {
  variant?: "default" | "compact";
  className?: string;
}

export const CourseCardSkeleton: React.FC<CourseCardSkeletonProps> = ({
  variant = "default",
  className = "",
}) => {
  const baseClasses =
    "group bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden animate-pulse";

  if (variant === "compact") {
    return (
      <article className={cn(baseClasses, "rounded-2xl", className)}>
        <div className="flex items-center gap-4 p-4">
          <div className="w-20 h-20 rounded-xl bg-slate-200 flex-shrink-0" />
          <div className="flex-1 min-w-0 space-y-2">
            <div className="h-4 w-3/4 bg-slate-200 rounded" />
            <div className="h-3 w-1/2 bg-slate-200 rounded" />
            <div className="h-3 w-1/3 bg-slate-200 rounded" />
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className={cn(baseClasses, className)}>
      <div className="h-48 bg-slate-200" />
      <div className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="h-5 w-3/4 bg-slate-200 rounded" />
          <div className="h-5 w-16 bg-slate-200 rounded-full" />
        </div>
        <div className="h-4 w-full bg-slate-200 rounded" />
        <div className="h-4 w-5/6 bg-slate-200 rounded" />
        <div className="flex items-center gap-4">
          <div className="h-4 w-24 bg-slate-200 rounded" />
          <div className="h-4 w-20 bg-slate-200 rounded" />
          <div className="h-4 w-20 bg-slate-200 rounded" />
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-5 w-20 bg-slate-200 rounded-full" />
            <div className="h-5 w-16 bg-slate-200 rounded" />
          </div>
          <div className="h-5 w-20 bg-slate-200 rounded" />
        </div>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-slate-200" />
          <div className="h-4 w-20 bg-slate-200 rounded" />
        </div>
      </div>
      <div className="border-t border-slate-100 p-4 bg-slate-50/50">
        <div className="w-full h-10 bg-slate-200 rounded-xl" />
      </div>
    </article>
  );
};