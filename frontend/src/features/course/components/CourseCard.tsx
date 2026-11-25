"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { MoreHorizontal, ArrowRight, BookOpen, Users, Clock, CheckCircle2, FileText, Archive } from "lucide-react";
import Image from "next/image";
import { cn } from "@/utils/cn";
import type { Course } from "@/types/course";
import { ROUTES } from "@/constants/routes";
import { StatusBadge } from "./StatusBadge";
import { LevelBadge } from "./LevelBadge";
import { formatDistanceToNow, formatPrice, getInitials, formatDuration } from "@/utils/formatters";

interface CourseCardProps {
  course: Course;
  educatorName?: string;
  variant?: "default" | "compact";
  showManageButton?: boolean;
  // Extended fields from joined queries
  thumbnailUrl?: string;
  categoryName?: string;
  modulesCount?: number;
  lessonsCount?: number;
  totalDuration?: number;
  studentsCount?: number;
  educatorAvatar?: string;
}

const baseClasses =
  "group bg-white rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all overflow-hidden";

export const CourseCard: React.FC<CourseCardProps> = ({
  course,
  educatorName,
  variant = "default",
  showManageButton,
  thumbnailUrl,
  categoryName,
  modulesCount = 0,
  lessonsCount = 0,
  totalDuration = 0,
  studentsCount = 0,
  educatorAvatar,
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [isOwner, setIsOwner] = useState(false);

  // Check if current user is the course educator
  useEffect(() => {
    // This would ideally come from auth context, but we'll check via educator_id
    // For now, we'll show the dropdown if showManageButton is true
    setIsOwner(showManageButton ?? false);
  }, [showManageButton]);

  const isPublished = course.status === "published";
  const priceText = formatPrice(course.price, course.currency);
  const educatorInitials = educatorAvatar
    ? null
    : getInitials(educatorName || "Educator");
  const updatedAgo = formatDistanceToNow(course.updated_at);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isDropdownOpen]);

  // Thumbnail fallback with colored background based on category or title
  const getThumbnailFallback = () => {
    const colors = [
      "bg-gradient-to-br from-orange-100 to-orange-200",
      "bg-gradient-to-br from-blue-100 to-blue-200",
      "bg-gradient-to-br from-green-100 to-green-200",
      "bg-gradient-to-br from-purple-100 to-purple-200",
      "bg-gradient-to-br from-pink-100 to-pink-200",
      "bg-gradient-to-br from-indigo-100 to-indigo-200",
    ];
    const index = course.title.charCodeAt(0) % colors.length;
    return colors[index];
  };

  if (variant === "compact") {
    return (
      <article className={cn(baseClasses, "rounded-2xl", "flex")}>
        <Link
          href={ROUTES.COURSE_DETAIL(course.id)}
          className="flex items-center gap-4 p-4 w-full"
        >
          <div className="w-20 h-20 rounded-xl flex-shrink-0 overflow-hidden relative">
            {thumbnailUrl ? (
              <Image
                src={thumbnailUrl}
                alt=""
                fill
                className="object-cover"
                sizes="80px"
              />
            ) : (
              <div className={cn("w-full h-full flex items-center justify-center", getThumbnailFallback())}>
                <BookOpen className="w-7 h-7 text-slate-400" />
              </div>
            )}
            <StatusBadge status={course.status} size="xs" className="absolute top-1 left-1" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 leading-tight truncate">
                {course.title}
              </h3>
              <span className="text-xs font-semibold text-slate-900 whitespace-nowrap">
                {priceText}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {course.short_description || course.description.slice(0, 100)}
            </p>
            <div className="mt-2 flex items-center gap-3 text-[10px] text-slate-400">
              {modulesCount > 0 && (
                <span className="flex items-center gap-1">
                  <BookOpen className="w-2.5 h-2.5" />
                  {modulesCount} mods
                </span>
              )}
              {lessonsCount > 0 && (
                <span className="flex items-center gap-1">
                  <FileText className="w-2.5 h-2.5" />
                  {lessonsCount} lessons
                </span>
              )}
              {totalDuration > 0 && (
                <span className="flex items-center gap-1">
                  <Clock className="w-2.5 h-2.5" />
                  {formatDuration(totalDuration)}
                </span>
              )}
              {studentsCount > 0 && (
                <span className="flex items-center gap-1">
                  <Users className="w-2.5 h-2.5" />
                  {studentsCount} students
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5 px-2">
            <StatusBadge status={course.status} size="sm" />
            <span className="text-xs font-bold text-[#FF6000] hover:text-[#E85500] flex items-center gap-1 cursor-pointer">
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </Link>
      </article>
    );
  }

  return (
    <article className={baseClasses}>
      {/* Thumbnail */}
      <div className="relative h-48 bg-slate-100 overflow-hidden">
        {thumbnailUrl ? (
          <Image
            src={thumbnailUrl}
            alt=""
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
          />
        ) : (
          <div className={cn("absolute inset-0 flex items-center justify-center", getThumbnailFallback())}>
            <BookOpen className="w-10 h-10 text-slate-300" />
          </div>
        )}
        <div className="absolute top-2 left-2">
          <StatusBadge status={course.status} size="sm" />
        </div>
        <div className="absolute top-2 right-2">
          <LevelBadge level={course.level} size="sm" />
        </div>
      </div>

      <div className="p-5">
        {/* Title + Category */}
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="text-base font-bold text-slate-900 leading-snug line-clamp-1">
            {course.title}
          </h3>
          {categoryName && (
            <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 whitespace-nowrap">
              {categoryName}
            </span>
          )}
        </div>

        {/* Description */}
        <p className="text-sm text-slate-500 mb-3 line-clamp-2">
          {course.short_description || course.description}
        </p>

        {/* Meta Row: Modules, Lessons, Duration, Students */}
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 mb-3">
          {modulesCount > 0 && (
            <span className="flex items-center gap-1">
              <BookOpen className="w-3 h-3" />
              {modulesCount} module{modulesCount !== 1 ? "s" : ""}
            </span>
          )}
          {lessonsCount > 0 && (
            <span className="flex items-center gap-1">
              <FileText className="w-3 h-3" />
              {lessonsCount} lesson{lessonsCount !== 1 ? "s" : ""}
            </span>
          )}
          {totalDuration > 0 && (
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {formatDuration(totalDuration)}
            </span>
          )}
          {studentsCount > 0 && (
            <span className="flex items-center gap-1">
              <Users className="w-3 h-3" />
              {studentsCount} student{studentsCount !== 1 ? "s" : ""}
            </span>
          )}
        </div>

        {/* Bottom Row: Status, Price, Educator, Updated */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <StatusBadge status={course.status} size="sm" />
            <span className="text-xs font-semibold text-slate-900">{priceText}</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            {educatorAvatar ? (
              <img
                src={educatorAvatar}
                alt=""
                className="w-6 h-6 rounded-full"
              />
            ) : (
              <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400 text-[10px] font-bold">
                {educatorInitials}
              </span>
            )}
            <span className="hidden sm:inline">
              {educatorName || "Educator"}
            </span>
          </div>
        </div>

        {/* Updated date */}
        {updatedAgo && (
          <p className="mt-2 text-[10px] text-slate-400">
            Updated {updatedAgo}
          </p>
        )}
      </div>

      {/* Actions Footer */}
      <div className="border-t border-slate-100 p-4 bg-slate-50/50 dark:bg-slate-800/50 flex items-center justify-between gap-2">
        {isOwner && (
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-[#FF6000] dark:hover:text-[#FF6000] flex items-center gap-1 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              aria-label="More options"
              aria-expanded={isDropdownOpen}
            >
              <MoreHorizontal className="w-3.5 h-3.5" />
            </button>

            {isDropdownOpen && (
              <div
                className="absolute right-0 top-full mt-1 w-44 bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 py-1 z-10 animate-in fade-in zoom-in-95 duration-150"
                role="menu"
              >
                <Link
                  href={ROUTES.EDUCATOR_COURSE_MANAGE(course.id)}
                  className="block px-3 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
                  role="menuitem"
                  onClick={() => setIsDropdownOpen(false)}
                >
                  Manage Course
                </Link>
                <Link
                  href={ROUTES.EDUCATOR_COURSE_EDIT(course.id)}
                  className="block px-3 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
                  role="menuitem"
                  onClick={() => setIsDropdownOpen(false)}
                >
                  Edit Details
                </Link>
                <hr className="my-1 border-slate-200 dark:border-slate-700" />
                <button
                  type="button"
                  className="w-full text-left px-3 py-2 text-sm text-amber-600 dark:text-amber-400 hover:bg-slate-50 dark:hover:bg-slate-700"
                  role="menuitem"
                  onClick={() => setIsDropdownOpen(false)}
                >
                  Archive
                </button>
              </div>
            )}
          </div>
        )}

        <Link
          href={ROUTES.COURSE_DETAIL(course.id)}
          className={cn(
            "flex-1 py-2.5 rounded-xl text-white text-xs font-bold text-center transition-all shadow-md active:scale-[0.98]",
            isPublished
              ? "bg-[#FF6000] hover:bg-[#E85500] shadow-orange-500/20"
              : "bg-slate-400 hover:bg-slate-500",
          )}
        >
          {isPublished ? "View Course" : "Preview"}
        </Link>
      </div>
    </article>
  );
};