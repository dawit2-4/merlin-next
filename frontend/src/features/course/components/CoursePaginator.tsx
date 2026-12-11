"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/utils/cn";

interface CoursePaginatorProps {
  page: number;
  total: number;
  limit: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export const CoursePaginator: React.FC<CoursePaginatorProps> = ({
  page,
  total,
  limit,
  onPageChange,
  className = "",
}) => {
  const totalPages = Math.ceil(total / limit);
  if (totalPages <= 1) return null;

  const goTo = (p: number) => {
    if (p < 1 || p > totalPages) return;
    onPageChange(p);
  };

  return (
    <nav
      className={cn(
        "mt-10 flex items-center justify-center gap-2",
        className,
      )}
      aria-label="Pagination"
    >
      <button
        type="button"
        onClick={() => goTo(page - 1)}
        disabled={page <= 1}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-colors",
          page <= 1
            ? "cursor-not-allowed border-slate-200 text-slate-300 dark:border-slate-800 dark:text-slate-600"
            : "border-slate-200 bg-white text-slate-700 hover:border-orange-200 hover:bg-orange-50 hover:text-primary-hover dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200",
        )}
      >
        <ChevronLeft className="h-4 w-4" />
        Previous
      </button>

      <span className="rounded-xl border border-orange-200 bg-orange-50 px-3.5 py-2.5 text-sm font-bold text-primary-hover dark:border-orange-900/50 dark:bg-orange-950/30">
        Page {page} of {totalPages}
      </span>

      <button
        type="button"
        onClick={() => goTo(page + 1)}
        disabled={page >= totalPages}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-colors",
          page >= totalPages
            ? "cursor-not-allowed border-slate-200 text-slate-300 dark:border-slate-800 dark:text-slate-600"
            : "border-slate-200 bg-white text-slate-700 hover:border-orange-200 hover:bg-orange-50 hover:text-primary-hover dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200",
        )}
      >
        Next
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
};
