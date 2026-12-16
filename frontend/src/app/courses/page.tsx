"use client";

import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  Suspense,
} from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/store/AuthContext";
import { AppShell } from "@/components/layout/AppShell";
import { DashboardNavProvider } from "@/components/layout/DashboardNavContext";

import {
  Search,
  Grid,
  List,
  ChevronDown,
  X,
  SlidersHorizontal,
  BookOpen,
  GraduationCap,
  ShieldCheck,
  ArrowUpDown,
  RefreshCw,
  AlertCircle,
  Loader2,
  Sparkles,
  Users,
  Building2,
} from "lucide-react";

import { cn } from "@/utils/cn";
import { courseService } from "@/features/course/services";
import {
  SKILLS_STAGES,
  type SkillsStageId,
} from "@/features/course/educatorCourse";

import {
  CourseCard,
  CoursePaginator,
  CourseEmptyState,
} from "@/features/course/components";

import type {
  Course,
  CourseFilters as CourseFiltersType,
  CourseLevel,
  CourseAccessType,
} from "@/types/course";

import { formatNumber } from "@/utils/formatters";

// --------------------------------------------------
// Constants
// --------------------------------------------------

const PAGE_SIZE = 12;

const LEVEL_OPTIONS: {
  value: CourseLevel;
  label: string;
}[] = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

const ACCESS_TYPE_OPTIONS: {
  value: CourseAccessType;
  label: string;
}[] = [
  { value: "free", label: "Free" },
  { value: "premium", label: "Premium" },
];

// Age range = Skills stage (handoff §4.2): the four stages ARE the age
// ranges, so no custom min/max age field is needed.
const AGE_RANGE_OPTIONS: {
  value: SkillsStageId;
  label: string;
}[] = SKILLS_STAGES.map((stage) => ({
  value: stage.id,
  label: `${stage.ageRange} — ${stage.label}`,
}));

const PROVIDER_OPTIONS: {
  value: "institution" | "independent";
  label: string;
}[] = [
  { value: "institution", label: "Institution" },
  { value: "independent", label: "Independent educator" },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest First" },
  { value: "oldest", label: "Oldest First" },
  { value: "title_asc", label: "Title A–Z" },
  { value: "title_desc", label: "Title Z–A" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
] as const;

type SortOption = (typeof SORT_OPTIONS)[number]["value"];

interface Category {
  id: string;
  name: string;
}

// --------------------------------------------------
// Skeleton
// --------------------------------------------------

function CoursesPageSkeleton() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950">
      <div className="mx-auto max-w-7xl animate-pulse space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        <div className="space-y-3">
          <div className="h-8 w-48 rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-72 max-w-full rounded bg-slate-200 dark:bg-slate-800" />
        </div>

        <div className="h-14 rounded-[12px] bg-slate-200 dark:bg-slate-800" />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="h-48 bg-slate-200 dark:bg-slate-800" />

              <div className="space-y-3 p-5">
                <div className="h-5 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-4 w-full rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="mt-5 h-8 w-1/2 rounded bg-slate-200 dark:bg-slate-800" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// --------------------------------------------------
// Reusable filter select
// --------------------------------------------------

interface FilterSelectProps {
  icon: React.ReactNode;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  className?: string;
}

function FilterSelect({
  icon,
  value,
  onChange,
  options,
  placeholder,
  className,
}: FilterSelectProps) {
  return (
    <div className={cn("relative min-w-0", className)}>
      <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
        {icon}
      </div>

      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-700 outline-none transition hover:border-slate-300 focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/15 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600"
      >
        {placeholder && <option value="all">{placeholder}</option>}

        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      <ChevronDown
        size={15}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
      />
    </div>
  );
}

// --------------------------------------------------
// Page
// --------------------------------------------------

function CoursesPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const initialSearch = searchParams.get("search") || "";

  const [courses, setCourses] = useState<Course[]>([]);
  const [total, setTotal] = useState(0);

  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [search, setSearch] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);

  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const [level, setLevel] = useState<CourseLevel | "all">("all");
  const [accessType, setAccessType] = useState<CourseAccessType | "all">("all");
  const [skillsStage, setSkillsStage] = useState<SkillsStageId | "all">("all");
  const [providerType, setProviderType] = useState<
    "institution" | "independent" | "all"
  >("all");

  const [sortBy, setSortBy] = useState<SortOption>("newest");

  const [showFilters, setShowFilters] = useState(false);

  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState(false);
  const [categoryId, setCategoryId] = useState<string | "all">("all");

  // Prevent stale requests from overwriting newer results.
  const requestIdRef = useRef(0);

  // --------------------------------------------------
  // Search debounce
  // --------------------------------------------------

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [search]);

  // --------------------------------------------------
  // Synchronize search with URL
  // --------------------------------------------------

  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());

    if (search.trim()) {
      params.set("search", search.trim());
    } else {
      params.delete("search");
    }

    const queryString = params.toString();
    const nextUrl = queryString ? `${pathname}?${queryString}` : pathname;

    const currentUrl = `${pathname}${
      searchParams.toString() ? `?${searchParams.toString()}` : ""
    }`;

    if (nextUrl !== currentUrl) {
      router.replace(nextUrl, { scroll: false });
    }
  }, [search, searchParams, pathname, router]);

  // Handle browser back/forward search navigation.
  useEffect(() => {
    const urlSearch = searchParams.get("search") || "";

    if (urlSearch !== search) {
      setSearch(urlSearch);
      setPage(1);
    }
  }, [searchParams]);

  // --------------------------------------------------
  // Fetch categories
  // --------------------------------------------------

  const fetchCategories = useCallback(async () => {
    setCategoriesLoading(true);
    setCategoriesError(false);

    try {
      const result = await courseService.listAllCategories();
      setCategories(result);
    } catch (err) {
      console.error("Failed to load categories:", err);
      setCategoriesError(true);
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  // --------------------------------------------------
  // Fetch courses
  // --------------------------------------------------

  const fetchCourses = useCallback(async () => {
    const currentRequestId = ++requestIdRef.current;

    setLoading(true);
    setFetchError(null);

    try {
      const filters: CourseFiltersType = {
        status: "published",
        search: debouncedSearch || undefined,
        page,
        limit: PAGE_SIZE,
        category_id: categoryId === "all" ? undefined : categoryId,
        // Age range, price and provider filter server-side, so the
        // result count and pagination cover every matching course —
        // not just the ones on this page.
        access_type: accessType === "all" ? undefined : accessType,
        skills_stage: skillsStage === "all" ? undefined : skillsStage,
        provider_type: providerType === "all" ? undefined : providerType,
      };

      const result = await courseService.listCourses(filters);

      // Ignore outdated responses.
      if (currentRequestId !== requestIdRef.current) return;

      setCourses(result.courses);
      setTotal(result.total);
    } catch (err) {
      if (currentRequestId !== requestIdRef.current) return;

      console.error("Failed to load courses:", err);

      setFetchError(
        err instanceof Error
          ? err.message
          : "We couldn't load courses. Please try again.",
      );

      setCourses([]);
      setTotal(0);
    } finally {
      if (currentRequestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [debouncedSearch, page, categoryId, accessType, skillsStage, providerType]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  // --------------------------------------------------
  // Client-side filtering and sorting
  // --------------------------------------------------
  // Only the level filter is still client-side: the catalogue API has
  // no level query parameter. Age range, price and provider filter
  // server-side (see fetchCourses), so they are correct across pages.

  const filteredAndSortedCourses = useMemo(() => {
    const result = courses.filter((course) => {
      if (level !== "all" && course.level !== level) {
        return false;
      }

      return true;
    });

    result.sort((a, b) => {
      switch (sortBy) {
        case "newest":
          return (
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );

        case "oldest":
          return (
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
          );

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

    return result;
  }, [courses, level, sortBy]);

  // --------------------------------------------------
  // Filter state
  // --------------------------------------------------

  const activeFilterCount = [
    level !== "all",
    accessType !== "all",
    skillsStage !== "all",
    providerType !== "all",
    categoryId !== "all",
    search.trim().length > 0,
  ].filter(Boolean).length;

  const hasActiveFilters = activeFilterCount > 0;

  // Only the level filter is still per-page (see above); the server-side
  // filters are reflected in `total`.
  const hasLocalFilters = level !== "all";

  const clearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setLevel("all");
    setAccessType("all");
    setSkillsStage("all");
    setProviderType("all");
    setCategoryId("all");
    setSortBy("newest");
    setPage(1);
    setShowFilters(false);
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleCategoryChange = (value: string) => {
    setCategoryId(value);
    setPage(1);
  };

  const handleLevelChange = (value: string) => {
    setLevel(value as CourseLevel | "all");
    setPage(1);
  };

  const handleAccessTypeChange = (value: string) => {
    setAccessType(value as CourseAccessType | "all");
    setPage(1);
  };

  const handleSkillsStageChange = (value: string) => {
    setSkillsStage(value as SkillsStageId | "all");
    setPage(1);
  };

  const handleProviderTypeChange = (value: string) => {
    setProviderType(value as "institution" | "independent" | "all");
    setPage(1);
  };

  // --------------------------------------------------
  // Initial loading
  // --------------------------------------------------

  if (loading && courses.length === 0 && !fetchError) {
    return <CoursesPageSkeleton />;
  }

  // --------------------------------------------------
  // Page
  // --------------------------------------------------

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950">
      {/* Header */}
      <header className="border-b border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary-hover">
                <Sparkles size={14} />
                Discover your next skill
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                Explore Courses
              </h1>

              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500 dark:text-slate-400 sm:text-base">
                Browse courses created by educators and institutions. Find
                something you love, enroll, and start learning.
              </p>
            </div>

            {/* View switch */}
            <div className="flex w-fit items-center rounded-xl border border-[#E2E8F0] bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition",
                  viewMode === "grid"
                    ? "bg-white text-primary-hover shadow-sm dark:bg-slate-700 dark:text-orange-400"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white",
                )}
                aria-label="Grid view"
                aria-pressed={viewMode === "grid"}
              >
                <Grid size={17} />
                <span className="hidden sm:inline">Grid</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition",
                  viewMode === "list"
                    ? "bg-white text-primary-hover shadow-sm dark:bg-slate-700 dark:text-orange-400"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white",
                )}
                aria-label="List view"
                aria-pressed={viewMode === "list"}
              >
                <List size={17} />
                <span className="hidden sm:inline">List</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Search and filters */}
      <section className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
        <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-4">
          {/* Search */}
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="search"
                placeholder="Search courses, topics, or skills..."
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-11 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#FF7A00] focus:bg-white focus:ring-2 focus:ring-[#FF7A00]/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-white"
                  aria-label="Clear search"
                >
                  <X size={17} />
                </button>
              )}
            </div>

            {/* Mobile filter button */}
            <button
              type="button"
              onClick={() => setShowFilters((prev) => !prev)}
              className={cn(
                "flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition sm:hidden",
                showFilters || hasActiveFilters
                  ? "border-orange-200 bg-orange-50 text-primary-hover dark:border-orange-900/50 dark:bg-orange-950/20"
                  : "border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
              )}
              aria-expanded={showFilters}
            >
              <SlidersHorizontal size={17} />
              Filters
              {activeFilterCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-on-primary">
                  {activeFilterCount}
                </span>
              )}
              <ChevronDown
                size={15}
                className={cn(
                  "transition-transform",
                  showFilters && "rotate-180",
                )}
              />
            </button>
          </div>

          {/* Filters */}
          <div
            className={cn(
              "mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4",
              !showFilters && "hidden sm:grid",
            )}
          >
            {/* Category */}
            <FilterSelect
              icon={<BookOpen size={16} />}
              value={categoryId}
              onChange={handleCategoryChange}
              placeholder="All Categories"
              options={categories.map((category) => ({
                value: category.id,
                label: category.name,
              }))}
            />

            {/* Level */}
            <FilterSelect
              icon={<GraduationCap size={16} />}
              value={level}
              onChange={handleLevelChange}
              placeholder="All Levels"
              options={LEVEL_OPTIONS}
            />

            {/* Age range (Skills stage) */}
            <FilterSelect
              icon={<Users size={16} />}
              value={skillsStage}
              onChange={handleSkillsStageChange}
              placeholder="All Age Ranges"
              options={AGE_RANGE_OPTIONS}
            />

            {/* Access */}
            <FilterSelect
              icon={<ShieldCheck size={16} />}
              value={accessType}
              onChange={handleAccessTypeChange}
              placeholder="All Access Types"
              options={ACCESS_TYPE_OPTIONS}
            />

            {/* Provider */}
            <FilterSelect
              icon={<Building2 size={16} />}
              value={providerType}
              onChange={handleProviderTypeChange}
              placeholder="All Providers"
              options={PROVIDER_OPTIONS}
            />

            {/* Sort */}
            <FilterSelect
              icon={<ArrowUpDown size={16} />}
              value={sortBy}
              onChange={(value) => setSortBy(value as SortOption)}
              options={SORT_OPTIONS.map((option) => ({
                value: option.value,
                label: option.label,
              }))}
            />

            {/* Clear */}
            <button
              type="button"
              onClick={clearFilters}
              disabled={!hasActiveFilters && sortBy === "newest"}
              className={cn(
                "flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition",
                hasActiveFilters || sortBy !== "newest"
                  ? "border-slate-200 bg-white text-slate-600 hover:border-orange-200 hover:bg-orange-50 hover:text-primary-hover dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-orange-950/20"
                  : "cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-600",
              )}
            >
              <X size={16} />
              Clear Filters
            </button>
          </div>

          {/* Category loading/error */}
          {categoriesLoading && (
            <p className="mt-3 flex items-center gap-2 text-xs text-slate-400">
              <Loader2 size={13} className="animate-spin" />
              Loading categories...
            </p>
          )}

          {categoriesError && (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-amber-600 dark:text-amber-400">
              <AlertCircle size={14} />
              Categories could not be loaded.
              <button
                type="button"
                onClick={fetchCategories}
                className="font-semibold underline underline-offset-2"
              >
                Retry
              </button>
            </div>
          )}
        </div>

        {/* Active filters */}
        {hasActiveFilters && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Active:</span>

            {search.trim() && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                Search: {search.trim()}
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  aria-label="Remove search filter"
                >
                  <X size={13} />
                </button>
              </span>
            )}

            {categoryId !== "all" && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {categories.find((category) => category.id === categoryId)
                  ?.name ?? "Category"}
                <button
                  type="button"
                  onClick={() => handleCategoryChange("all")}
                  aria-label="Remove category filter"
                >
                  <X size={13} />
                </button>
              </span>
            )}

            {level !== "all" && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {LEVEL_OPTIONS.find((option) => option.value === level)?.label}
                <button
                  type="button"
                  onClick={() => handleLevelChange("all")}
                  aria-label="Remove level filter"
                >
                  <X size={13} />
                </button>
              </span>
            )}

            {accessType !== "all" && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {accessType === "free" ? "Free" : "Premium"}
                <button
                  type="button"
                  onClick={() => handleAccessTypeChange("all")}
                  aria-label="Remove access type filter"
                >
                  <X size={13} />
                </button>
              </span>
            )}

            {skillsStage !== "all" && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {AGE_RANGE_OPTIONS.find((option) => option.value === skillsStage)
                  ?.label}
                <button
                  type="button"
                  onClick={() => handleSkillsStageChange("all")}
                  aria-label="Remove age range filter"
                >
                  <X size={13} />
                </button>
              </span>
            )}

            {providerType !== "all" && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {PROVIDER_OPTIONS.find(
                  (option) => option.value === providerType,
                )?.label}
                <button
                  type="button"
                  onClick={() => handleProviderTypeChange("all")}
                  aria-label="Remove provider filter"
                >
                  <X size={13} />
                </button>
              </span>
            )}
          </div>
        )}
      </section>

      {/* Results heading */}
      <section className="mx-auto max-w-7xl px-4 pb-2 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {search.trim() ? "Search Results" : "Available Courses"}
            </h2>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {loading ? (
                "Updating courses..."
              ) : hasLocalFilters ? (
                <>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {filteredAndSortedCourses.length}
                  </span>{" "}
                  matching courses on this page
                  <span className="mx-1.5">·</span>
                  {formatNumber(total)} published courses total
                </>
              ) : (
                <>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {formatNumber(total)}
                  </span>{" "}
                  matching courses
                </>
              )}
            </p>
          </div>

          {loading && (
            <div className="flex items-center gap-2 text-xs font-medium text-primary-hover">
              <Loader2 size={15} className="animate-spin" />
              Updating
            </div>
          )}
        </div>

        {/* Note about the local level filter */}
        {hasLocalFilters && total > PAGE_SIZE && (
          <div className="mt-3 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2.5 text-xs leading-5 text-blue-700 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-300">
            The level filter currently applies to the courses on this page
            only. To find more matches, navigate through the pages.
          </div>
        )}
      </section>

      {/* Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {fetchError ? (
          <div className="rounded-[12px] border border-red-200 bg-white p-8 text-center dark:border-red-900/50 dark:bg-slate-900">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[12px] bg-red-50 text-red-500 dark:bg-red-950/30">
              <AlertCircle size={22} />
            </div>

            <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
              Couldn&rsquo;t load courses
            </h3>

            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              {fetchError}
            </p>

            <button
              type="button"
              onClick={fetchCourses}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary transition hover:bg-primary-hover"
            >
              <RefreshCw size={16} />
              Try Again
            </button>
          </div>
        ) : loading ? (
          <div
            className={cn(
              "grid grid-cols-1 gap-5 opacity-60 sm:grid-cols-2 lg:grid-cols-3",
              viewMode === "list" && "grid-cols-1",
            )}
          >
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="animate-pulse overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="h-44 bg-slate-200 dark:bg-slate-800" />
                <div className="space-y-3 p-5">
                  <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-4 w-full rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-4 w-1/2 rounded bg-slate-200 dark:bg-slate-800" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredAndSortedCourses.length === 0 ? (
          <CourseEmptyState
            variant={
              search.trim() ? "search" : hasActiveFilters ? "filter" : "default"
            }
            onClearFilters={clearFilters}
          />
        ) : (
          <>
            {viewMode === "grid" ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredAndSortedCourses.map((course) => (
                  <CourseCard
                    key={course.id}
                    course={course}
                    educatorName={course.educator_name}
                    institutionName={course.institution_name}
                    thumbnailUrl={course.thumbnail_url}
                    variant="default"
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {filteredAndSortedCourses.map((course) => (
                  <CourseCard
                    key={course.id}
                    course={course}
                    educatorName={course.educator_name}
                    institutionName={course.institution_name}
                    thumbnailUrl={course.thumbnail_url}
                    variant="compact"
                  />
                ))}
              </div>
            )}

            {/* Pagination */}
            <div className="mt-10">
              <CoursePaginator
                page={page}
                total={total}
                limit={PAGE_SIZE}
                onPageChange={(nextPage) => {
                  setPage(nextPage);
                  window.scrollTo({
                    top: 0,
                    behavior: "smooth",
                  });
                }}
              />
            </div>
          </>
        )}
      </main>
    </div>
  );
}

// --------------------------------------------------
// Suspense wrapper
// --------------------------------------------------

export default function CoursesPage() {
  const { isAuthenticated, isLoading } = useAuth();
  const content = (
    <Suspense fallback={<CoursesPageSkeleton />}>
      <CoursesPageContent />
    </Suspense>
  );

  // Issue 4: /courses is a PUBLIC page — visitors browse it without
  // logging in, so it cannot live inside the (dashboard) route group.
  // But a signed-in learner who reaches it from the student sidebar
  // ("Explore Courses") lost the sidebar. The compromise: render the
  // same AppShell around the catalogue only for signed-in users, so the
  // sidebar stays intact and "Explore Courses" stays highlighted, while
  // visitors and the auth-loading state keep the plain public page.
  // The dashboard layout is not auth-gated, so this never redirects or
  // blocks public browsing; the role-aware shell shows each role's own
  // nav (learner, parent, educator, institution).
  if (isLoading || !isAuthenticated) return content;
  return (
    <DashboardNavProvider>
      <AppShell>{content}</AppShell>
    </DashboardNavProvider>
  );
}
