"use client";

import React from "react";
import { ChevronRight } from "lucide-react";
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
        "flex items-center justify-center gap-2 mt-8",
        className
      )}
      aria-label="Pagination"
    >
      <button
        type="button"
        onClick={() => goTo(page - 1)}
        disabled={page <= 1}
        className={
          page <= 1
            ? "px-3 py-1.5 rounded-xl text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-slate-400 border border-slate-200"
            : "px-3 py-1.5 rounded-xl text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-slate-700 border border-slate-200 hover:bg-slate-50 hover:text-slate-900"
        }
      >
        Previous
      </button>

      <span className="px-2 py-1.5 text-xs text-slate-500">
        Page {page} of {totalPages}
      </span>

      <button
        type="button"
        onClick={() => goTo(page + 1)}
        disabled={page >= totalPages}
        className={
          page >= totalPages
            ? "px-3 py-1.5 rounded-xl text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-slate-400 border border-slate-200"
            : "px-3 py-1.5 rounded-xl text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-slate-700 border border-slate-200 hover:bg-slate-50 hover:text-slate-900"
        }
      >
        Next <ChevronRight className="w-3 h-3 ml-1" />
      </button>
    </nav>
  );
};
