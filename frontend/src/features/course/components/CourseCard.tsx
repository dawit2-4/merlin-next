"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  MoreHorizontal,
  ArrowRight,
  BookOpen,
  Users,
  Clock,
  Star,
  FileText,
  Archive,
  Share2,
  Sparkles,
  Undo2,
  Trash2,
  Building2,
} from "lucide-react";

import { cn } from "@/utils/cn";
import type { Course } from "@/types/course";
import {
  isCourseEditable,
  isCourseUnderReview,
} from "@/types/course";
import { useCourseCover } from "../useCourseCover";
import {
  getProviderTypeLabel,
  getSkillsStageAgeRange,
} from "../educatorCourse";
import { ROUTES } from "@/constants/routes";
import { StatusBadge, StatusDot } from "./StatusBadge";
import { LevelBadge } from "./LevelBadge";
import {
  formatDistanceToNow,
  formatPrice,
  getInitials,
  formatDuration,
} from "@/utils/formatters";

interface CourseCardProps {
  course: Course;
  educatorName?: string;
  institutionName?: string;
  variant?: "default" | "compact" | "featured";
  showManageButton?: boolean;
  showActions?: boolean;
  /** Educator lifecycle actions (My Courses). Only shown where the
      backend rules allow them; the caller confirms + calls the API. */
  onArchive?: (course: Course) => void;
  onDelete?: (course: Course) => void;
  onWithdraw?: (course: Course) => void;

  thumbnailUrl?: string;
  categoryName?: string;
  modulesCount?: number;
  lessonsCount?: number;
  totalDuration?: number;
  studentsCount?: number;
  educatorAvatar?: string;
  rating?: number;
  reviewsCount?: number;
}

const baseClasses =
  "group relative flex flex-col bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-[12px] overflow-hidden transition-all duration-300";

const orangeButton =
  "bg-[#FF7A00] hover:bg-[#FF8C1A] text-[#1E293B] shadow-sm";

const neutralButton =
  "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700";

export const CourseCard: React.FC<CourseCardProps> = ({
  course,
  educatorName,
  institutionName,
  variant = "default",
  showManageButton = false,
  showActions = true,
  onArchive,
  onDelete,
  onWithdraw,
  thumbnailUrl,
  categoryName,
  modulesCount = 0,
  lessonsCount = 0,
  totalDuration = 0,
  studentsCount = 0,
  educatorAvatar,
  rating,
  reviewsCount,
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);

  const isPublished = course.status === "published";
  const priceText = formatPrice(course.price, course.currency);
  const description = course.short_description || course.description || "";
  const educatorInitials = getInitials(educatorName || "Educator");
  const updatedAgo = formatDistanceToNow(course.updated_at);

  // Cover image: the educator's uploaded cover (thumbnail_url from the
  // API, or the thumbnailUrl prop override) always wins; otherwise a
  // deterministic AI cover is chosen by keyword, then by Skills stage.
  // Unpublished covers are fetched with auth inside the hook. When an
  // image fails to load the chain advances (uploaded → AI → the honest
  // tint placeholder below) — no broken image is ever rendered.
  const { coverSrc, onCoverError } = useCourseCover({
    ...course,
    thumbnail_url: thumbnailUrl ?? course.thumbnail_url,
  });
  const coverImage = coverSrc ?? undefined;

  // Age range and provider chips — shown only when the course actually
  // carries the value; a missing stage or provider shows no chip.
  const ageRangeLabel = getSkillsStageAgeRange(course.skills_stage);
  const providerLabel = getProviderTypeLabel(course.provider_type);

  // Published courses use the public detail page. Unpublished courses
  // 404 on the public detail route (server-rendered, no auth token), so
  // their cards link to the authorized preview route instead.
  const detailUrl = isPublished
    ? ROUTES.COURSE_DETAIL(course.id)
    : ROUTES.COURSE_PREVIEW(course.id);

  // Close the dropdown when clicking outside.
  useEffect(() => {
    if (!isDropdownOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isDropdownOpen]);

  // Stable visual fallback based on the full course title (hashing the
  // whole title spreads courses across the tints; the first character
  // alone clustered almost everything into a few tints). Shown only
  // when there is no uploaded cover and no AI cover matches, or the
  // cover image failed to load — an honest placeholder, never faked
  // imagery.
  const titleSeed = Array.from(course.title ?? "").reduce(
    (acc, ch) => (acc * 31 + ch.charCodeAt(0)) >>> 0,
    7,
  );

  const fallbackThemes = [
    {
      background: "from-orange-500/20 via-orange-400/10 to-amber-500/20",
      foreground: "text-orange-500",
    },
    {
      background: "from-blue-500/20 via-blue-400/10 to-cyan-500/20",
      foreground: "text-blue-500",
    },
    {
      background: "from-emerald-500/20 via-emerald-400/10 to-teal-500/20",
      foreground: "text-emerald-500",
    },
    {
      background: "from-purple-500/20 via-purple-400/10 to-violet-500/20",
      foreground: "text-purple-500",
    },
    {
      background: "from-rose-500/20 via-rose-400/10 to-pink-500/20",
      foreground: "text-rose-500",
    },
    {
      background: "from-indigo-500/20 via-indigo-400/10 to-blue-500/20",
      foreground: "text-indigo-500",
    },
  ];

  const theme = fallbackThemes[titleSeed % fallbackThemes.length];

  const Thumbnail = ({
    heightClass,
    iconSize = "h-12 w-12",
    imageSizes,
    showPricePill = false,
  }: {
    heightClass: string;
    iconSize?: string;
    imageSizes?: string;
    showPricePill?: boolean;
  }) => (
    <div
      className={cn(
        "relative isolate overflow-hidden bg-slate-100 dark:bg-slate-800",
        heightClass,
      )}
    >
      {coverImage ? (
        <Image
          src={coverImage}
          alt={`${course.title} course thumbnail`}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          onError={onCoverError}
          // Uploaded covers come from the API origin (or a blob: URL
          // for unpublished courses), which the Next image optimizer
          // cannot fetch; local AI covers stay optimized.
          unoptimized={
            coverImage.startsWith("blob:") || coverImage.startsWith("http")
          }
          sizes={
            imageSizes ||
            "(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
          }
          priority={variant === "featured"}
        />
      ) : (
        <div
          className={cn(
            "absolute inset-0 flex items-center justify-center bg-gradient-to-br",
            theme.background,
          )}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-black/[0.04] to-transparent" />

          <div className="relative flex flex-col items-center gap-2.5">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-white/40 bg-white/40 shadow-sm backdrop-blur-sm dark:border-white/10 dark:bg-slate-900/30">
              <BookOpen className={cn(iconSize, theme.foreground)} />
            </div>

            <span className="max-w-[80%] text-center text-xs font-bold tracking-wide text-slate-600/90 dark:text-slate-300/90 line-clamp-1">
              {categoryName || "Learning"}
            </span>
          </div>
        </div>
      )}

      {/* Image contrast overlay */}
      {coverImage && (
        <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/10 pointer-events-none" />
      )}

      {/* Status and level */}
      <div className="absolute left-3 top-3 z-10 flex flex-wrap items-center gap-1.5">
        <StatusBadge status={course.status} size="sm" />
        <LevelBadge level={course.level} size="sm" variant="soft" />
      </div>

      {/* Category */}
      {categoryName && (
        <div
          className={cn(
            "absolute bottom-3 left-3 z-10",
            showPricePill
              ? "max-w-[calc(100%-116px)]"
              : "max-w-[calc(100%-24px)]",
          )}
        >  <span className="inline-flex max-w-full items-center rounded-lg border border-white/20 bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-sm backdrop-blur-md dark:bg-slate-900/90 dark:text-slate-200">
            <span className="truncate">{categoryName}</span>
          </span>
        </div>
      )}

      {/* Price at a glance — real price from the course, never invented */}
      {showPricePill && (
        <div className="absolute bottom-3 right-3 z-10">
          <span
            className={cn(
              "inline-flex items-center rounded-full px-3 py-1 text-xs font-bold shadow-sm",
              priceText === "Free"
                ? "bg-emerald-600 text-white"
                : "bg-white/95 text-slate-900 dark:bg-slate-900/95 dark:text-white",
            )}
          >
            {priceText}
          </span>
        </div>
      )}
    </div>
  );

  const Rating = ({ compact = false }: { compact?: boolean }) => {
    if (rating == null) return null;

    return (
      <div
        className={cn(
          "inline-flex items-center gap-1 text-amber-500",
          compact ? "text-xs" : "text-sm",
        )}
        aria-label={`Rating ${rating.toFixed(1)} out of 5`}
      >
        <Star className="h-3.5 w-3.5 fill-current" />

        <span className="font-semibold">{rating.toFixed(1)}</span>

        {reviewsCount != null && reviewsCount > 0 && (
          <span className="text-slate-400 dark:text-slate-500 font-normal">
            ({reviewsCount})
          </span>
        )}
      </div>
    );
  };

  const Educator = ({
    avatarSize = 8,
    showRole = false,
  }: {
    avatarSize?: number;
    showRole?: boolean;
  }) => (
    <div className="flex min-w-0 items-center gap-2">
      {educatorAvatar ? (
        <Image
          src={educatorAvatar}
          alt={educatorName || "Educator"}
          width={avatarSize * 4}
          height={avatarSize * 4}
          className={cn(
            "shrink-0 rounded-full object-cover ring-1 ring-slate-200 dark:ring-slate-700",
            `h-${avatarSize} w-${avatarSize}`,
          )}
        />
      ) : (
        <span
          className={cn(
            "flex shrink-0 items-center justify-center rounded-full bg-[#FFF7ED] font-bold text-[#C2410C] dark:bg-orange-950/40 dark:text-orange-400",
            `h-${avatarSize} w-${avatarSize}`,
            avatarSize <= 6 ? "text-[9px]" : "text-xs",
          )}
        >
          {educatorInitials}
        </span>
      )}

      <div className="min-w-0">
        <p className="truncate text-xs font-semibold text-slate-700 dark:text-slate-300">
          {educatorName || "Educator"}
        </p>

        {showRole && (
          <p className="text-[10px] text-slate-400 dark:text-slate-500">
            Instructor
          </p>
        )}
      </div>
    </div>
  );

  const Institution = () => {
    if (!institutionName) return null;
    return (
      <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
        <Building2 className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate">{institutionName}</span>
      </p>
    );
  };

  const MetaItem = ({
    icon: Icon,
    children,
  }: {
    icon: React.ElementType;
    children: React.ReactNode;
  }) => (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {children}
    </span>
  );

  const CourseMeta = ({ compact = false }: { compact?: boolean }) => (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      {modulesCount > 0 && (
        <MetaItem icon={BookOpen}>
          {modulesCount} {modulesCount === 1 ? "module" : "modules"}
        </MetaItem>
      )}

      {lessonsCount > 0 && (
        <MetaItem icon={FileText}>
          {lessonsCount} {lessonsCount === 1 ? "lesson" : "lessons"}
        </MetaItem>
      )}

      {totalDuration > 0 && (
        <MetaItem icon={Clock}>{formatDuration(totalDuration)}</MetaItem>
      )}

      {studentsCount > 0 && (
        <MetaItem icon={Users}>
          {studentsCount.toLocaleString()} students
        </MetaItem>
      )}

      {!compact && <Rating compact />}
    </div>
  );

  // Age range (from the Skills stage) and provider chips. Shown only
  // when the course carries the value; nothing is invented here.
  const CourseChips = () => {
    if (!ageRangeLabel && !providerLabel) return null;

    return (
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {ageRangeLabel && (
          <span className="inline-flex items-center rounded-full bg-[#FFEDD5] px-2.5 py-0.5 text-[11px] font-semibold text-[#9A3412] dark:bg-orange-950/40 dark:text-orange-300">
            {ageRangeLabel}
          </span>
        )}

        {providerLabel && (
          <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {providerLabel}
          </span>
        )}
      </div>
    );
  };

  const ShareButton = ({ size = "h-9 w-9" }: { size?: string }) => {
    const handleShare = async (event: React.MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.stopPropagation();

      const url = `${window.location.origin}${detailUrl}`;

      try {
        if (navigator.share) {
          await navigator.share({
            title: course.title,
            text: description,
            url,
          });
        } else {
          await navigator.clipboard.writeText(url);
        }
      } catch (error) {
        // Ignore user cancellation. Other errors should not break the card.
        if (error instanceof Error && error.name !== "AbortError") {
          console.error("Unable to share course:", error);
        }
      }
    };

    return (
      <button
        type="button"
        onClick={handleShare}
        className={cn(
          "flex items-center justify-center rounded-full bg-white/90 text-slate-600 backdrop-blur-md transition-all hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 dark:bg-slate-900/90 dark:text-slate-300 dark:hover:bg-slate-800",
          size,
        )}
        aria-label="Share course"
      >
        <Share2 className="h-4 w-4" />
      </button>
    );
  };

  const OwnerMenu = () => {
    if (!showManageButton || !showActions) return null;

    // Lifecycle actions follow the backend rules: withdraw only while
    // awaiting review; delete only for draft / revision_required /
    // rejected (the backend also blocks it when enrollments exist, and
    // the caller surfaces that message); archive for any non-archived
    // course except drafts and awaiting-review ones.
    const canWithdraw = isCourseUnderReview(course.status);
    const canDelete =
      course.status === "draft" ||
      course.status === "revision_required" ||
      course.status === "rejected";
    const canArchive =
      course.status !== "archived" &&
      course.status !== "draft" &&
      !isCourseUnderReview(course.status);
    const canEditDetails = isCourseEditable(course.status);

    return (
      <div className="relative" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setIsDropdownOpen((previous) => !previous)}
          className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          aria-label="Course options"
          aria-expanded={isDropdownOpen}
          aria-haspopup="menu"
        >
          <MoreHorizontal className="h-5 w-5" />
        </button>

        {isDropdownOpen && (
          <div
            className="absolute right-0 top-full z-30 mt-2 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-800"
            role="menu"
          >
            <Link
              href={ROUTES.EDUCATOR_COURSE_MANAGE(course.id)}
              className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-slate-700 transition-colors hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700"
              role="menuitem"
              onClick={() => setIsDropdownOpen(false)}
            >
              <BookOpen className="h-4 w-4" />
              Manage Course
            </Link>

            {canEditDetails && (
              <Link
                href={ROUTES.EDUCATOR_COURSE_EDIT(course.id)}
                className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-slate-700 transition-colors hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700"
                role="menuitem"
                onClick={() => setIsDropdownOpen(false)}
              >
                <FileText className="h-4 w-4" />
                Edit Details
              </Link>
            )}

            {(canWithdraw || canArchive || canDelete) && (
              <div className="my-1 border-t border-slate-100 dark:border-slate-700" />
            )}

            {canWithdraw && onWithdraw && (
              <button
                type="button"
                className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-sm text-amber-600 transition-colors hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/20"
                role="menuitem"
                onClick={() => {
                  setIsDropdownOpen(false);
                  onWithdraw(course);
                }}
              >
                <Undo2 className="h-4 w-4" />
                Withdraw from review
              </button>
            )}

            {canArchive && onArchive && (
              <button
                type="button"
                className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-sm text-amber-600 transition-colors hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/20"
                role="menuitem"
                onClick={() => {
                  setIsDropdownOpen(false);
                  onArchive(course);
                }}
              >
                <Archive className="h-4 w-4" />
                Archive
              </button>
            )}

            {canDelete && onDelete && (
              <button
                type="button"
                className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-sm text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/20"
                role="menuitem"
                onClick={() => {
                  setIsDropdownOpen(false);
                  onDelete(course);
                }}
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  const CourseButton = ({
    fullWidth = true,
    large = false,
  }: {
    fullWidth?: boolean;
    large?: boolean;
  }) => (
    <Link
      href={detailUrl}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2",
        large ? "px-4 py-3 text-sm" : "px-3 py-2.5 text-xs",
        fullWidth && "w-full",
        isPublished ? orangeButton : neutralButton,
      )}
    >
      {isPublished ? "View Course" : "Preview"}
      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );

  // ---------------------------------------------------------------------------
  // COMPACT CARD
  // ---------------------------------------------------------------------------

  if (variant === "compact") {
    return (
      <article
        className={cn(
          baseClasses,
          "flex-row rounded-xl hover:border-slate-300 hover:shadow-md dark:hover:border-slate-700",
        )}
      >
        <Link
          href={detailUrl}
          className="flex min-w-0 flex-1 items-center gap-3 p-3 sm:gap-4 sm:p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500"
        >
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl sm:h-24 sm:w-24">
            {coverImage ? (
              <Image
                src={coverImage}
                alt=""
                fill
                sizes="96px"
                className="object-cover transition-transform duration-300 group-hover:scale-105"
                onError={onCoverError}
                unoptimized={
                  coverImage.startsWith("blob:") ||
                  coverImage.startsWith("http")
                }
              />
            ) : (
              <div
                className={cn(
                  "flex h-full w-full items-center justify-center bg-gradient-to-br",
                  theme.background,
                )}
              >
                <BookOpen className={cn("h-7 w-7", theme.foreground)} />
              </div>
            )}

            <div className="absolute left-1.5 top-1.5">
              <StatusDot status={course.status} size="sm" />
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900 transition-colors group-hover:text-[#C2410C] dark:text-white">
                {course.title}
              </h3>

              <span className="shrink-0 text-xs font-bold text-slate-900 dark:text-white">
                {priceText}
              </span>
            </div>

            <p className="mt-1 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
              {description}
            </p>

            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              {ageRangeLabel && (
                <span className="text-xs font-semibold text-[#9A3412] dark:text-orange-300">
                  {ageRangeLabel}
                </span>
              )}

              {modulesCount > 0 && (
                <MetaItem icon={BookOpen}>
                  {modulesCount} {modulesCount === 1 ? "module" : "modules"}
                </MetaItem>
              )}

              {totalDuration > 0 && (
                <MetaItem icon={Clock}>
                  {formatDuration(totalDuration)}
                </MetaItem>
              )}

              <Rating compact />
            </div>
          </div>
        </Link>

        <div className="hidden shrink-0 flex-col items-center justify-center gap-2 border-l border-slate-100 px-3 dark:border-slate-800 sm:flex">
          <LevelBadge level={course.level} size="xs" variant="soft" />
          <ArrowRight className="h-4 w-4 text-[#C2410C]" />
        </div>
      </article>
    );
  }

  // ---------------------------------------------------------------------------
  // FEATURED CARD
  // ---------------------------------------------------------------------------

  if (variant === "featured") {
    return (
      <article
        className={cn(
          baseClasses,
          "shadow-sm hover:-translate-y-1 hover:border-slate-300 hover:shadow-xl dark:hover:border-slate-700",
        )}
      >
        <div className="relative">
          <Thumbnail heightClass="h-56 sm:h-64" iconSize="h-14 w-14" />

          <div className="absolute right-3 top-3 z-10 flex flex-col gap-2">
            <ShareButton />
          </div>

          {isPublished && (
            <div className="absolute bottom-3 right-3 z-10">
              <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/40 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5" />
                Available
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col p-5 sm:p-6">
          <div className="mb-3 flex items-start justify-between gap-3">
            <h3 className="line-clamp-2 text-xl font-bold leading-snug text-slate-900 transition-colors group-hover:text-[#C2410C] dark:text-white">
              {course.title}
            </h3>

            <Rating />
          </div>

          <p className="mb-5 line-clamp-3 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            {description}
          </p>

          <CourseChips />

          <CourseMeta />

          <div className="my-5 border-t border-slate-100 dark:border-slate-800" />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Educator showRole />

            <div className="text-right">
              <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                Course price
              </p>
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                {priceText}
              </p>
            </div>
          </div>

          <Institution />

          {updatedAgo && (
            <p className="mt-3 text-xs text-slate-400 dark:text-slate-500">
              Updated {updatedAgo}
            </p>
          )}

          {showActions && (
            <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              <OwnerMenu />
              <CourseButton large />
            </div>
          )}
        </div>
      </article>
    );
  }

  // ---------------------------------------------------------------------------
  // DEFAULT CARD
  // ---------------------------------------------------------------------------

  return (
    <article
      className={cn(
        baseClasses,
        "hover:-translate-y-1 hover:border-slate-300 hover:shadow-lg dark:hover:border-slate-700",
      )}
    >
      <div className="relative">
        <Thumbnail heightClass="h-48 sm:h-52" showPricePill />

        <div className="absolute right-2.5 top-2.5 z-10 flex flex-col gap-1.5">
          <ShareButton size="h-8 w-8" />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        {/* Title */}
        <h3 className="mb-2 line-clamp-2 min-h-[3.5rem] text-lg font-extrabold leading-snug text-slate-900 transition-colors group-hover:text-[#C2410C] dark:text-white">
          {course.title}
        </h3>

        {/* Description */}
        <p className="mb-4 line-clamp-2 min-h-[2.5rem] text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          {description}
        </p>

        <CourseChips />

        {/* Course information */}
        <CourseMeta compact />

        {/* Rating and student count */}
        {(rating != null || studentsCount > 0) && (
          <div className="mt-3 flex items-center gap-3">
            <Rating />

            {studentsCount > 0 && (
              <span className="text-xs text-slate-400 dark:text-slate-500">
                {studentsCount.toLocaleString()} enrolled
              </span>
            )}
          </div>
        )}

        {/* Divider */}
        <div className="my-4 border-t border-slate-100 dark:border-slate-800" />

        {/* Educator and price */}
        <div className="flex items-center justify-between gap-2">
          <Educator />

          <div className="shrink-0 text-right">
            <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Course price
            </p>

            <p
              className={cn(
                "text-base font-extrabold",
                priceText === "Free"
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-slate-900 dark:text-white",
              )}
            >
              {priceText}
            </p>
          </div>
        </div>

        <Institution />

        {updatedAgo && (
          <p className="mt-3 text-[10px] text-slate-400 dark:text-slate-500">
            Updated {updatedAgo}
          </p>
        )}
      </div>

      {/* Footer — the primary action is the full-width course CTA */}
      {showActions && (
        <div className="flex items-center gap-2 border-t border-slate-100 p-4 dark:border-slate-800">
          <CourseButton large />
          <OwnerMenu />
        </div>
      )}
    </article>
  );
};
