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
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import { STITCH } from "@/features/course/components/stitch";
import type { Course } from "@/types/course";
import { ROUTES } from "@/constants/routes";
import {
  Search,
  ChevronDown,
  Grid,
  List,
  X,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Plus,
  SlidersHorizontal,
  BookOpen,
  ArrowUpDown,
  BarChart3,
  Layers,
  Clock,
} from "lucide-react";
import { cn } from "@/utils/cn";

type CourseStatus =
  | "all"
  | "published"
  | "draft"
  | "archived"
  | "pending_review"
  | "inst_pending_review"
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
  "appearance-none w-full pl-4 pr-10 py-2.5 rounded-[8px] border border-[#E2E8F0] bg-white text-sm font-medium text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#FF7A00]/25 focus:border-[#FF7A00] transition-all hover:border-[#CBD5E1]";

const filterChipStyles =
  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#FFF7ED] text-[#C2410C] ring-1 ring-[#FF7A00]/30 hover:bg-[#FFEDD5] transition-colors";

// The two review stages are separate tabs with the exact labels from
// COURSE_STATUS_LABELS — institution approval moves a course from the
// "Awaiting Institution Review" tab to the "Awaiting Platform Approval"
// tab. They used to share one "Pending Review" tab, so the move was
// invisible here too.
const STATUS_TABS: { id: CourseStatus; label: string }[] = [
  { id: "all", label: "All Courses" },
  { id: "published", label: "Published" },
  { id: "draft", label: "Draft" },
  { id: "inst_pending_review", label: "Awaiting Institution Review" },
  { id: "pending_review", label: "Awaiting Platform Approval" },
  { id: "revision_required", label: "Revision Requested" },
  { id: "rejected", label: "Rejected" },
  { id: "archived", label: "Archived" },
];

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
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  // Lifecycle action targets (confirmed via modal, then API call)
  const [archiveTarget, setArchiveTarget] = useState<Course | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Course | null>(null);
  const [withdrawTarget, setWithdrawTarget] = useState<Course | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<CourseStatus>("all");
  const [levelFilter, setLevelFilter] = useState<CourseLevel>("all");
  const [sortBy, setSortBy] = useState<SortOption>("updated_desc");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [showFilters, setShowFilters] = useState(false);

  // Stats — computed from the real course list only.
  const stats = useMemo(
    () => ({
      total: courses.length,
      published: courses.filter((c) => c.status === "published").length,
      draft: courses.filter((c) => c.status === "draft").length,
      archived: courses.filter((c) => c.status === "archived").length,
      pending_review: courses.filter((c) => c.status === "pending_review")
        .length,
      // Institution review is the status the educator submit path actually
      // sets (backend: inst_pending_review). It is counted separately from
      // admin pending_review — institution approval moves the course
      // between the two, and the move must be visible in the tabs below.
      inst_pending_review: courses.filter(
        (c) => c.status === "inst_pending_review",
      ).length,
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

        // Each status tab matches exactly one backend status. The two
        // review stages are separate tabs (see STATUS_TABS), so a course
        // moves tab when the institution approves it.
        if (statusFilter !== "all") {
          if (course.status !== statusFilter) {
            return false;
          }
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

  // --------------------------------------------------
  // Lifecycle actions (delete / archive / withdraw)
  // --------------------------------------------------

  const handleArchiveConfirm = async () => {
    if (!archiveTarget) return;
    setArchiveTarget(null);
    setActionBusy(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      await courseService.archiveCourse(archiveTarget.id);
      setActionSuccess(`"${archiveTarget.title}" archived. Enrollments, progress and history are preserved.`);
      await fetchCourses();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to archive course.");
    } finally {
      setActionBusy(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleteTarget(null);
    setActionBusy(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      await courseService.deleteCourse(deleteTarget.id);
      setActionSuccess(`"${deleteTarget.title}" deleted.`);
      await fetchCourses();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to delete course.";
      setActionError(
        /must be archived/i.test(message)
          ? "This course has enrollments, so it can only be archived — deleting would discard its history."
          : /withdraw/i.test(message)
            ? "This course is awaiting review. Withdraw it from review first, then delete it."
            : message,
      );
    } finally {
      setActionBusy(false);
    }
  };

  const handleWithdrawConfirm = async () => {
    if (!withdrawTarget) return;
    setWithdrawTarget(null);
    setActionBusy(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      await courseService.withdrawCourse(withdrawTarget.id);
      setActionSuccess(`"${withdrawTarget.title}" withdrawn from review and returned to draft.`);
      await fetchCourses();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to withdraw course.");
    } finally {
      setActionBusy(false);
    }
  };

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
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Page header — Stitch Educator Suite header */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/90 backdrop-blur-xl">
        <div className={STITCH.shell}>
          <div className="flex items-center justify-between gap-4 py-4">
            <div className="min-w-0">
              <p className="mb-1 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-primary-hover">
                <BookOpen className="h-3.5 w-3.5" />
                AdadiNEXT · Educator Suite
              </p>
              <h1 className="text-[28px] leading-[36px] font-bold tracking-tight text-[#1E293B]">
                My Courses
              </h1>
              <p className="mt-1 text-sm leading-6 text-[#475569]">
                Manage your courses and track their progress
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {/* Review Queue: the educator's courses awaiting a review
                  decision, in either review stage. Filters the list below
                  instead of linking anywhere — there is no separate
                  educator review-queue route. */}
              <button
                type="button"
                onClick={() => setStatusFilter("inst_pending_review")}
                className={cn(STITCH.secondary, "shrink-0")}
                title="Show courses awaiting institution review"
              >
                <Clock className="h-4 w-4" />
                <span className="hidden sm:inline">Review Queue</span>
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FFF7ED] px-1.5 text-[11px] font-bold text-[#C2410C] ring-1 ring-[#FF7A00]/30">
                  {stats.inst_pending_review + stats.pending_review}
                </span>
              </button>

              <Link
                href={ROUTES.EDUCATOR_ANALYTICS}
                className={cn(STITCH.secondary, "shrink-0")}
                title="Enrollment analytics for your courses"
              >
                <BarChart3 className="h-4 w-4" />
                <span className="hidden sm:inline">Analytics</span>
              </Link>

              <Link href={ROUTES.EDUCATOR_COURSE_CREATE} className={cn(STITCH.primary, "shrink-0")}>
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Create Course</span>
                <span className="sm:hidden">Create</span>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className={cn(STITCH.shell, "py-6 sm:py-8")}>
        {/* Statistics — Stitch metric cards (screen 1) */}
        <section aria-label="Course overview">
          <CourseStatsBar
            total={stats.total}
            published={stats.published}
            draft={stats.draft}
            archived={stats.archived}
            pending_review={stats.pending_review}
            inst_pending_review={stats.inst_pending_review}
            revision_required={stats.revision_required}
            rejected={stats.rejected}
          />
        </section>

        {/* Search & Filters */}
        <section className="mt-6">
          <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-3 shadow-sm sm:p-4">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
              {/* Search */}
              <div className="relative w-full xl:max-w-md xl:flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />

                <input
                  type="text"
                  placeholder="Search by course title or description..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] py-2.5 pl-10 pr-10 text-sm text-[#1E293B] placeholder:text-[#64748B] focus:border-[#FF7A00] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF7A00]/25 transition-all"
                  aria-label="Search courses"
                />

                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#64748B] transition-colors hover:bg-[#F8FAFC] hover:text-[#1E293B]"
                    aria-label="Clear search"
                  >
                    <X className="h-4 w-4" />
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
                    "inline-flex items-center gap-2 rounded-[8px] border px-3 py-2.5 text-sm font-semibold transition-all sm:hidden",
                    hasActiveFilters
                      ? "border-[#FF7A00]/40 bg-[#FFF7ED] text-[#C2410C]"
                      : "border-[#E2E8F0] bg-white text-[#1E293B] hover:bg-[#F8FAFC]",
                  )}
                  aria-expanded={showFilters}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  Filters
                  {activeFilterCount > 0 && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FF7A00] px-1 text-[10px] font-bold text-[#1E293B]">
                      {activeFilterCount}
                    </span>
                  )}
                </button>

                {/* Filter controls */}
                <div
                  className={cn(
                    "flex w-full flex-col gap-2 sm:w-auto sm:flex-row",
                    showFilters ? "flex" : "hidden sm:flex",
                  )}
                >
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

                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                  </div>

                  {/* Sort */}
                  <div className="relative min-w-[175px]">
                    <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />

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

                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                  </div>

                  {/* Clear filters */}
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[8px] px-3 py-2.5 text-sm font-semibold text-[#64748B] transition-colors hover:bg-[#FFF7ED] hover:text-[#C2410C]"
                    >
                      <X className="h-3.5 w-3.5" />
                      Clear
                    </button>
                  )}
                </div>

                {/* View toggle */}
                <div className="flex shrink-0 items-center gap-1 rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] p-1">
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    className={cn(
                      "rounded-[8px] p-2 transition-all",
                      viewMode === "grid"
                        ? "bg-white text-[#C2410C] shadow-sm"
                        : "text-[#64748B] hover:text-[#1E293B]",
                    )}
                    aria-label="Grid view"
                    aria-pressed={viewMode === "grid"}
                  >
                    <Grid className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    className={cn(
                      "rounded-[8px] p-2 transition-all",
                      viewMode === "list"
                        ? "bg-white text-[#C2410C] shadow-sm"
                        : "text-[#64748B] hover:text-[#1E293B]",
                    )}
                    aria-label="List view"
                    aria-pressed={viewMode === "list"}
                  >
                    <List className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Status filter tabs — Stitch pill tabs (screen 1) */}
            <div
              className="mt-4 flex items-center gap-1.5 overflow-x-auto border-t border-[#E2E8F0] pt-3"
              role="tablist"
              aria-label="Filter by status"
            >
              {STATUS_TABS.map((tab) => {
                const count =
                  tab.id === "all"
                    ? stats.total
                    : (stats[tab.id as keyof typeof stats] ?? 0);
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setStatusFilter(tab.id)}
                    className={cn(
                      "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all",
                      active
                        ? "bg-[#FF7A00] text-[#1E293B]"
                        : "bg-[#F8FAFC] text-[#475569] ring-1 ring-[#E2E8F0] hover:text-[#1E293B]",
                    )}
                  >
                    {tab.label}
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                        active ? "bg-[#1E293B]/10 text-[#1E293B]" : "bg-white text-[#64748B]",
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active filters */}
            {hasActiveFilters && !loading && (
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#E2E8F0] pt-3">
                <span className="text-xs font-medium text-[#64748B]">
                  {filteredCourses.length} of {courses.length} courses
                </span>

                {searchQuery.trim() && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className={filterChipStyles}
                  >
                    Search: {searchQuery}
                    <X className="h-3 w-3" />
                  </button>
                )}

                {statusFilter !== "all" && (
                  <button
                    type="button"
                    onClick={() => setStatusFilter("all")}
                    className={filterChipStyles}
                  >
                    Status: {statusFilter.replace(/_/g, " ")}
                    <X className="h-3 w-3" />
                  </button>
                )}

                {levelFilter !== "all" && (
                  <button
                    type="button"
                    onClick={() => setLevelFilter("all")}
                    className={filterChipStyles}
                  >
                    Level: {levelFilter}
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Error State — Stitch screen 16, gateway / load failure */}
        {error && !loading && (
          <div className="mt-6 rounded-[12px] border border-[#DC2626]/25 bg-white p-5 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-[#DC2626]/10">
                <AlertCircle className="h-5 w-5 text-[#DC2626]" />
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-bold text-[#1E293B]">
                  Failed to load courses
                </h3>

                <p className="mt-1 break-words text-sm leading-6 text-[#475569]">
                  {error}
                </p>

                <button
                  type="button"
                  onClick={fetchCourses}
                  className="mt-4 inline-flex items-center gap-2 rounded-[8px] bg-[#DC2626]/10 px-3.5 py-2 text-sm font-bold text-[#DC2626] transition-colors hover:bg-[#DC2626]/15"
                >
                  <RefreshCw className="h-4 w-4" />
                  Try Again
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Course Results */}
        <section className="mt-6">
          {actionError && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-3 rounded-[12px] border border-[#DC2626]/25 bg-white p-4 text-[#DC2626]"
            >
              <AlertCircle className="mt-0.5 shrink-0" size={18} />
              <p className="flex-1 text-sm leading-6">{actionError}</p>
              <button
                type="button"
                onClick={() => setActionError(null)}
                className="rounded-[8px] p-1 transition hover:bg-[#DC2626]/5"
                aria-label="Dismiss error"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {actionSuccess && (
            <div
              role="status"
              className="mb-5 flex items-start gap-3 rounded-[12px] border border-[#059669]/25 bg-white p-4 text-[#059669]"
            >
              <CheckCircle2 className="mt-0.5 shrink-0" size={18} />
              <p className="flex-1 text-sm font-semibold text-[#1E293B]">
                {actionSuccess}
              </p>
              <button
                type="button"
                onClick={() => setActionSuccess(null)}
                className="rounded-[8px] p-1 transition hover:bg-[#059669]/5"
                aria-label="Dismiss success message"
              >
                <X size={16} />
              </button>
            </div>
          )}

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
            <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-8">
              <EmptyState
                icon={
                  <Layers className="h-10 w-10 text-primary-hover" />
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
                      className={STITCH.primary}
                    >
                      <X className="h-4 w-4" />
                      Clear Filters
                    </button>
                  ) : (
                    <Link
                      href={ROUTES.EDUCATOR_COURSE_CREATE}
                      className={STITCH.primary}
                    >
                      <Plus className="h-4 w-4" />
                      Create Course
                    </Link>
                  )
                }
              />
            </div>
          ) : (
            <>
              {/* Results heading */}
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-[18px] leading-[26px] font-bold text-[#1E293B]">
                    Your Courses
                  </h2>
                  <p className="mt-1 text-xs text-[#64748B]">
                    {filteredCourses.length}{" "}
                    {filteredCourses.length === 1 ? "course" : "courses"} found
                  </p>
                </div>

                {hasActiveFilters && (
                  <span className="text-xs text-[#64748B]">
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
                    educatorName={course.educator_name}
                    institutionName={course.institution_name}
                    variant={viewMode === "grid" ? "default" : "compact"}
                    showManageButton
                    onArchive={setArchiveTarget}
                    onDelete={setDeleteTarget}
                    onWithdraw={setWithdrawTarget}
                  />
                ))}
              </div>
            </>
          )}
        </section>
      </main>

      {/* Lifecycle confirmations */}
      <ConfirmationModal
        isOpen={archiveTarget !== null}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleArchiveConfirm}
        title="Archive course"
        message={`Archive "${archiveTarget?.title || "this course"}"? It will no longer be available to learners, but enrollments, progress, certificates, reviews and review history are preserved.`}
        confirmLabel="Archive"
        cancelLabel="Cancel"
        variant="primary"
        loading={actionBusy}
        icon="warning"
      />
      <ConfirmationModal
        isOpen={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete course"
        message={`Delete "${deleteTarget?.title || "this course"}"? This is a soft delete — enrollments, progress, certificates, reviews and history are never deleted. Courses with enrollments cannot be deleted and must be archived instead.`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        loading={actionBusy}
        icon="error"
      />
      <ConfirmationModal
        isOpen={withdrawTarget !== null}
        onClose={() => setWithdrawTarget(null)}
        onConfirm={handleWithdrawConfirm}
        title="Withdraw course from review"
        message={`Withdraw "${withdrawTarget?.title || "this course"}" from review and return it to draft? You will be able to edit it and resubmit when ready.`}
        confirmLabel="Withdraw"
        cancelLabel="Cancel"
        variant="primary"
        loading={actionBusy}
        icon="warning"
      />
    </div>
  );
}
