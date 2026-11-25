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
import { Search, Filter, ChevronDown, Grid, List, X, Loader2 } from "lucide-react";
import { cn } from "@/utils/cn";

export default function EducatorCoursesPage() {
  const { isAuthenticated, activeRole, user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "published" | "draft" | "archived" | "pending_review" | "revision_required" | "rejected"
  >("all");
  const [levelFilter, setLevelFilter] = useState<"all" | "beginner" | "intermediate" | "advanced">("all");
  const [sortBy, setSortBy] = useState<"updated_desc" | "updated_asc" | "title_asc" | "title_desc" | "created_desc" | "created_asc">("updated_desc");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [showFilters, setShowFilters] = useState(false);

  // Computed stats
  const stats = useMemo(() => ({
    total: courses.length,
    published: courses.filter(c => c.status === "published").length,
    draft: courses.filter(c => c.status === "draft").length,
    archived: courses.filter(c => c.status === "archived").length,
    pending_review: courses.filter(c => c.status === "pending_review").length,
    revision_required: courses.filter(c => c.status === "revision_required").length,
    rejected: courses.filter(c => c.status === "rejected").length,
  }), [courses]);

  // Filtered and sorted courses
  const filteredCourses = useMemo(() => {
    return courses
      .filter(course => {
        // Search filter
        if (searchQuery) {
          const query = searchQuery.toLowerCase();
          const titleMatch = course.title.toLowerCase().includes(query);
          const descMatch = (course.description || "").toLowerCase().includes(query);
          // category_name not available on base Course type - would need extended API
          if (!titleMatch && !descMatch) return false;
        }
        // Status filter
        if (statusFilter !== "all" && course.status !== statusFilter) return false;
        // Level filter
        if (levelFilter !== "all" && course.level !== levelFilter) return false;
        return true;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case "updated_desc":
            return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
          case "updated_asc":
            return new Date(a.updated_at).getTime() - new Date(b.updated_at).getTime();
          case "title_asc":
            return a.title.localeCompare(b.title);
          case "title_desc":
            return b.title.localeCompare(a.title);
          case "created_desc":
            return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
          case "created_asc":
            return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
          default:
            return 0;
        }
      });
  }, [courses, searchQuery, statusFilter, levelFilter, sortBy]);

  const fetchCourses = useCallback(async () => {
    try {
      setLoading(true);
      const res = await courseService.listCourses({
        educator_id: user?.id,
        limit: 100,
      });
      setCourses(res.courses);
    } catch (err: any) {
      setError(err.message || "Failed to load courses");
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (activeRole !== "educator") {
      window.location.href = ROUTES.DASHBOARD;
      return;
    }
    fetchCourses();
  }, [isAuthenticated, activeRole, fetchCourses]);

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setLevelFilter("all");
    setShowFilters(false);
  };

  const hasActiveFilters = searchQuery || statusFilter !== "all" || levelFilter !== "all";

  if (!isAuthenticated) return null;
  if (activeRole !== "educator") return null;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200/60 dark:border-slate-800 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white font-heading">
            My Courses
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage your courses, modules, and lessons
          </p>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Overview
            </div>
          </div>
          <Link
            href={ROUTES.EDUCATOR_COURSE_CREATE}
            className="px-4 py-2.5 rounded-xl bg-[#FF6000] hover:bg-[#E85500] text-white text-sm font-bold shadow-md shadow-orange-500/20 transition-all active:scale-[0.98] flex items-center gap-1.5"
          >
            <span className="w-4 h-4">+</span>
            <span>Create Course</span>
          </Link>
        </div>

        {/* Course Stats Bar */}
        <CourseStatsBar
          total={stats.total}
          published={stats.published}
          draft={stats.draft}
          archived={stats.archived}
          pending_review={stats.pending_review}
          revision_required={stats.revision_required}
          rejected={stats.rejected}
        />

        {/* Search, Filter, Sort Controls */}
        <div className="mb-6">
          {/* Search Bar */}
          <div className="relative max-w-md mb-4 sm:mb-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search courses by title, description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6000] focus:border-transparent transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Filters and Sort */}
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
                "flex flex-col sm:flex-row gap-3 w-full sm:w-auto",
                showFilters ? "animate-in slide-in-from-top-2 fade-in duration-200" : ""
              )}>
                {/* Status Filter */}
                <div className="relative">
                  <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                    className="appearance-none pl-10 pr-8 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF6000] focus:border-transparent transition-all min-w-[150px]"
                  >
                    <option value="all">All Status</option>
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="pending_review">Pending Review</option>
                    <option value="revision_required">Revision Required</option>
                    <option value="rejected">Rejected</option>
                    <option value="archived">Archived</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>

                {/* Level Filter */}
                <div className="relative">
                  <select
                    value={levelFilter}
                    onChange={(e) => setLevelFilter(e.target.value as typeof levelFilter)}
                    className="appearance-none pl-4 pr-8 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF6000] focus:border-transparent transition-all min-w-[150px]"
                  >
                    <option value="all">All Levels</option>
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>

                {/* Sort Select */}
                <div className="relative">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                    className="appearance-none pl-4 pr-8 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF6000] focus:border-transparent transition-all min-w-[180px]"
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

            {/* View Mode Toggle */}
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl p-1">
              <button
                onClick={() => setViewMode("grid")}
                className={cn(
                  "p-2 rounded-lg transition-colors",
                  viewMode === "grid"
                    ? "bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                )}
                aria-label="Grid view"
              >
                <Grid className="w-5 h-5" />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={cn(
                  "p-2 rounded-lg transition-colors",
                  viewMode === "list"
                    ? "bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                )}
                aria-label="List view"
              >
                <List className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/30 text-sm text-red-600 dark:text-red-400 flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            {error}
          </div>
        )}

        {/* Course List */}
        {loading ? (
          // Skeleton loading state
          <div className={cn(
            "grid gap-5",
            viewMode === "grid" ? "grid-cols-1 md:grid-cols-2 xl:grid-cols-3" : "grid-cols-1"
          )}>
            {[...Array(6)].map((_, i) => (
              <CourseCardSkeleton key={i} variant={viewMode === "grid" ? "default" : "compact"} />
            ))}
          </div>
        ) : filteredCourses.length === 0 ? (
          <EmptyState
            icon={<span className="w-12 h-12 text-slate-300 dark:text-slate-700">📚</span>}
            title={searchQuery || hasActiveFilters ? "No courses found" : "No courses yet"}
            description={searchQuery || hasActiveFilters
              ? "Try adjusting your search or filters."
              : "Create your first course to start teaching."}
            action={
              <Link
                href={ROUTES.EDUCATOR_COURSE_CREATE}
                className="px-4 py-2 rounded-xl bg-[#FF6000] text-white text-xs font-bold hover:bg-[#E85500] transition-colors"
              >
                {searchQuery || hasActiveFilters ? "Clear Filters" : "Create Course"}
              </Link>
            }
          />
        ) : (
          <div className={cn(
            "gap-5",
            viewMode === "grid"
              ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3"
              : "flex flex-col"
          )}>
            {filteredCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                variant={viewMode === "grid" ? "default" : "compact"}
                showManageButton
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}