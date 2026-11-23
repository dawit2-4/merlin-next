"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { Search, Filter, Grid, List, ChevronDown, X, Clock } from "lucide-react";
import { cn } from "@/utils/cn";
import { courseService } from "@/features/course/services";
import {
  CourseCard,
  CoursePaginator,
  EmptyState,
} from "@/features/course/components";
import type { Course, CourseFilters as CourseFiltersType, CourseLevel, CourseAccessType } from "@/types/course";
import { formatNumber } from "@/utils/formatters";

const LEVEL_OPTIONS: { value: CourseLevel; label: string }[] = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

const ACCESS_TYPE_OPTIONS: { value: CourseAccessType; label: string }[] = [
  { value: "free", label: "Free" },
  { value: "premium", label: "Premium" },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest First" },
  { value: "oldest", label: "Oldest First" },
  { value: "title_asc", label: "Title A-Z" },
  { value: "title_desc", label: "Title Z-A" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
];

export default function CoursesPage() {
  const searchParams = useSearchParams();
  const [courses, setCourses] = useState<Course[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(12);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<CourseFiltersType["status"] | "all">("published");
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [level, setLevel] = useState<CourseLevel | "all">("all");
  const [accessType, setAccessType] = useState<CourseAccessType | "all">("all");
  const [sortBy, setSortBy] = useState("newest");
  const [showFilters, setShowFilters] = useState(false);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [categoryId, setCategoryId] = useState<string | "all">("all");

  // Fetch categories for filter dropdown
  useEffect(() => {
    courseService.listAllCategories()
      .then(setCategories)
      .catch(console.error);
  }, []);

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    try {
      const filters: CourseFiltersType = {
        status: status === "all" ? undefined : status,
        search: search || undefined,
        page,
        limit,
        category_id: categoryId === "all" ? undefined : categoryId,
        // Note: level and access_type filters would need backend support
        // For now we'll filter client-side
      };
      const res = await courseService.listCourses(filters);
      setCourses(res.courses);
      setTotal(res.total);
    } catch (err) {
      console.error("Failed to load courses:", err);
    } finally {
      setLoading(false);
    }
  }, [status, search, page, limit, categoryId]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  // Client-side filtering for level, access_type, and sorting
  const filteredAndSortedCourses = useMemo(() => {
    return courses
      .filter((course) => {
        if (level !== "all" && course.level !== level) return false;
        if (accessType !== "all" && course.access_type !== accessType) return false;
        return true;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case "newest":
            return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
          case "oldest":
            return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
          case "title_asc":
            return a.title.localeCompare(b.title);
          case "title_desc":
            return b.title.localeCompare(a.title);
          case "price_asc":
            return (a.price || 0) - (b.price || 0);
          case "price_desc":
            return (b.price || 0) - (a.price || 0);
          default:
            return 0;
        }
      });
  }, [courses, level, accessType, sortBy]);

  const clearFilters = () => {
    setSearch("");
    setStatus("published");
    setLevel("all");
    setAccessType("all");
    setCategoryId("all");
    setSortBy("newest");
    setPage(1);
  };

  const hasActiveFilters =
    search ||
    status !== "published" ||
    level !== "all" ||
    accessType !== "all" ||
    categoryId !== "all";

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="animate-pulse flex items-center justify-center h-64">
          <div className="h-8 w-48 rounded-full bg-slate-200" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200/60 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 font-heading">
                All Courses
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Explore {formatNumber(total)} courses from top educators
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={cn(
                  "p-2 rounded-lg text-sm transition-colors",
                  viewMode === "grid"
                    ? "bg-[#FF6000] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                )}
                aria-label="Grid view"
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={cn(
                  "p-2 rounded-lg text-sm transition-colors",
                  viewMode === "list"
                    ? "bg-[#FF6000] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                )}
                aria-label="List view"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Filters */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Search Bar */}
        <div className="relative max-w-md mb-4 sm:mb-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="search"
            placeholder="Search courses by title, description..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6000] focus:border-transparent transition-all"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Advanced Filters */}
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-end">
          {/* Filter Button (mobile) */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              "sm:hidden px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2 transition-colors",
              hasActiveFilters && "border-[#FF6000] text-[#FF6000]"
            )}
          >
            <Filter className="w-4 h-4" />
            Filters
            {hasActiveFilters && (
              <span className="w-1.5 h-1.5 bg-[#FF6000] rounded-full" />
            )}
          </button>

          {/* Filter Dropdown / Inline Filters */}
          {(showFilters || !hasActiveFilters) && (
            <div className={cn(
              "flex flex-col sm:flex-row gap-3 w-full sm:w-auto flex-wrap",
              showFilters ? "animate-in slide-in-from-top-2 fade-in duration-200" : ""
            )}>
              {/* Status Filter */}
              <div className="relative">
                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <select
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value as typeof status);
                    setPage(1);
                  }}
                  className="appearance-none pl-10 pr-8 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF6000] focus:border-transparent transition-all min-w-[150px]"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                  <option value="pending_review">Pending Review</option>
                  <option value="revision_required">Revision Required</option>
                  <option value="rejected">Rejected</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              </div>

              {/* Category Filter */}
              <div className="relative">
                <select
                  value={categoryId}
                  onChange={(e) => {
                    setCategoryId(e.target.value);
                    setPage(1);
                  }}
                  className="appearance-none pl-4 pr-8 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF6000] focus:border-transparent transition-all min-w-[150px]"
                >
                  <option value="all">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              </div>

              {/* Level Filter */}
              <div className="relative">
                <select
                  value={level}
                  onChange={(e) => {
                    setLevel(e.target.value as typeof level);
                    setPage(1);
                  }}
                  className="appearance-none pl-4 pr-8 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF6000] focus:border-transparent transition-all min-w-[150px]"
                >
                  <option value="all">All Levels</option>
                  {LEVEL_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              </div>

              {/* Access Type Filter */}
              <div className="relative">
                <select
                  value={accessType}
                  onChange={(e) => {
                    setAccessType(e.target.value as typeof accessType);
                    setPage(1);
                  }}
                  className="appearance-none pl-4 pr-8 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF6000] focus:border-transparent transition-all min-w-[150px]"
                >
                  <option value="all">All Access Types</option>
                  {ACCESS_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              </div>

              {/* Sort Select */}
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="appearance-none pl-4 pr-8 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF6000] focus:border-transparent transition-all min-w-[180px]"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              </div>

              {/* Clear Filters */}
              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-[#FF6000] dark:hover:text-[#FF6000] hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                >
                  Clear
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Results Count */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-4">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Showing {filteredAndSortedCourses.length} of {formatNumber(total)} courses
        </p>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {filteredAndSortedCourses.length === 0 ? (
          <EmptyState
            icon={<Clock className="w-12 h-12 text-slate-300" />}
            title="No courses found"
            description={
              search || hasActiveFilters
                ? "Try adjusting your search or filters."
                : "There are no published courses available yet."
            }
            action={
              hasActiveFilters ? (
                <button
                  onClick={clearFilters}
                  className="px-4 py-2 rounded-xl bg-[#FF6000] text-white text-xs font-bold hover:bg-[#E85500] transition-colors"
                >
                  Clear Filters
                </button>
              ) : null
            }
          />
        ) : (
          <>
            {viewMode === "grid" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {filteredAndSortedCourses.map((course) => (
                  <CourseCard key={course.id} course={course} variant="default" />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredAndSortedCourses.map((course) => (
                  <CourseCard
                    key={course.id}
                    course={course}
                    variant="compact"
                  />
                ))}
              </div>
            )}

            <CoursePaginator
              page={page}
              total={total}
              limit={limit}
              onPageChange={(p) => setPage(p)}
            />
          </>
        )}
      </div>
    </div>
  );
}
