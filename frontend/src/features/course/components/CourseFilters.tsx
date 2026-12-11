"use client";

import React, { useState, useRef, useEffect } from "react";
import { Search, X, ChevronDown, Tag, BookOpen, GraduationCap, ShieldCheck } from "lucide-react";
import { cn } from "@/utils/cn";
import { StatusBadge } from "./StatusBadge";
import { LevelBadge } from "./LevelBadge";
import type { CourseStatus, CourseLevel, CourseAccessType } from "@/types/course";
import { COURSE_STATUS, COURSE_STATUS_LABELS } from "@/types/course";

interface CourseFiltersProps {
  status?: CourseStatus;
  search?: string;
  level?: CourseLevel | "all";
  accessType?: CourseAccessType | "all";
  categoryId?: string;
  categories?: { id: string; name: string }[];
  onStatusChange: (status: CourseStatus | "") => void;
  onSearchChange: (search: string) => void;
  onLevelChange: (level: CourseLevel | "all") => void;
  onAccessTypeChange: (accessType: CourseAccessType | "all") => void;
  onCategoryChange: (categoryId: string) => void;
  className?: string;
}

// Labels come from COURSE_STATUS_LABELS, the single source of truth.
// The two review stages are separate options: institution approval moves
// a course from one to the other, and the move must be visible.
const STATUS_OPTIONS: { value: CourseStatus; label: string }[] = [
  { value: COURSE_STATUS.PUBLISHED, label: COURSE_STATUS_LABELS.published },
  { value: COURSE_STATUS.DRAFT, label: COURSE_STATUS_LABELS.draft },
  { value: COURSE_STATUS.ARCHIVED, label: COURSE_STATUS_LABELS.archived },
  {
    value: COURSE_STATUS.INSTITUTION_PENDING_REVIEW,
    label: COURSE_STATUS_LABELS.inst_pending_review,
  },
  {
    value: COURSE_STATUS.PENDING_REVIEW,
    label: COURSE_STATUS_LABELS.pending_review,
  },
  {
    value: COURSE_STATUS.REVISION_REQUIRED,
    label: COURSE_STATUS_LABELS.revision_required,
  },
  { value: COURSE_STATUS.REJECTED, label: COURSE_STATUS_LABELS.rejected },
];

const LEVEL_OPTIONS: { value: CourseLevel; label: string }[] = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

const ACCESS_TYPE_OPTIONS: { value: CourseAccessType; label: string }[] = [
  { value: "free", label: "Free" },
  { value: "premium", label: "Premium" },
];

export const CourseFilters: React.FC<CourseFiltersProps> = ({
  status,
  search,
  level = "all",
  accessType = "all",
  categoryId = "all",
  categories = [],
  onStatusChange,
  onSearchChange,
  onLevelChange,
  onAccessTypeChange,
  onCategoryChange,
  className = "",
}) => {
  const [isStatusOpen, setIsStatusOpen] = useState(false);
  const [isLevelOpen, setIsLevelOpen] = useState(false);
  const [isAccessTypeOpen, setIsAccessTypeOpen] = useState(false);
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const statusRef = useRef<HTMLDivElement>(null);
  const levelRef = useRef<HTMLDivElement>(null);
  const accessTypeRef = useRef<HTMLDivElement>(null);
  const categoryRef = useRef<HTMLDivElement>(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (statusRef.current && !statusRef.current.contains(event.target as Node)) {
        setIsStatusOpen(false);
      }
      if (levelRef.current && !levelRef.current.contains(event.target as Node)) {
        setIsLevelOpen(false);
      }
      if (accessTypeRef.current && !accessTypeRef.current.contains(event.target as Node)) {
        setIsAccessTypeOpen(false);
      }
      if (categoryRef.current && !categoryRef.current.contains(event.target as Node)) {
        setIsCategoryOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const hasActiveFilters = status || search || level !== "all" || accessType !== "all" || categoryId !== "all";

  return (
    <div className={cn("flex flex-col sm:flex-row gap-3 flex-wrap", className)}>
      {/* Search */}
      <div className="relative flex-1 min-w-[200px] max-w-md">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="search"
            placeholder="Search courses by title, description..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-12 pr-12 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6000] focus:border-transparent transition-all"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Clear search"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Status Filter */}
      <div className="relative" ref={statusRef}>
        <button
          type="button"
          onClick={() => setIsStatusOpen(!isStatusOpen)}
          className={cn(
            "flex items-center gap-2 px-4 py-3 rounded-xl border bg-white dark:bg-slate-800 text-sm font-medium transition-all",
            hasActiveFilters && status
              ? "border-[#FF6000] text-primary-hover bg-orange-50 dark:bg-orange-900/20"
              : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600"
          )}
          aria-expanded={isStatusOpen}
          aria-haspopup="listbox"
        >
          <Tag className="w-4.5 h-4.5 text-slate-400" />
          <span className="flex-1 text-left">
            {status ? (
              <StatusBadge status={status} size="xs" variant="soft" className="whitespace-nowrap" />
            ) : (
              <span className="text-slate-600 dark:text-slate-400">All Statuses</span>
            )}
          </span>
          <ChevronDown className={cn("w-4 h-4 text-slate-400 transition-transform", isStatusOpen && "rotate-180")} />
        </button>

        {isStatusOpen && (
          <div className="absolute z-50 mt-2 w-56 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg py-2 animate-in fade-in zoom-in-95 duration-200">
            <button
              type="button"
              onClick={() => {
                onStatusChange("");
                setIsStatusOpen(false);
              }}
              className={cn(
                "w-full text-left px-4 py-2.5 text-sm transition-colors flex items-center gap-2",
                !status
                  ? "bg-orange-50 dark:bg-orange-900/30 text-primary-hover font-bold"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
              )}
            >
              <span className="w-5" />
              All Statuses
            </button>
            {STATUS_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onStatusChange(opt.value);
                  setIsStatusOpen(false);
                }}
                className={cn(
                  "w-full text-left px-4 py-2.5 text-sm transition-colors flex items-center gap-2",
                  status === opt.value
                    ? "bg-orange-50 dark:bg-orange-900/30 text-primary-hover font-bold"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
                )}
              >
                <StatusBadge status={opt.value} size="xs" variant="soft" className="whitespace-nowrap" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Category Filter */}
      {categories.length > 0 && (
        <div className="relative" ref={categoryRef}>
          <button
            type="button"
            onClick={() => setIsCategoryOpen(!isCategoryOpen)}
            className={cn(
              "flex items-center gap-2 px-4 py-3 rounded-xl border bg-white dark:bg-slate-800 text-sm font-medium transition-all",
              hasActiveFilters && categoryId !== "all"
                ? "border-[#FF6000] text-primary-hover bg-orange-50 dark:bg-orange-900/20"
                : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600"
            )}
            aria-expanded={isCategoryOpen}
            aria-haspopup="listbox"
          >
            <BookOpen className="w-4.5 h-4.5 text-slate-400" />
            <span className="flex-1 text-left truncate">
              {categoryId !== "all"
                ? categories.find(c => c.id === categoryId)?.name || "Category"
                : "All Categories"}
            </span>
            <ChevronDown className={cn("w-4 h-4 text-slate-400 transition-transform", isCategoryOpen && "rotate-180")} />
          </button>

          {isCategoryOpen && (
            <div className="absolute z-50 mt-2 w-60 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg py-2 animate-in fade-in zoom-in-95 duration-200 max-h-60 overflow-y-auto">
              <button
                type="button"
                onClick={() => {
                  onCategoryChange("all");
                  setIsCategoryOpen(false);
                }}
                className={cn(
                  "w-full text-left px-4 py-2.5 text-sm transition-colors flex items-center gap-2",
                  categoryId === "all"
                    ? "bg-orange-50 dark:bg-orange-900/30 text-primary-hover font-bold"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
                )}
              >
                <span className="w-5" />
                All Categories
              </button>
              <hr className="my-1 border-slate-200 dark:border-slate-700" />
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    onCategoryChange(cat.id);
                    setIsCategoryOpen(false);
                  }}
                  className={cn(
                    "w-full text-left px-4 py-2.5 text-sm transition-colors",
                    categoryId === cat.id
                      ? "bg-orange-50 dark:bg-orange-900/30 text-primary-hover font-bold"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
                  )}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Level Filter */}
      <div className="relative" ref={levelRef}>
        <button
          type="button"
          onClick={() => setIsLevelOpen(!isLevelOpen)}
          className={cn(
            "flex items-center gap-2 px-4 py-3 rounded-xl border bg-white dark:bg-slate-800 text-sm font-medium transition-all",
            hasActiveFilters && level !== "all"
              ? "border-[#FF6000] text-primary-hover bg-orange-50 dark:bg-orange-900/20"
              : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600"
          )}
          aria-expanded={isLevelOpen}
          aria-haspopup="listbox"
        >
          <GraduationCap className="w-4.5 h-4.5 text-slate-400" />
          <span className="flex-1 text-left">
            {level !== "all" ? (
              <LevelBadge level={level} size="xs" variant="soft" className="whitespace-nowrap" />
            ) : (
              <span className="text-slate-600 dark:text-slate-400">All Levels</span>
            )}
          </span>
          <ChevronDown className={cn("w-4 h-4 text-slate-400 transition-transform", isLevelOpen && "rotate-180")} />
        </button>

        {isLevelOpen && (
          <div className="absolute z-50 mt-2 w-48 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg py-2 animate-in fade-in zoom-in-95 duration-200">
            <button
              type="button"
              onClick={() => {
                onLevelChange("all");
                setIsLevelOpen(false);
              }}
              className={cn(
                "w-full text-left px-4 py-2.5 text-sm transition-colors flex items-center gap-2",
                level === "all"
                  ? "bg-orange-50 dark:bg-orange-900/30 text-primary-hover font-bold"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
              )}
            >
              <span className="w-5" />
              All Levels
            </button>
            {LEVEL_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onLevelChange(opt.value);
                  setIsLevelOpen(false);
                }}
                className={cn(
                  "w-full text-left px-4 py-2.5 text-sm transition-colors flex items-center gap-2",
                  level === opt.value
                    ? "bg-orange-50 dark:bg-orange-900/30 text-primary-hover font-bold"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
                )}
              >
                <LevelBadge level={opt.value} size="xs" variant="soft" className="whitespace-nowrap" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Access Type Filter */}
      <div className="relative" ref={accessTypeRef}>
        <button
          type="button"
          onClick={() => setIsAccessTypeOpen(!isAccessTypeOpen)}
          className={cn(
            "flex items-center gap-2 px-4 py-3 rounded-xl border bg-white dark:bg-slate-800 text-sm font-medium transition-all",
            hasActiveFilters && accessType !== "all"
              ? "border-[#FF6000] text-primary-hover bg-orange-50 dark:bg-orange-900/20"
              : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600"
          )}
          aria-expanded={isAccessTypeOpen}
          aria-haspopup="listbox"
        >
          <ShieldCheck className="w-4.5 h-4.5 text-slate-400" />
          <span className="flex-1 text-left">
            {accessType !== "all" ? (
              <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold">
                {accessType.charAt(0).toUpperCase() + accessType.slice(1)}
              </span>
            ) : (
              <span className="text-slate-600 dark:text-slate-400">All Types</span>
            )}
          </span>
          <ChevronDown className={cn("w-4 h-4 text-slate-400 transition-transform", isAccessTypeOpen && "rotate-180")} />
        </button>

        {isAccessTypeOpen && (
          <div className="absolute z-50 mt-2 w-44 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg py-2 animate-in fade-in zoom-in-95 duration-200">
            <button
              type="button"
              onClick={() => {
                onAccessTypeChange("all");
                setIsAccessTypeOpen(false);
              }}
              className={cn(
                "w-full text-left px-4 py-2.5 text-sm transition-colors",
                accessType === "all"
                  ? "bg-orange-50 dark:bg-orange-900/30 text-primary-hover font-bold"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
              )}
            >
              All Types
            </button>
            {ACCESS_TYPE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onAccessTypeChange(opt.value);
                  setIsAccessTypeOpen(false);
                }}
                className={cn(
                  "w-full text-left px-4 py-2.5 text-sm transition-colors",
                  accessType === opt.value
                    ? "bg-orange-50 dark:bg-orange-900/30 text-primary-hover font-bold"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
                )}
              >
                <span className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold">
                    {opt.label}
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Clear Filters */}
      {hasActiveFilters && (
        <button
          onClick={() => {
            onStatusChange("");
            onSearchChange("");
            onLevelChange("all");
            onAccessTypeChange("all");
            onCategoryChange("all");
          }}
          className="px-4 py-3 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-primary-hover dark:hover:text-primary-hover hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors flex items-center gap-1.5 self-end"
        >
          <X className="w-4 h-4" />
          Clear All
        </button>
      )}
    </div>
  );
};