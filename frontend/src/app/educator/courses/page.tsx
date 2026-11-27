"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import {
  CourseCard,
  EmptyState,
  CourseStatsBar,
  CourseCardSkeleton,
} from "@/features/course/components";
import type { Course } from "@/types/course";
import { ROUTES } from "@/constants/routes";
import {
  Search,
  Filter,
  ChevronDown,
  Grid,
  List,
  X,
  AlertCircle,
  RefreshCw,
  Plus,
  SlidersHorizontal,
  BookOpen,
  ArrowUpDown,
} from "lucide-react";
import { cn } from "@/utils/cn";

type CourseStatus =
  | "all"
  | "published"
  | "draft"
  | "archived"
  | "pending_review"
  | "revision_required"
  | "rejected";

type CourseLevel = "all" | "beginner" | "intermediate" | "advanced";

type SortOption =
  | "updated_desc"
  | "updated_asc"
  | "title_asc"
  | "title_desc"
  | "created_desc"
  | "created_asc";

const inputStyles =
  "appearance-none w-full pl-4 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#FF6000]/20 focus:border-[#FF6000] transition-all hover:border-slate-300 dark:hover:border-slate-600";

const filterChipStyles =
  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-orange-50 dark:bg-orange-950/30 text-[#FF6000] border border-orange-200/70 dark:border-orange-900/50 hover:bg-orange-100 dark:hover:bg-orange-950/50 transition-colors";

function getTimestamp(value?: string | null): number {
  if (!value) return 0;

  const timestamp = new Date(value).getTime();

  return Number.isNaN(timestamp) ? 0 : timestamp;
}

export default function EducatorCoursesPage() {
  const { isAuthenticated, activeRole, user } = useAuth();

  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<CourseStatus>("all");
  const [levelFilter, setLevelFilter] = useState<CourseLevel>("all");
  const [sortBy, setSortBy] = useState<SortOption>("updated_desc");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [showFilters, setShowFilters] = useState(false);

  // Stats
  const stats = useMemo(
    () => ({
      total: courses.length,
      published: courses.filter((c) => c.status === "published").length,
      draft: courses.filter((c) => c.status === "draft").length,
      archived: courses.filter((c) => c.status === "archived").length,
      pending_review: courses.filter((c) => c.status === "pending_review")
        .length,
      revision_required: courses.filter((c) => c.status === "revision_required")
        .length,
      rejected: courses.filter((c) => c.status === "rejected").length,
    }),
    [courses],
  );

  // Active filters
  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    statusFilter !== "all" ||
    levelFilter !== "all";

  const activeFilterCount =
    Number(searchQuery.trim().length > 0) +
    Number(statusFilter !== "all") +
    Number(levelFilter !== "all");

  // Filter and sort
  const filteredCourses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return courses
      .filter((course) => {
        if (query) {
          const titleMatch = (course.title || "").toLowerCase().includes(query);

          const descriptionMatch = (course.description || "")
            .toLowerCase()
            .includes(query);

          if (!titleMatch && !descriptionMatch) {
            return false;
          }
        }

        if (statusFilter !== "all" && course.status !== statusFilter) {
          return false;
        }

        if (levelFilter !== "all" && course.level !== levelFilter) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case "updated_desc":
            return getTimestamp(b.updated_at) - getTimestamp(a.updated_at);

          case "updated_asc":
            return getTimestamp(a.updated_at) - getTimestamp(b.updated_at);

          case "created_desc":
            return getTimestamp(b.created_at) - getTimestamp(a.created_at);

          case "created_asc":
            return getTimestamp(a.created_at) - getTimestamp(b.created_at);

          case "title_asc":
            return (a.title || "").localeCompare(b.title || "");

          case "title_desc":
            return (b.title || "").localeCompare(a.title || "");

          default:
            return 0;
        }
      });
  }, [courses, searchQuery, statusFilter, levelFilter, sortBy]);

  // Fetch courses
  const fetchCourses = useCallback(async () => {
    if (!user?.id) return;

    try {
      setLoading(true);
      setError(null);

      const res = await courseService.listCourses({
        educator_id: user.id,
        limit: 100,
      });

      setCourses(res.courses || []);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to load your courses. Please try again.";

      setError(message);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  // Authentication and role guard
  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }

    if (activeRole !== "educator") {
      window.location.href = ROUTES.DASHBOARD;
      return;
    }

    fetchCourses();
  }, [isAuthenticated, activeRole, fetchCourses]);

  // Clear filters
  const clearFilters = useCallback(() => {
    setSearchQuery("");
    setStatusFilter("all");
    setLevelFilter("all");
    setShowFilters(false);
  }, []);

  // Empty-state action
  const handleEmptyStateAction = useCallback(() => {
    if (hasActiveFilters) {
      clearFilters();
    }
  }, [hasActiveFilters, clearFilters]);

  if (!isAuthenticated || activeRole !== "educator") {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Page Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 py-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <BookOpen className="w-4 h-4 text-[#FF6000]" />
                <span className="text-xs font-semibold uppercase tracking-wider text-[#FF6000]">
                  Educator Workspace
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white font-heading">
                My Courses
              </h1>

              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                Manage your courses and track their progress
              </p>
            </div>

            <Link
              href={ROUTES.EDUCATOR_COURSE_CREATE}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF6000] hover:bg-[#E85500] text-white text-sm font-semibold shadow-lg shadow-orange-500/20 hover:shadow-orange-500/30 transition-all active:scale-[0.98] shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Create Course</span>
              <span className="sm:hidden">Create</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Overview heading */}
        <section className="mb-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Course Overview
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                A snapshot of your teaching activity
              </p>
            </div>
          </div>
        </section>

        {/* Statistics */}
        <div className="rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 sm:p-4 shadow-sm">
          <CourseStatsBar
            total={stats.total}
            published={stats.published}
            draft={stats.draft}
            archived={stats.archived}
            pending_review={stats.pending_review}
            revision_required={stats.revision_required}
            rejected={stats.rejected}
          />
        </div>

        {/* Search & Filters */}
        <section className="mt-6">
          <div className="rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm p-3 sm:p-4">
            <div className="flex flex-col xl:flex-row xl:items-center gap-3">
              {/* Search */}
              <div className="relative w-full xl:max-w-md xl:flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />

                <input
                  type="text"
                  placeholder="Search by course title or description..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6000]/20 focus:border-[#FF6000] focus:bg-white dark:focus:bg-slate-800 transition-all"
                  aria-label="Search courses"
                />

                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                    aria-label="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Controls */}
              <div className="flex flex-wrap items-center gap-2 xl:ml-auto">
                {/* Mobile filter toggle */}
                <button
                  type="button"
                  onClick={() => setShowFilters((prev) => !prev)}
                  className={cn(
                    "inline-flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm font-medium transition-all sm:hidden",
                    hasActiveFilters
                      ? "border-[#FF6000]/30 text-[#FF6000] bg-orange-50 dark:bg-orange-950/20"
                      : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700",
                  )}
                  aria-expanded={showFilters}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  Filters
                  {activeFilterCount > 0 && (
                    <span className="inline-flex items-center justify-center min-w-5 h-5 px-1 text-[10px] font-bold rounded-full bg-[#FF6000] text-white">
                      {activeFilterCount}
                    </span>
                  )}
                </button>

                {/* Filter controls */}
                <div
                  className={cn(
                    "w-full sm:w-auto flex flex-col sm:flex-row gap-2",
                    showFilters ? "flex" : "hidden sm:flex",
                  )}
                >
                  {/* Status */}
                  <div className="relative min-w-[155px]">
                    <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />

                    <select
                      value={statusFilter}
                      onChange={(e) =>
                        setStatusFilter(e.target.value as CourseStatus)
                      }
                      className={cn(inputStyles, "pl-10")}
                      aria-label="Filter by status"
                    >
                      <option value="all">All Statuses</option>
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                      <option value="pending_review">Pending Review</option>
                      <option value="revision_required">
                        Revision Required
                      </option>
                      <option value="rejected">Rejected</option>
                      <option value="archived">Archived</option>
                    </select>

                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  </div>

                  {/* Level */}
                  <div className="relative min-w-[140px]">
                    <select
                      value={levelFilter}
                      onChange={(e) =>
                        setLevelFilter(e.target.value as CourseLevel)
                      }
                      className={inputStyles}
                      aria-label="Filter by level"
                    >
                      <option value="all">All Levels</option>
                      <option value="beginner">Beginner</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="advanced">Advanced</option>
                    </select>

                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  </div>

                  {/* Sort */}
                  <div className="relative min-w-[175px]">
                    <ArrowUpDown className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />

                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      className={cn(inputStyles, "pl-10")}
                      aria-label="Sort courses"
                    >
                      <option value="updated_desc">Recently Updated</option>
                      <option value="updated_asc">Oldest Updated</option>
                      <option value="created_desc">Newest First</option>
                      <option value="created_asc">Oldest First</option>
                      <option value="title_asc">Title A-Z</option>
                      <option value="title_desc">Title Z-A</option>
                    </select>

                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  </div>

                  {/* Clear filters */}
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-[#FF6000] hover:bg-orange-50 dark:hover:bg-orange-950/20 transition-colors whitespace-nowrap"
                    >
                      <X className="w-3.5 h-3.5" />
                      Clear
                    </button>
                  )}
                </div>

                {/* View toggle */}
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl p-1 shrink-0 border border-slate-200/50 dark:border-slate-700/50">
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    className={cn(
                      "p-2 rounded-lg transition-all",
                      viewMode === "grid"
                        ? "bg-white dark:bg-slate-700 shadow-sm text-[#FF6000]"
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200",
                    )}
                    aria-label="Grid view"
                    aria-pressed={viewMode === "grid"}
                  >
                    <Grid className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    className={cn(
                      "p-2 rounded-lg transition-all",
                      viewMode === "list"
                        ? "bg-white dark:bg-slate-700 shadow-sm text-[#FF6000]"
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200",
                    )}
                    aria-label="List view"
                    aria-pressed={viewMode === "list"}
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Active filters */}
            {hasActiveFilters && !loading && (
              <div className="flex flex-wrap items-center gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {filteredCourses.length} of {courses.length} courses
                </span>

                {searchQuery.trim() && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className={filterChipStyles}
                  >
                    Search: {searchQuery}
                    <X className="w-3 h-3" />
                  </button>
                )}

                {statusFilter !== "all" && (
                  <button
                    type="button"
                    onClick={() => setStatusFilter("all")}
                    className={filterChipStyles}
                  >
                    Status: {statusFilter.replace(/_/g, " ")}
                    <X className="w-3 h-3" />
                  </button>
                )}

                {levelFilter !== "all" && (
                  <button
                    type="button"
                    onClick={() => setLevelFilter("all")}
                    className={filterChipStyles}
                  >
                    Level: {levelFilter}
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Error State */}
        {error && !loading && (
          <div className="mt-6 rounded-2xl border border-red-200 dark:border-red-900/40 bg-white dark:bg-slate-900 p-5 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-red-50 dark:bg-red-950/30 shrink-0">
                <AlertCircle className="w-5 h-5 text-red-500" />
              </div>

              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Failed to load courses
                </h3>

                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 break-words">
                  {error}
                </p>

                <button
                  type="button"
                  onClick={fetchCourses}
                  className="inline-flex items-center gap-2 mt-4 px-3.5 py-2 rounded-xl bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 text-sm font-semibold hover:bg-red-100 dark:hover:bg-red-950/50 transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  Try Again
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Course Results */}
        <section className="mt-6">
          {loading ? (
            <div
              className={cn(
                "grid gap-5",
                viewMode === "grid"
                  ? "grid-cols-1 md:grid-cols-2 xl:grid-cols-3"
                  : "grid-cols-1",
              )}
            >
              {Array.from({ length: 6 }).map((_, i) => (
                <CourseCardSkeleton
                  key={i}
                  variant={viewMode === "grid" ? "default" : "compact"}
                />
              ))}
            </div>
          ) : error ? null : filteredCourses.length === 0 ? (
            <div className="rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-8 shadow-sm">
              <EmptyState
                icon={
                  <span className="text-4xl" role="img" aria-label="Books">
                    📚
                  </span>
                }
                title={hasActiveFilters ? "No courses found" : "No courses yet"}
                description={
                  hasActiveFilters
                    ? "Try adjusting your search or filters to find what you're looking for."
                    : "Create your first course to start teaching."
                }
                action={
                  hasActiveFilters ? (
                    <button
                      type="button"
                      onClick={handleEmptyStateAction}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF6000] text-white text-sm font-semibold shadow-sm hover:bg-[#E85500] transition-all active:scale-[0.98]"
                    >
                      <X className="w-4 h-4" />
                      Clear Filters
                    </button>
                  ) : (
                    <Link
                      href={ROUTES.EDUCATOR_COURSE_CREATE}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF6000] text-white text-sm font-semibold shadow-sm hover:bg-[#E85500] transition-all active:scale-[0.98]"
                    >
                      <Plus className="w-4 h-4" />
                      Create Course
                    </Link>
                  )
                }
              />
            </div>
          ) : (
            <>
              {/* Results heading */}
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Your Courses
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {filteredCourses.length}{" "}
                    {filteredCourses.length === 1 ? "course" : "courses"} found
                  </p>
                </div>

                {hasActiveFilters && (
                  <span className="text-xs text-slate-400 dark:text-slate-500">
                    Filtered results
                  </span>
                )}
              </div>

              {/* Cards */}
              <div
                className={cn(
                  "gap-5",
                  viewMode === "grid"
                    ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3"
                    : "flex flex-col",
                )}
              >
                {filteredCourses.map((course) => (
                  <CourseCard
                    key={course.id}
                    course={course}
                    variant={viewMode === "grid" ? "default" : "compact"}
                    showManageButton
                  />
                ))}
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
