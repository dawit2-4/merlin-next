"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  BookOpen,
  Play,
  Star,
  User,
  Clock,
  ChevronRight,
  FileText,
  ChevronDown,
  Settings,
  Edit3,
  File,
  Video,
  Music,
  Image as ImageIcon,
  Archive,
  Building2,
  MessageSquare,
  CheckCircle2,
  Share2,
  Eye,
  ArrowRight,
  GraduationCap,
  Users,
  Lock,
  Sparkles,
  Globe,
  ClipboardList,
  Loader2,
  ExternalLink,
} from "lucide-react";

import { cn } from "@/utils/cn";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import { useCourseCover } from "@/features/course/useCourseCover";

import {
  ReviewList,
  ReviewForm,
  EmptyState,
  StatusBadge,
  LevelBadge,
} from "@/features/course/components";

import type {
  Course,
  CourseModuleWithLessons,
  CourseReview,
  CourseMaterial,
  Enrollment,
} from "@/types/course";

import { ROUTES } from "@/constants/routes";
import { formatDuration, getInitials, formatPrice } from "@/utils/formatters";

interface CourseDetailClientProps {
  initialCourse: Course;
  initialModules: CourseModuleWithLessons[];
  initialReviews: (CourseReview & { user_name?: string })[];
  initialMaterials: CourseMaterial[];
  initialEnrollment: Enrollment | null;
  /**
   * Authorized preview of an unpublished course (owner, institution
   * reviewer, platform admin), rendered by /courses/[id]/preview. The
   * course data was already fetched with the viewer's token — the backend
   * admits exactly those roles and 404s everyone else — so this flag only
   * changes presentation: a preview banner, no enrollment/review actions,
   * and lesson content visible to the reviewer. Public access rules are
   * unchanged: published courses never render in preview mode (the preview
   * route redirects them to the public page).
   */
  isPreview?: boolean;
}

type CourseSection =
  | "overview"
  | "curriculum"
  | "materials"
  | "reviews"
  | "instructor";

const SECTION_CONFIG = [
  { id: "overview" as const, label: "Overview", icon: BookOpen },
  { id: "curriculum" as const, label: "Curriculum", icon: ClipboardList },
  { id: "materials" as const, label: "Materials", icon: FileText },
  { id: "reviews" as const, label: "Reviews", icon: MessageSquare },
  { id: "instructor" as const, label: "Instructor", icon: User },
];

export default function CourseDetailClient({
  initialCourse,
  initialModules,
  initialReviews,
  initialMaterials,
  initialEnrollment,
  isPreview = false,
}: CourseDetailClientProps) {
  const { isAuthenticated, activeRole, user } = useAuth();

  const course = initialCourse;

  // Hero cover: the uploaded cover wins, then AI cover art, then the
  // plain decorative gradient. In preview mode the course is
  // unpublished, so the hook fetches the cover with auth.
  const { coverSrc: heroCoverSrc, onCoverError: onHeroCoverError } =
    useCourseCover(course);

  // Preview mode only applies to unpublished courses; the preview route
  // redirects published courses to the public page, so this is defensive.
  const isPreviewMode = isPreview && course.status !== "published";

  // Modules/materials are read-only here; nothing ever updates them,
  // so they are plain values, not state (fixes unused-setter lint errors).
  const modules: CourseModuleWithLessons[] = useMemo(
    () => initialModules ?? [],
    [initialModules],
  );

  const [reviews, setReviews] = useState<
    (CourseReview & { user_name?: string })[]
  >(initialReviews ?? []);

  const materials: CourseMaterial[] = useMemo(
    () => initialMaterials ?? [],
    [initialMaterials],
  );

  const [enrollment, setEnrollment] = useState<Enrollment | null>(
    initialEnrollment,
  );

  // A completed enrollment is not the "active" enrollment used for lesson
  // access and the enroll CTA, but it still qualifies the learner to
  // leave a review (review gating is enrollment-only, with no completion
  // requirement).
  const [hasCompletedEnrollment, setHasCompletedEnrollment] = useState(false);

  const [enrollmentLoading, setEnrollmentLoading] = useState(false);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const [activeSection, setActiveSection] = useState<CourseSection>("overview");

  const [expandedModules, setExpandedModules] = useState<Set<string>>(
    () => new Set(initialModules?.[0] ? [initialModules[0].id] : []),
  );

  const [shareMessage, setShareMessage] = useState("");
  const [reviewError, setReviewError] = useState("");

  // ---------------------------------------------------------------------------
  // Enrollment
  // ---------------------------------------------------------------------------

  const fetchEnrollment = useCallback(async () => {
    // No enrollment exists (or can be created) for an unpublished course,
    // so preview mode skips the enrollment lookup entirely.
    if (isPreviewMode) {
      setEnrollment(null);
      setHasCompletedEnrollment(false);
      return;
    }
    if (!isAuthenticated || activeRole !== "student" || !user) {
      setEnrollment(null);
      setHasCompletedEnrollment(false);
      return;
    }

    setEnrollmentLoading(true);

    try {
      const enrollments = await courseService.listEnrollments();

      const found = enrollments.find(
        (item) => item.course_id === course.id && item.status === "active",
      );

      const foundCompleted = enrollments.find(
        (item) => item.course_id === course.id && item.status === "completed",
      );

      setEnrollment(found ?? null);
      setHasCompletedEnrollment(Boolean(foundCompleted));
    } catch (error) {
      console.error("Failed to load enrollment:", error);
    } finally {
      setEnrollmentLoading(false);
    }
  }, [course.id, isAuthenticated, activeRole, user, isPreviewMode]);

  useEffect(() => {
    fetchEnrollment();
  }, [fetchEnrollment]);

  // ---------------------------------------------------------------------------
  // Reviews
  // ---------------------------------------------------------------------------

  const fetchReviews = useCallback(async () => {
    try {
      const result = await courseService.listCourseReviews(course.id);

      setReviews(
        (result ?? []) as (CourseReview & {
          user_name?: string;
        })[],
      );
    } catch (error) {
      console.error("Failed to load reviews:", error);
    }
  }, [course.id]);

  const handleReviewSubmit = async (
    data: Parameters<typeof courseService.createReview>[1],
  ) => {
    setReviewSubmitting(true);
    setReviewError("");

    try {
      await courseService.createReview(course.id, data);
      await fetchReviews();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to submit your review. Please try again.";

      setReviewError(message);
      throw error;
    } finally {
      setReviewSubmitting(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Course statistics
  // ---------------------------------------------------------------------------

  const totalLessons = useMemo(
    () =>
      modules.reduce(
        (total, module) => total + (module.lessons?.length ?? 0),
        0,
      ),
    [modules],
  );

  const totalDuration = useMemo(
    () =>
      modules.reduce(
        (total, module) =>
          total +
          (module.lessons?.reduce(
            (lessonTotal, lesson) => lessonTotal + (lesson.duration_min || 0),
            0,
          ) ?? 0),
        0,
      ),
    [modules],
  );

  // Real average rating, computed only from real reviews.
  const averageRating = useMemo(
    () =>
      reviews.length > 0
        ? reviews.reduce((sum, r) => sum + (r.rating || 0), 0) /
          reviews.length
        : null,
    [reviews],
  );

  const isEducatorOwner =
    isAuthenticated &&
    activeRole === "educator" &&
    course.educator_id === user?.id;

  const isEnrolled = enrollment?.status === "active";

  // Review eligibility: any enrollment in this course (active or
  // completed). Completion is not required to leave a review.
  const canReview = isEnrolled || hasCompletedEnrollment;

  const isPublished = course.status === "published";

  const isStudent = isAuthenticated && activeRole === "student";

  // Who is looking at this preview? The backend already admitted the
  // viewer (owner, institution rep of the course's institution, or
  // platform admin); the label only explains that to the viewer. Anyone
  // else never reaches this component — GetCourse 404s for them.
  const previewViewerLabel = isEducatorOwner
    ? "You're previewing your own course"
    : activeRole === "institution"
      ? "You're previewing this course as an institution reviewer"
      : "You're previewing this course as a platform admin";

  // Premium follows the backend enroll guard exactly: access_type premium
  // OR a price above zero blocks enrollment with HTTP 402 until a real
  // payment provider is integrated. No enrollment is created.
  const isPremium =
    course.access_type === "premium" ||
    (course.price != null && Number(course.price) > 0);

  const canEnroll = isPublished && isStudent && !isEnrolled && !isPremium;

  const visibleSections = useMemo(() => {
    // Unpublished courses have no learner reviews and no review form, so
    // the reviews section is hidden in preview mode.
    return SECTION_CONFIG.filter((section) => {
      if (section.id === "reviews" && isPreviewMode) return false;
      if (section.id === "curriculum") return modules.length > 0;
      if (section.id === "materials") return materials.length > 0;
      return true;
    });
  }, [modules.length, materials.length, isPreviewMode]);

  // ---------------------------------------------------------------------------
  // Navigation
  // ---------------------------------------------------------------------------

  const handleSectionChange = (section: CourseSection) => {
    setActiveSection(section);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const toggleModule = (moduleId: string) => {
    setExpandedModules((previous) => {
      const next = new Set(previous);

      if (next.has(moduleId)) {
        next.delete(moduleId);
      } else {
        next.add(moduleId);
      }

      return next;
    });
  };

  const expandAllModules = () => {
    setExpandedModules(new Set(modules.map((module) => module.id)));
  };

  const collapseAllModules = () => {
    setExpandedModules(new Set());
  };

  // ---------------------------------------------------------------------------
  // Share
  // ---------------------------------------------------------------------------

  const handleShare = async () => {
    const shareData = {
      title: course.title,
      text: course.short_description || course.description,
      url: window.location.href,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareData.url);
        setShareMessage("Link copied!");

        window.setTimeout(() => {
          setShareMessage("");
        }, 2500);
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return;
      }

      // Clipboard fallback
      try {
        await navigator.clipboard.writeText(shareData.url);
        setShareMessage("Link copied!");

        window.setTimeout(() => {
          setShareMessage("");
        }, 2500);
      } catch {
        console.error("Share failed:", error);
        setShareMessage("Unable to share link");

        window.setTimeout(() => {
          setShareMessage("");
        }, 2500);
      }
    }
  };

  // ---------------------------------------------------------------------------
  // File helpers
  // ---------------------------------------------------------------------------

  const getFileIcon = (fileType: string) => {
    const type = (fileType || "").toLowerCase();

    if (type.includes("pdf")) return FileText;
    if (type.includes("video")) return Video;
    if (type.includes("audio")) return Music;
    if (type.includes("image")) return ImageIcon;
    if (type.includes("zip") || type.includes("compressed")) return Archive;

    return File;
  };

  const getFileColor = (fileType: string) => {
    const type = (fileType || "").toLowerCase();

    if (type.includes("pdf"))
      return "bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400";

    if (type.includes("video"))
      return "bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400";

    if (type.includes("audio"))
      return "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400";

    if (type.includes("image"))
      return "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400";

    if (type.includes("zip") || type.includes("compressed"))
      return "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400";

    return "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400";
  };

  const formatFileSize = (bytes: number) => {
    if (!bytes || bytes <= 0) return "Unknown size";

    if (bytes < 1024) return `${bytes} B`;

    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;

    if (bytes < 1024 * 1024 * 1024)
      return `${(bytes / 1024 / 1024).toFixed(1)} MB`;

    return `${(bytes / 1024 / 1024 / 1024).toFixed(1)} GB`;
  };

  // ---------------------------------------------------------------------------
  // Course theme
  // ---------------------------------------------------------------------------

  const gradients = [
    "from-orange-500 via-orange-600 to-amber-500",
    "from-blue-500 via-blue-600 to-cyan-500",
    "from-emerald-500 via-emerald-600 to-teal-500",
    "from-purple-500 via-purple-600 to-violet-500",
    "from-rose-500 via-rose-600 to-pink-500",
    "from-indigo-500 via-indigo-600 to-blue-500",
  ];

  const themeIndex = (course.title?.charCodeAt(0) ?? 0) % gradients.length;

  const accentGradient = gradients[themeIndex];

  // ---------------------------------------------------------------------------
  // Reusable components
  // ---------------------------------------------------------------------------

  const SectionHeading = ({
    icon: Icon,
    title,
    description,
    count,
  }: {
    icon: React.ElementType;
    title: string;
    description?: string;
    count?: number;
  }) => (
    <div className="mb-6 flex items-start justify-between gap-4">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-primary-hover dark:bg-orange-950/40 dark:text-orange-400">
          <Icon className="h-5 w-5" />
        </div>

        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            {title}
          </h2>

          {description && (
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {description}
            </p>
          )}
        </div>
      </div>

      {count !== undefined && (
        <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {count}
        </span>
      )}
    </div>
  );

  const StatCard = ({
    icon: Icon,
    label,
    value,
    color = "orange",
  }: {
    icon: React.ElementType;
    label: string;
    value: string | number;
    color?: string;
  }) => (
    <div className="flex items-center gap-3 rounded-[12px] border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
          color === "orange" &&
            "bg-orange-50 text-orange-600 dark:bg-orange-950/40 dark:text-orange-400",
          color === "blue" &&
            "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400",
          color === "purple" &&
            "bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400",
          color === "green" &&
            "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400",
          color === "amber" &&
            "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400",
        )}
      >
        <Icon className="h-5 w-5" />
      </div>

      <div className="min-w-0">
        <p className="text-lg font-bold text-slate-900 dark:text-white">
          {value}
        </p>

        <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
      </div>
    </div>
  );

  const MaterialCard = ({ material }: { material: CourseMaterial }) => {
    const Icon = getFileIcon(material.file_type);
    // Materials are plain external links — no download tracking exists.
    // Label the link "Download" only when the URL itself points at a
    // file (known file extension); otherwise it is an "Open link".
    const looksLikeFile = /\.(pdf|docx?|xlsx?|pptx?|zip|rar|csv|txt|md|mp4|mp3|png|jpe?g|gif|webp|svg)$/i.test(
      (material.file_url || "").split(/[?#]/)[0],
    );

    return (
      <div className="group flex items-center gap-4 rounded-[12px] border border-slate-200 bg-white p-4 transition-all hover:border-orange-200 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-orange-900/50">
        <div
          className={cn(
            "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl",
            getFileColor(material.file_type),
          )}
        >
          <Icon className="h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-white">
            {material.title}
          </h3>

          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>{material.file_type.toUpperCase()}</span>
            <span>•</span>
            <span>{formatFileSize(material.file_size)}</span>
          </div>
        </div>

        <a
          href={material.file_url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex shrink-0 items-center gap-2 rounded-xl bg-orange-50 px-3 py-2 text-xs font-semibold text-primary-hover transition-colors hover:bg-orange-100 dark:bg-orange-950/30 dark:hover:bg-orange-950/50"
          aria-label={`${looksLikeFile ? "Download" : "Open link"}: ${material.title}`}
        >
          <ExternalLink className="h-4 w-4" />
          <span className="hidden sm:inline">
            {looksLikeFile ? "Download" : "Open link"}
          </span>
        </a>
      </div>
    );
  };

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-20 lg:pb-0">
      {/* ===================================================================== */}
      {/* HERO */}
      {/* ===================================================================== */}

      <header
        className={cn(
          "relative overflow-hidden bg-[#0F172A] text-white",
          // In preview mode this renders inside the dashboard AppShell's
          // content column — rounded corners make it read as a designed
          // panel instead of a cut-off full-bleed section.
          isPreviewMode && "rounded-[16px]",
        )}
      >
        {/* Decorative background: cover image (uploaded, else AI art)
            under the dark slate gradients, so hero text keeps its
            contrast. No cover at all keeps the plain gradient. */}
        <div className="absolute inset-0">
          {heroCoverSrc && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={heroCoverSrc}
              alt=""
              aria-hidden="true"
              onError={onHeroCoverError}
              className="absolute inset-0 h-full w-full object-cover opacity-40"
            />
          )}

          <div
            className={cn(
              "absolute inset-0 bg-gradient-to-br opacity-50",
              accentGradient,
            )}
          />

          <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A] via-[#0F172A]/70 to-[#0F172A]/20" />

          <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-orange-500/10 blur-3xl" />

          <div className="absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-purple-500/10 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-[1200px] px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
          {/* Breadcrumb */}
          <div className="mb-6 flex items-center gap-2 text-xs text-slate-400">
            <Link
              href={ROUTES.COURSES}
              className="transition-colors hover:text-white"
            >
              Courses
            </Link>

            <ChevronRight className="h-3.5 w-3.5" />

            <span className="max-w-[200px] truncate text-slate-300">
              {course.title}
            </span>
          </div>

          {/* Badges */}
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <StatusBadge status={course.status} size="md" variant="outline" />

            <LevelBadge level={course.level} size="md" variant="pill" />

            {/* Price display uses the same premium derivation as the
                enroll guard (access_type premium OR price > 0): older
                rows stored a priced course as access_type 'free', and
                gating on access_type alone hid the price and currency
                behind a "Free" label (Issue 1). */}
            {!isPremium ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/20">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Free Course
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300 ring-1 ring-amber-400/20">
                <Lock className="h-3.5 w-3.5" />
                Premium Course
              </span>
            )}
          </div>

          {/* Title and description */}
          <div className="max-w-4xl">
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
              {course.title}
            </h1>

            {course.short_description && (
              <p className="mt-5 max-w-3xl text-base leading-7 text-slate-300 sm:text-lg">
                {course.short_description}
              </p>
            )}
          </div>

          {/* Course stats */}
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-white/10 pt-6 text-sm text-slate-300">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-orange-400" />
              <span>
                {totalLessons} lesson{totalLessons !== 1 ? "s" : ""}
              </span>
            </div>

            {modules.length > 0 && (
              <div className="flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-orange-400" />
                <span>
                  {modules.length} module
                  {modules.length !== 1 ? "s" : ""}
                </span>
              </div>
            )}

            {totalDuration > 0 && (
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-orange-400" />
                <span>{formatDuration(totalDuration)}</span>
              </div>
            )}

            {course.students_count !== undefined &&
              course.students_count > 0 && (
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-orange-400" />
                  <span>{course.students_count.toLocaleString()} students</span>
                </div>
              )}

            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-orange-400" />
              <span>
                {reviews.length} review
                {reviews.length !== 1 ? "s" : ""}
              </span>
            </div>

            {averageRating !== null ? (
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                <span>
                  {averageRating.toFixed(1)} average rating
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 text-slate-500" />
                <span>No reviews yet</span>
              </div>
            )}
          </div>

          {/* Hero actions — the enrollment action is primary here so it
              is visible immediately on every viewport, not only in the
              sidebar below the fold on mobile. */}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            {!isPreviewMode && isStudent && canEnroll && (
              <Link
                href={ROUTES.COURSE_ENROLL(course.id)}
                className="flex h-12 items-center gap-2 rounded-xl bg-[#FF7A00] px-6 text-sm font-bold text-[#1E293B] shadow-lg shadow-orange-500/25 transition-all hover:bg-[#FF8C1A] active:scale-[0.98]"
              >
                <Play className="h-4 w-4" />
                {!isPremium ? "Enroll for Free" : "Enroll Now"}
              </Link>
            )}

            {!isPreviewMode && isStudent && isEnrolled && (
              <Link
                href={ROUTES.STUDENT_ENROLLMENTS}
                className="flex h-12 items-center gap-2 rounded-xl bg-emerald-600 px-6 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition-colors hover:bg-emerald-700"
              >
                <Play className="h-4 w-4" />
                Continue Learning
              </Link>
            )}

            {!isPreviewMode && !isAuthenticated && (
              <Link
                href={ROUTES.LOGIN}
                className="flex h-12 items-center gap-2 rounded-xl bg-[#FF7A00] px-6 text-sm font-bold text-[#1E293B] shadow-lg shadow-orange-500/25 transition-all hover:bg-[#FF8C1A] active:scale-[0.98]"
              >
                Sign In to Enroll
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}

            {!isPreviewMode && (
              <button
                type="button"
                onClick={handleShare}
                className="relative flex h-11 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 text-sm font-semibold text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
              >
                <Share2 className="h-4 w-4" />
                Share
                {shareMessage && (
                  <span className="absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-800 px-3 py-1.5 text-xs text-white shadow-lg">
                    {shareMessage}
                  </span>
                )}
              </button>
            )}

            {isEducatorOwner && (
              <>
                <Link
                  href={ROUTES.EDUCATOR_COURSE_MANAGE(course.id)}
                  className="flex h-11 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 text-sm font-semibold text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <Settings className="h-4 w-4" />
                  Manage
                </Link>

                <Link
                  href={ROUTES.EDUCATOR_COURSE_EDIT(course.id)}
                  className="flex h-11 items-center gap-2 rounded-xl bg-[#FF7A00] px-4 text-sm font-bold text-[#1E293B] transition-colors hover:bg-[#FF8C1A]"
                >
                  <Edit3 className="h-4 w-4" />
                  Edit Course
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* SECTION NAVIGATION */}
      {/* ===================================================================== */}

      <nav
        className={cn(
          "sticky z-30 border-b border-slate-200 bg-white/90 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/90",
          // In preview mode this renders inside the dashboard AppShell,
          // whose top bar is 64px tall and sticky — the section nav
          // sticks below it instead of sliding over it.
          isPreviewMode ? "top-16" : "top-0",
        )}
        aria-label="Course sections"
      >
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-1 overflow-x-auto py-2 scrollbar-hide">
            {visibleSections.map((section) => {
              const Icon = section.icon;
              const active = activeSection === section.id;

              const count =
                section.id === "curriculum"
                  ? modules.length
                  : section.id === "materials"
                    ? materials.length
                    : section.id === "reviews"
                      ? reviews.length
                      : undefined;

              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => handleSectionChange(section.id)}
                  className={cn(
                    "flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all",
                    active
                      ? "bg-[#FF7A00] text-[#1E293B]"
                      : "text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white",
                  )}
                >
                  <Icon className="h-4 w-4" />

                  {section.label}

                  {count !== undefined && (
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-bold",
                        active
                          ? "bg-orange-100 text-orange-700 dark:bg-orange-900/50 dark:text-orange-300"
                          : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
                      )}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* ===================================================================== */}
      {/* MAIN */}
      {/* ===================================================================== */}

      <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {/* Unpublished preview banner — only rendered in preview mode, which
            the backend already restricted to the owner, the course's
            institution reviewers and platform admins. */}
        {isPreviewMode && (
          <div
            role="status"
            className="mb-8 flex flex-col gap-4 rounded-[12px] border border-[#D97706]/40 bg-[#FFFBEB] p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FF7A00] text-[#1E293B]">
                <Eye className="h-5 w-5" />
              </div>

              <div>
                <h3 className="flex flex-wrap items-center gap-2 font-bold text-[#1E293B]">
                  Unpublished preview
                  <StatusBadge status={course.status} size="sm" />
                </h3>

                <p className="mt-1 text-sm text-[#475569]">
                  {previewViewerLabel}. Only the course owner, its
                  institution&apos;s reviewers and platform admins can see
                  this course — students can&apos;t enroll until it&apos;s
                  published.
                </p>
              </div>
            </div>

            <div className="flex shrink-0 gap-2">
              {isEducatorOwner ? (
                <Link
                  href={ROUTES.EDUCATOR_COURSE_MANAGE(course.id)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF7A00] px-4 py-2.5 text-sm font-bold text-[#1E293B] transition-colors hover:bg-[#FF8C1A]"
                >
                  <Settings className="h-4 w-4" />
                  Back to Manage
                </Link>
              ) : activeRole === "institution" ? (
                <Link
                  href={ROUTES.INSTITUTION_COURSE_REVIEW_DETAIL(course.id)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF7A00] px-4 py-2.5 text-sm font-bold text-[#1E293B] transition-colors hover:bg-[#FF8C1A]"
                >
                  <ArrowRight className="h-4 w-4" />
                  Back to Review
                </Link>
              ) : (
                <Link
                  href={ROUTES.ADMIN}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF7A00] px-4 py-2.5 text-sm font-bold text-[#1E293B] transition-colors hover:bg-[#FF8C1A]"
                >
                  <ArrowRight className="h-4 w-4" />
                  Back to Admin
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Enrollment notice */}
        {!isAuthenticated && (
          <div className="mb-8 flex flex-col gap-4 rounded-[12px] border border-orange-200 bg-orange-50 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-orange-900/40 dark:bg-orange-950/20">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-primary-hover dark:bg-orange-900/40">
                <GraduationCap className="h-5 w-5" />
              </div>

              <div>
                <h3 className="font-bold text-slate-900 dark:text-white">
                  Start learning today
                </h3>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Sign in to enroll and access your learning journey.
                </p>
              </div>
            </div>

            <Link
              href={ROUTES.LOGIN}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-on-primary transition-colors hover:bg-[#C2410C]"
            >
              Sign In
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        {/* Enrollment loading */}
        {isStudent && enrollmentLoading && (
          <div className="mb-8 flex items-center gap-3 rounded-[12px] border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <Loader2 className="h-5 w-5 animate-spin text-primary-hover" />
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Checking your enrollment...
            </p>
          </div>
        )}

        {/* Enrolled banner */}
        {isStudent && isEnrolled && (
          <div className="mb-8 flex flex-col gap-4 rounded-[12px] border border-emerald-200 bg-emerald-50 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-900/40 dark:bg-emerald-950/20">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400">
                <CheckCircle2 className="h-5 w-5" />
              </div>

              <div>
                <h3 className="font-bold text-slate-900 dark:text-white">
                  You&rsquo;re enrolled!
                </h3>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Continue learning from where you left off.
                </p>
              </div>
            </div>

            <Link
              href={ROUTES.STUDENT_ENROLLMENTS}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
            >
              <Play className="h-4 w-4" />
              My Learning
            </Link>
          </div>
        )}

        {/* Educator banner */}
        {isEducatorOwner && (
          <div className="mb-8 flex flex-col gap-4 rounded-[12px] border border-blue-200 bg-blue-50 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-blue-900/40 dark:bg-blue-950/20">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400">
                <Building2 className="h-5 w-5" />
              </div>

              <div>
                <h3 className="font-bold text-slate-900 dark:text-white">
                  You&rsquo;re the course instructor
                </h3>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Manage your course content and settings.
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <Link
                href={ROUTES.EDUCATOR_COURSE_MANAGE(course.id)}
                className="rounded-xl border border-blue-200 px-4 py-2.5 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-100 dark:border-blue-900 dark:text-blue-300 dark:hover:bg-blue-950/50"
              >
                Manage
              </Link>

              <Link
                href={ROUTES.EDUCATOR_COURSE_EDIT(course.id)}
                className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
              >
                Edit Course
              </Link>
            </div>
          </div>
        )}

        {/* Course unavailable */}
        {isStudent && !isPublished && !isEnrolled && (
          <div className="mb-8 rounded-[12px] border border-amber-200 bg-amber-50 p-5 dark:border-amber-900/40 dark:bg-amber-950/20">
            <div className="flex items-center gap-3">
              <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" />

              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  Course currently unavailable
                </h3>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  This course is not currently open for enrollment.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* OVERVIEW */}
        {/* ================================================================= */}

        {activeSection === "overview" && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            {/* Left */}
            <div className="space-y-6 lg:col-span-2">
              {/* Description */}
              <article className="rounded-[12px] border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
                <SectionHeading
                  icon={BookOpen}
                  title="About this course"
                  description="Everything you need to know before you start."
                />

                <div className="prose prose-slate max-w-none dark:prose-invert">
                  <p className="whitespace-pre-wrap text-sm leading-7 text-slate-600 dark:text-slate-300 sm:text-base">
                    {course.description ||
                      course.short_description ||
                      "No course description has been provided yet."}
                  </p>
                </div>
              </article>

              {/* Course at a glance */}
              <article className="rounded-[12px] border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
                <SectionHeading
                  icon={Sparkles}
                  title="Course at a glance"
                  description="Explore the learning content included in this course."
                />

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    {
                      icon: BookOpen,
                      title: `${totalLessons} Lessons`,
                      description: "Structured learning content",
                    },
                    {
                      icon: ClipboardList,
                      title: `${modules.length} Modules`,
                      description: "Organized learning sections",
                    },
                    {
                      icon: Clock,
                      title:
                        totalDuration > 0
                          ? formatDuration(totalDuration)
                          : "Self-paced",
                      description: "Course learning duration",
                    },
                    {
                      icon: FileText,
                      title: `${materials.length} Resources`,
                      description: "Course materials and resources",
                    },
                  ].map((item) => {
                    const Icon = item.icon;

                    return (
                      <div
                        key={item.title}
                        className="flex items-center gap-3 rounded-[12px] bg-slate-50 p-4 dark:bg-slate-800/60"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-primary-hover shadow-sm dark:bg-slate-900">
                          <Icon className="h-5 w-5" />
                        </div>

                        <div>
                          <p className="text-sm font-bold text-slate-900 dark:text-white">
                            {item.title}
                          </p>

                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {item.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </article>

              {/* Materials preview */}
              {materials.length > 0 && (
                <article className="rounded-[12px] border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-6 flex items-center justify-between gap-4">
                    <SectionHeading
                      icon={FileText}
                      title="Learning resources"
                      description="Files and materials included with this course."
                      count={materials.length}
                    />

                    <button
                      type="button"
                      onClick={() => setActiveSection("materials")}
                      className="shrink-0 text-sm font-semibold text-primary-hover hover:underline"
                    >
                      View all
                    </button>
                  </div>

                  <div className="space-y-3">
                    {materials.slice(0, 3).map((material) => (
                      <MaterialCard key={material.id} material={material} />
                    ))}
                  </div>
                </article>
              )}

              {/* Curriculum preview */}
              {modules.length > 0 && (
                <article className="rounded-[12px] border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-6 flex items-center justify-between gap-4">
                    <SectionHeading
                      icon={ClipboardList}
                      title="Course curriculum"
                      description="Get a preview of the course structure."
                      count={modules.length}
                    />

                    <button
                      type="button"
                      onClick={() => setActiveSection("curriculum")}
                      className="shrink-0 text-sm font-semibold text-primary-hover hover:underline"
                    >
                      View all
                    </button>
                  </div>

                  <div className="space-y-3">
                    {modules.slice(0, 3).map((module, index) => (
                      <div
                        key={module.id}
                        className="flex items-center gap-4 rounded-[12px] border border-slate-200 p-4 dark:border-slate-800"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 font-bold text-primary-hover dark:bg-orange-950/40">
                          {index + 1}
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                            {module.title}
                          </h3>

                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {module.lessons?.length ?? 0} lessons
                          </p>
                        </div>

                        <ChevronRight className="h-4 w-4 text-slate-400" />
                      </div>
                    ))}
                  </div>
                </article>
              )}

              {/* Reviews preview — unpublished courses have no learner
                  reviews, so this is hidden in preview mode. */}
              {!isPreviewMode && (
                <article className="rounded-[12px] border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
                  <SectionHeading
                    icon={MessageSquare}
                    title="Learner feedback"
                    description="See what learners think about this course."
                    count={reviews.length}
                  />

                  {reviews.length > 0 ? (
                    <ReviewList reviews={reviews.slice(0, 3)} />
                  ) : (
                    <div className="rounded-[12px] bg-slate-50 py-10 text-center dark:bg-slate-800/50">
                      <Star className="mx-auto mb-3 h-8 w-8 text-slate-300 dark:text-slate-600" />

                      <h3 className="font-semibold text-slate-900 dark:text-white">
                        No reviews yet
                      </h3>

                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        Be the first learner to share your experience.
                      </p>
                    </div>
                  )}

                  {reviews.length > 3 && (
                    <button
                      type="button"
                      onClick={() => setActiveSection("reviews")}
                      className="mt-4 text-sm font-semibold text-primary-hover hover:underline"
                    >
                      See all reviews
                    </button>
                  )}
                </article>
              )}
            </div>

            {/* Right sidebar */}
            <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
              {/* Enrollment card */}
              <article className="overflow-hidden rounded-[12px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className={cn("h-2 bg-gradient-to-r", accentGradient)} />

                <div className="p-6">
                  {/* Price — same isPremium derivation as the enroll
                      guard (Issue 1): a priced course must show its
                      price and currency, never "Free". */}
                  <div className="mb-5">
                    {!isPremium ? (
                      <div>
                        <p className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
                          Free
                        </p>

                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                          Enroll and start learning.
                        </p>
                      </div>
                    ) : (
                      <div>
                        <p className="text-3xl font-extrabold text-slate-900 dark:text-white">
                          {formatPrice(course.price ?? 0, course.currency)}
                        </p>

                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                          Course access
                        </p>
                      </div>
                    )}
                  </div>

                  {/* CTA */}
                  {isPreviewMode ? (
                    <div
                      className="w-full rounded-xl border border-[#D97706]/40 bg-[#FFFBEB] px-4 py-3 text-center"
                      role="status"
                    >
                      <p className="flex items-center justify-center gap-2 text-sm font-bold text-[#92400E]">
                        <Eye className="h-4 w-4" />
                        Preview only
                      </p>
                      <p className="mt-1 text-xs leading-5 text-[#92400E]/80">
                        This course is not published yet. Enrollment opens
                        once it is approved and published.
                      </p>
                      {isEducatorOwner && (
                        <Link
                          href={ROUTES.EDUCATOR_COURSE_MANAGE(course.id)}
                          className="mt-3 inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF7A00] px-4 py-2.5 text-sm font-bold text-[#1E293B] transition-colors hover:bg-[#FF8C1A]"
                        >
                          <Settings className="h-4 w-4" />
                          Manage Course
                        </Link>
                      )}
                    </div>
                  ) : isEnrolled && isStudent ? (
                    <Link
                      href={ROUTES.STUDENT_ENROLLMENTS}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
                    >
                      <Play className="h-4 w-4" />
                      Continue Learning
                    </Link>
                  ) : isStudent && isPremium && isPublished && !isEnrolled ? (
                    <div
                      className="w-full rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-center dark:border-amber-900/40 dark:bg-amber-950/20"
                      role="status"
                    >
                      <p className="flex items-center justify-center gap-2 text-sm font-bold text-amber-700 dark:text-amber-400">
                        <Lock className="h-4 w-4" />
                        Payment not yet available
                      </p>
                      <p className="mt-1 text-xs leading-5 text-amber-700/80 dark:text-amber-400/80">
                        This is a premium course ({formatPrice(course.price ?? 0, course.currency)}).
                        Enrollment will open once a payment provider is
                        integrated. No payment is taken and no enrollment is
                        created yet.
                      </p>
                    </div>
                  ) : isStudent && canEnroll ? (
                    <Link
                      href={ROUTES.COURSE_ENROLL(course.id)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF7A00] py-3.5 text-sm font-bold text-[#1E293B] shadow-md shadow-orange-500/20 transition-all hover:bg-[#FF8C1A] active:scale-[0.98]"
                    >
                      <Play className="h-4 w-4" />
                      {!isPremium
                        ? "Enroll for Free"
                        : "Enroll Now"}
                    </Link>
                  ) : !isAuthenticated ? (
                    <Link
                      href={ROUTES.LOGIN}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF7A00] py-3.5 text-sm font-bold text-[#1E293B] shadow-md shadow-orange-500/20 transition-colors hover:bg-[#FF8C1A]"
                    >
                      Sign In to Enroll
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  ) : isEducatorOwner ? (
                    <Link
                      href={ROUTES.EDUCATOR_COURSE_MANAGE(course.id)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-bold text-white transition-colors hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600"
                    >
                      <Settings className="h-4 w-4" />
                      Manage Course
                    </Link>
                  ) : (
                    <div className="rounded-xl bg-slate-100 px-4 py-3 text-center text-sm font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      Enrollment unavailable
                    </div>
                  )}

                  <div className="mt-5 space-y-3">
                    {[
                      `${totalLessons} lessons`,
                      `${modules.length} modules`,
                      totalDuration > 0
                        ? `${formatDuration(totalDuration)} content`
                        : "Self-paced learning",
                      `${materials.length} learning resources`,
                    ].map((item) => (
                      <div
                        key={item}
                        className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400"
                      >
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              </article>

              {/* Course details */}
              <article className="rounded-[12px] border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                <h3 className="mb-4 font-bold text-slate-900 dark:text-white">
                  Course information
                </h3>

                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <BookOpen className="h-4 w-4 text-slate-400" />

                    <div className="flex-1">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Lessons
                      </p>

                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {totalLessons}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <ClipboardList className="h-4 w-4 text-slate-400" />

                    <div className="flex-1">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Modules
                      </p>

                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {modules.length}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Clock className="h-4 w-4 text-slate-400" />

                    <div className="flex-1">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Duration
                      </p>

                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {totalDuration > 0
                          ? formatDuration(totalDuration)
                          : "Not specified"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <GraduationCap className="h-4 w-4 text-slate-400" />

                    <div className="flex-1">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Level
                      </p>

                      <p className="text-sm font-semibold capitalize text-slate-900 dark:text-white">
                        {course.level}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Globe className="h-4 w-4 text-slate-400" />

                    <div className="flex-1">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Access
                      </p>

                      <p className="text-sm font-semibold capitalize text-slate-900 dark:text-white">
                        {course.access_type}
                      </p>
                    </div>
                  </div>
                </div>
              </article>

              {/* Instructor — real API name only (no avatar/bio returned) */}
              <article className="rounded-[12px] border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                <h3 className="mb-4 font-bold text-slate-900 dark:text-white">
                  Course instructor
                </h3>

                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-gradient-to-br from-orange-100 to-amber-100 text-sm font-bold text-orange-700 dark:from-orange-950/50 dark:to-amber-950/50 dark:text-orange-300">
                    {getInitials(course.educator_name || "Educator")}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900 dark:text-white">
                      {course.educator_name || "Educator"}
                    </p>

                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Instructor
                    </p>
                  </div>
                </div>
              </article>

              {/* Institution — real API name only (no logo/description returned) */}
              {course.institution_name && (
                <article className="rounded-[12px] border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                  <h3 className="mb-4 font-bold text-slate-900 dark:text-white">
                    Institution
                  </h3>

                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      <Building2 className="h-5 w-5" />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900 dark:text-white">
                        {course.institution_name}
                      </p>

                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Offering institution
                      </p>
                    </div>
                  </div>
                </article>
              )}
            </aside>
          </div>
        )}

        {/* ================================================================= */}
        {/* CURRICULUM */}
        {/* ================================================================= */}

        {activeSection === "curriculum" && (
          <section className="rounded-[12px] border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="border-b border-slate-200 p-6 sm:p-8 dark:border-slate-800">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Course curriculum
                  </h2>

                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {modules.length} modules · {totalLessons} lessons
                    {totalDuration > 0 && ` · ${formatDuration(totalDuration)}`}
                  </p>
                </div>

                {modules.length > 1 && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={expandAllModules}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
                    >
                      Expand all
                    </button>

                    <button
                      type="button"
                      onClick={collapseAllModules}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
                    >
                      Collapse all
                    </button>
                  </div>
                )}
              </div>
            </div>

            {modules.length === 0 ? (
              <div className="p-8">
                <EmptyState
                  variant="default"
                  icon={
                    <FileText className="h-12 w-12 text-slate-300 dark:text-slate-700" />
                  }
                  title="No modules available"
                  description="The instructor hasn't added any course modules yet."
                />
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {modules.map((module, moduleIndex) => {
                  const lessons = module.lessons ?? [];

                  const moduleDuration = lessons.reduce(
                    (total, lesson) => total + (lesson.duration_min || 0),
                    0,
                  );

                  const expanded = expandedModules.has(module.id);

                  return (
                    <div key={module.id}>
                      {/* Module header */}
                      <button
                        type="button"
                        onClick={() => toggleModule(module.id)}
                        className="flex w-full items-center gap-4 px-5 py-5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40 sm:px-8"
                        aria-expanded={expanded}
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-sm font-bold text-primary-hover dark:bg-orange-950/40 dark:text-orange-400">
                          {moduleIndex + 1}
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold text-slate-900 dark:text-white">
                            {module.title}
                          </h3>

                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <span>
                              {lessons.length} lesson
                              {lessons.length !== 1 ? "s" : ""}
                            </span>

                            {moduleDuration > 0 && (
                              <>
                                <span>·</span>
                                <span>{formatDuration(moduleDuration)}</span>
                              </>
                            )}
                          </div>
                        </div>

                        <ChevronDown
                          className={cn(
                            "h-5 w-5 shrink-0 text-slate-400 transition-transform",
                            expanded && "rotate-180",
                          )}
                        />
                      </button>

                      {/* Lessons */}
                      {expanded && (
                        <div className="bg-slate-50/70 px-4 pb-4 dark:bg-slate-950/30 sm:px-8">
                          {lessons.length === 0 ? (
                            <div className="rounded-xl bg-white py-6 text-center text-sm text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                              No lessons in this module yet.
                            </div>
                          ) : (
                            <div className="divide-y divide-slate-200 overflow-hidden rounded-[12px] border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
                              {lessons.map((lesson, lessonIndex) => {
                                const isPreview = lesson.is_preview;

                                return (
                                  <div
                                    key={lesson.id}
                                    className="flex flex-col gap-3 p-4 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40 sm:flex-row sm:items-center"
                                  >
                                    <div className="flex min-w-0 flex-1 items-center gap-3">
                                      <div
                                        className={cn(
                                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                                          isPreview
                                            ? "bg-[#FF7A00] text-[#1E293B]"
                                            : isPreviewMode || isEnrolled
                                              ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400"
                                              : "bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500",
                                        )}
                                      >
                                        {isPreview ? (
                                          <Play className="h-4 w-4" />
                                        ) : isPreviewMode || isEnrolled ? (
                                          <BookOpen className="h-4 w-4" />
                                        ) : (
                                          <Lock className="h-4 w-4" />
                                        )}
                                      </div>

                                      <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                          <h4 className="text-sm font-medium text-slate-900 dark:text-white">
                                            {lesson.title}
                                          </h4>

                                          {isPreview && (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-primary-hover dark:bg-orange-950/40 dark:text-orange-400">
                                              <Play className="h-2.5 w-2.5" />
                                              Preview
                                            </span>
                                          )}

                                          {!isPreview && !isEnrolled && !isPreviewMode && (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                              <Lock className="h-2.5 w-2.5" />
                                              Locked
                                            </span>
                                          )}
                                        </div>

                                        <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                                          <span>Lesson {lessonIndex + 1}</span>

                                          {lesson.duration_min > 0 && (
                                            <>
                                              <span>·</span>
                                              <span>
                                                {lesson.duration_min} min
                                              </span>
                                            </>
                                          )}
                                        </div>

                                        {/* Preview mode shows the real lesson
                                            content to the authorized reviewer
                                            (the backend returns full lesson
                                            rows to owner/rep/admin). */}
                                        {isPreviewMode && lesson.content && (
                                          <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm leading-6 text-slate-600 dark:text-slate-300">
                                            {lesson.content}
                                          </p>
                                        )}
                                      </div>
                                    </div>

                                    {/* Lesson actions */}
                                    <div className="flex shrink-0 items-center gap-2 sm:justify-end">
                                      {isEnrolled && enrollment && (
                                        <Link
                                          href={ROUTES.COURSE_LEARN(
                                            course.id,
                                            lesson.id,
                                          )}
                                          className="inline-flex items-center gap-2 rounded-xl bg-orange-50 px-3 py-2 text-xs font-semibold text-primary-hover transition-colors hover:bg-orange-100 dark:bg-orange-950/30 dark:hover:bg-orange-950/50"
                                        >
                                          <Play className="h-3.5 w-3.5" />
                                          Start lesson
                                        </Link>
                                      )}

                                      {!isEnrolled &&
                                        isStudent &&
                                        isPublished &&
                                        !isPremium && (
                                          <Link
                                            href={ROUTES.COURSE_ENROLL(
                                              course.id,
                                            )}
                                            className="inline-flex items-center gap-2 rounded-xl bg-orange-50 px-3 py-2 text-xs font-semibold text-primary-hover transition-colors hover:bg-orange-100 dark:bg-orange-950/30 dark:hover:bg-orange-950/50"
                                          >
                                            Enroll
                                            <ArrowRight className="h-3.5 w-3.5" />
                                          </Link>
                                        )}

                                      {!isAuthenticated && isPreview && (
                                        <Link
                                          href={ROUTES.LOGIN}
                                          className="inline-flex items-center gap-2 rounded-xl bg-orange-50 px-3 py-2 text-xs font-semibold text-primary-hover transition-colors hover:bg-orange-100 dark:bg-orange-950/30 dark:hover:bg-orange-950/50"
                                        >
                                          Sign in
                                          <ArrowRight className="h-3.5 w-3.5" />
                                        </Link>
                                      )}

                                      {!isEnrolled &&
                                        !isPreview &&
                                        !isStudent &&
                                        !isPreviewMode && (
                                          <span className="text-xs text-slate-400">
                                            Enroll to access
                                          </span>
                                        )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* ================================================================= */}
        {/* MATERIALS */}
        {/* ================================================================= */}

        {activeSection === "materials" && (
          <section className="rounded-[12px] border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <SectionHeading
              icon={FileText}
              title="Course materials"
              description="Resources shared by the course instructor."
              count={materials.length}
            />

            {materials.length === 0 ? (
              <EmptyState
                variant="default"
                icon={
                  <FileText className="h-12 w-12 text-slate-300 dark:text-slate-700" />
                }
                title="No materials available"
                description="The instructor hasn't uploaded any resources yet."
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {materials.map((material) => (
                  <MaterialCard key={material.id} material={material} />
                ))}
              </div>
            )}
          </section>
        )}

        {/* ================================================================= */}
        {/* REVIEWS */}
        {/* ================================================================= */}

        {activeSection === "reviews" && (
          <section className="space-y-6">
            <article className="rounded-[12px] border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
              <SectionHeading
                icon={MessageSquare}
                title="Learner reviews"
                description="Feedback and experiences from learners."
                count={reviews.length}
              />

              {reviews.length > 0 ? (
                <ReviewList reviews={reviews} />
              ) : (
                <div className="rounded-[12px] bg-slate-50 py-12 text-center dark:bg-slate-800/50">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-[12px] bg-white text-amber-400 dark:bg-slate-900">
                    <Star className="h-7 w-7" />
                  </div>

                  <h3 className="font-semibold text-slate-900 dark:text-white">
                    No reviews yet
                  </h3>

                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Be the first to leave a review.
                  </p>
                </div>
              )}
            </article>
          </section>
        )}

        {/* ================================================================= */}
        {/* INSTRUCTOR */}
        {/* ================================================================= */}

        {activeSection === "instructor" && (
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <article className="rounded-[12px] border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
              <SectionHeading
                icon={User}
                title="Course instructor"
                description="Information about the educator responsible for this course."
              />

              <div className="flex items-center gap-4 rounded-[12px] bg-slate-50 p-5 dark:bg-slate-800/50">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[12px] bg-gradient-to-br from-orange-100 to-amber-100 text-xl font-bold text-orange-700 dark:from-orange-950/50 dark:to-amber-950/50 dark:text-orange-300">
                  {getInitials(course.educator_name || "Educator")}
                </div>

                <div className="min-w-0">
                  <h3 className="truncate font-bold text-slate-900 dark:text-white">
                    {course.educator_name || "Educator"}
                  </h3>

                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Instructor
                  </p>
                </div>
              </div>

              <p className="mt-4 text-xs leading-5 text-slate-500 dark:text-slate-400">
                The course API returns the instructor name only — no avatar
                or bio is available.
              </p>
            </article>

            <article className="rounded-[12px] border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
              <SectionHeading
                icon={Building2}
                title="Institution"
                description="The institution offering this course."
              />

              <div className="flex items-center gap-4 rounded-[12px] bg-slate-50 p-5 dark:bg-slate-800/50">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[12px] bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  <Building2 className="h-7 w-7" />
                </div>

                <div className="min-w-0">
                  <h3 className="truncate font-bold text-slate-900 dark:text-white">
                    {course.institution_name || "Not specified"}
                  </h3>

                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Offering institution
                  </p>
                </div>
              </div>

              <p className="mt-4 text-xs leading-5 text-slate-500 dark:text-slate-400">
                The course API returns the institution name only — no logo
                or description is available.
              </p>
            </article>

            <article className="rounded-[12px] border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
              <SectionHeading
                icon={GraduationCap}
                title="About this course"
                description="Course information and learning structure."
              />

              <div className="grid grid-cols-2 gap-3">
                <StatCard
                  icon={BookOpen}
                  label="Lessons"
                  value={totalLessons}
                />

                <StatCard
                  icon={ClipboardList}
                  label="Modules"
                  value={modules.length}
                  color="blue"
                />

                <StatCard
                  icon={Clock}
                  label="Duration"
                  value={
                    totalDuration > 0 ? formatDuration(totalDuration) : "N/A"
                  }
                  color="purple"
                />

                <StatCard
                  icon={Users}
                  label="Students"
                  // students_count is active + completed enrollments,
                  // populated by the backend course-detail query. A
                  // genuine 0 shows "—" rather than a bare zero.
                  value={
                    course.students_count && course.students_count > 0
                      ? course.students_count
                      : "—"
                  }
                  color="green"
                />
              </div>
            </article>
          </section>
        )}

        {/* ================================================================= */}
        {/* REVIEW FORM */}
        {/* ================================================================= */}

        {/* REVIEW FORM — gated on enrollment: any learner with an
            enrollment in this course (active or completed) can leave a
            review. No completion requirement (certificate issuance keeps
            its own 100%-completion gate on the learn page). */}
        {isStudent && !isPreviewMode && !enrollmentLoading && (
          <section className="mt-8">
            <div className="rounded-[12px] border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
              <SectionHeading
                icon={Star}
                title="Share your experience"
                description="Help other learners decide whether this course is right for them."
              />

              {canReview ? (
                <>
                  {reviewError && (
                    <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-400">
                      {reviewError}
                    </div>
                  )}

                  <ReviewForm
                    courseId={course.id}
                    onSubmit={handleReviewSubmit}
                    loading={reviewSubmitting}
                  />
                </>
              ) : isPublished ? (
                <p className="text-sm leading-6 text-slate-500 dark:text-slate-400">
                  Reviews are open to enrolled learners. Enroll in this
                  course to share your experience.
                </p>
              ) : (
                <p className="text-sm leading-6 text-slate-500 dark:text-slate-400">
                  Reviews open once this course is published and you are
                  enrolled.
                </p>
              )}
            </div>
          </section>
        )}
      </main>

      {/* Sticky mobile enrollment bar — mirrors the sidebar CTA so
          enrollment stays reachable without scrolling on small screens.
          Only rendered when there is a real action (enroll, continue, or
          sign in); premium courses keep their explanation in the sidebar
          instead of a dead button here. */}
      {!isPreviewMode &&
        isPublished &&
        ((isStudent && (isEnrolled || canEnroll)) || !isAuthenticated) && (
          <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-4px_16px_rgba(15,23,42,0.08)] backdrop-blur lg:hidden dark:border-slate-800 dark:bg-slate-900/95">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p
                  className={cn(
                    "truncate text-base font-extrabold",
                    !isPremium
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-slate-900 dark:text-white",
                  )}
                >
                  {!isPremium
                    ? "Free"
                    : formatPrice(course.price ?? 0, course.currency)}
                </p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {totalLessons} lessons · {modules.length} modules
                </p>
              </div>

              {isStudent && isEnrolled ? (
                <Link
                  href={ROUTES.STUDENT_ENROLLMENTS}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
                >
                  <Play className="h-4 w-4" />
                  Continue Learning
                </Link>
              ) : isStudent && canEnroll ? (
                <Link
                  href={ROUTES.COURSE_ENROLL(course.id)}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#FF7A00] px-5 py-3 text-sm font-bold text-[#1E293B] transition-colors hover:bg-[#FF8C1A]"
                >
                  <Play className="h-4 w-4" />
                  {!isPremium
                    ? "Enroll for Free"
                    : "Enroll Now"}
                </Link>
              ) : (
                <Link
                  href={ROUTES.LOGIN}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#FF7A00] px-5 py-3 text-sm font-bold text-[#1E293B] transition-colors hover:bg-[#FF8C1A]"
                >
                  Sign In to Enroll
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>
        )}
    </div>
  );
}
