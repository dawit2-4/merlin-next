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
  Monitor,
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
} from "lucide-react";
import { cn } from "@/utils/cn";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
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
}

export default function CourseDetailClient({
  initialCourse,
  initialModules,
  initialReviews,
  initialMaterials,
  initialEnrollment,
}: CourseDetailClientProps) {
  const { isAuthenticated, activeRole, user } = useAuth();
  const [course] = useState<Course>(initialCourse);
  const [modules, setModules] = useState<CourseModuleWithLessons[]>(initialModules);
  const [reviews, setReviews] = useState<(CourseReview & { user_name?: string })[]>(initialReviews);
  const [materials, setMaterials] = useState<CourseMaterial[]>(initialMaterials);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(initialEnrollment);

  // UI State
  const [activeSection, setActiveSection] = useState<"overview" | "curriculum" | "materials" | "reviews" | "instructor">("overview");
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Expand first module by default
  useEffect(() => {
    if (modules.length > 0 && expandedModules.size === 0) {
      setExpandedModules(new Set([modules[0].id]));
    }
  }, [modules, expandedModules.size]);

  const fetchModules = useCallback(async () => {
    try {
      const res = await courseService.listCourseModules(course.id);
      const modsWithLessons: CourseModuleWithLessons[] = [];
      for (const m of res) {
        const lessons = await courseService.listLessons(course.id, m.id);
        modsWithLessons.push({ ...m, lessons });
      }
      setModules(modsWithLessons);
    } catch (err) {
      console.error("Failed to load modules:", err);
    }
  }, [course.id]);

  const fetchReviews = useCallback(async () => {
    try {
      const res = await courseService.listCourseReviews(course.id);
      setReviews(res as (CourseReview & { user_name?: string })[]);
    } catch (err) {
      console.error("Failed to load reviews:", err);
    }
  }, [course.id]);

  const fetchMaterials = useCallback(async () => {
    try {
      const res = await courseService.listCourseMaterials(course.id);
      setMaterials(res);
    } catch (err) {
      console.error("Failed to load materials:", err);
    }
  }, [course.id]);

  const fetchEnrollment = useCallback(async () => {
    if (!isAuthenticated || activeRole !== "student" || !user) return;
    try {
      const enrollments = await courseService.listEnrollments();
      const found = enrollments.find(e => e.course_id === course.id && e.status === "active");
      if (found) {
        setEnrollment(found);
      }
    } catch (err) {
      console.error("Failed to load enrollment:", err);
    }
  }, [course.id, isAuthenticated, activeRole, user]);

  useEffect(() => {
    fetchModules();
    fetchReviews();
    fetchMaterials();
    fetchEnrollment();
  }, [fetchModules, fetchReviews, fetchMaterials, fetchEnrollment]);

  // Section navigation items - only show if content exists
  const sections = useMemo(
    () => [
      { id: "overview" as const, label: "Overview", icon: BookOpen, alwaysShow: true },
      { id: "curriculum" as const, label: "Curriculum", icon: FileText, count: modules.length, show: modules.length > 0 },
      { id: "materials" as const, label: "Materials", icon: File, count: materials.length, show: materials.length > 0 },
      { id: "reviews" as const, label: "Reviews", icon: MessageSquare, count: reviews.length, show: reviews.length > 0 },
      { id: "instructor" as const, label: "Instructor", icon: User, alwaysShow: true },
    ],
    [modules.length, materials.length, reviews.length]
  );

  const visibleSections = sections.filter((s) => s.alwaysShow || s.show);

  const totalLessons = modules.reduce((sum, m) => sum + (m.lessons?.length || 0), 0);
  const totalDuration = modules.reduce(
    (sum, m) =>
      sum +
      (m.lessons?.reduce((ls, l) => ls + l.duration_min, 0) || 0),
    0
  );
  const isEducatorOwner = isAuthenticated && activeRole === "educator" && course.educator_id === user?.id;
  const isEnrolled = !!enrollment;

  // Thumbnail fallback
  const getThumbnailFallback = () => {
    const colors = [
      "bg-gradient-to-br from-orange-500 to-orange-600",
      "bg-gradient-to-br from-blue-500 to-blue-600",
      "bg-gradient-to-br from-green-500 to-green-600",
      "bg-gradient-to-br from-purple-500 to-purple-600",
      "bg-gradient-to-br from-pink-500 to-pink-600",
      "bg-gradient-to-br from-indigo-500 to-indigo-600",
    ];
    const index = course.title.charCodeAt(0) % colors.length;
    return colors[index];
  };

  const toggleModule = (moduleId: string) => {
    setExpandedModules((prev) => {
      const next = new Set(prev);
      if (next.has(moduleId)) {
        next.delete(moduleId);
      } else {
        next.add(moduleId);
      }
      return next;
    });
  };

  // File type icon helper
  const getFileIcon = (fileType: string) => {
    const type = fileType.toLowerCase();
    if (type.includes("pdf")) return <File className="w-4 h-4" />;
    if (type.includes("video")) return <Video className="w-4 h-4" />;
    if (type.includes("audio")) return <Music className="w-4 h-4" />;
    if (type.includes("image")) return <ImageIcon className="w-4 h-4" />;
    if (type.includes("zip") || type.includes("compressed")) return <Archive className="w-4 h-4" />;
    return <FileText className="w-4 h-4" />;
  };

  const getFileIconBg = (fileType: string) => {
    const type = fileType.toLowerCase();
    if (type.includes("pdf")) return "bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400";
    if (type.includes("video")) return "bg-purple-50 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400";
    if (type.includes("audio")) return "bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400";
    if (type.includes("image")) return "bg-green-50 text-green-600 dark:bg-green-900/30 dark:text-green-400";
    if (type.includes("zip") || type.includes("compressed")) return "bg-slate-50 text-slate-600 dark:bg-slate-700 dark:text-slate-400";
    return "bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400";
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Hero Section */}
      <header className="relative bg-slate-900 text-white overflow-hidden">
        {/* Thumbnail / Fallback */}
        <div className="absolute inset-0 z-0">
          <div className={cn("absolute inset-0 flex items-center justify-center", getThumbnailFallback())}>
            <BookOpen className="w-24 h-24 text-white/20" />
          </div>
          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/30 to-transparent" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16">
          {/* Status & Level badges */}
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <StatusBadge status={course.status} size="sm" />
            <LevelBadge level={course.level} size="sm" />
          </div>

          {/* Title */}
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold font-heading mb-4 leading-tight">
            {course.title}
          </h1>

          {/* Short description */}
          {course.short_description && (
            <p className="text-lg text-slate-300 mb-6 max-w-3xl leading-relaxed">
              {course.short_description}
            </p>
          )}

          {/* Meta info */}
          <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-sm text-slate-400">
            <div className="flex items-center gap-1.5">
              <User className="w-4 h-4" />
              <span>Educator</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              <span>{totalLessons} lesson{totalLessons !== 1 ? "s" : ""}</span>
            </div>
            {totalDuration > 0 && (
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4" />
                <span>{formatDuration(totalDuration)}</span>
              </div>
            )}
            {materials.length > 0 && (
              <div className="flex items-center gap-1.5">
                <FileText className="w-4 h-4" />
                <span>{materials.length} material{materials.length !== 1 ? "s" : ""}</span>
              </div>
            )}
          </div>

          {/* Price */}
          {course.price && course.price > 0 && (
            <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 backdrop-blur-sm">
              <span className="text-lg font-bold text-white">{formatPrice(course.price, course.currency)}</span>
            </div>
          )}
        </div>
      </header>

      {/* Sticky Section Navigation */}
      {visibleSections.length > 1 && (
        <nav
          className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800"
          aria-label="Course sections"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex overflow-x-auto gap-1 pb-1" role="tablist">
              {/* Mobile menu button */}
              <button
                type="button"
                className="lg:hidden flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                onClick={() => setMobileNavOpen(!mobileNavOpen)}
                aria-expanded={mobileNavOpen}
                aria-controls="mobile-nav"
              >
                <BookOpen className="w-4 h-4" />
                Sections
                <ChevronDown className={cn("w-4 h-4 transition-transform", mobileNavOpen && "rotate-180")} />
              </button>

              {/* Desktop tabs */}
              <div
                id="mobile-nav"
                className={cn(
                  "hidden lg:flex items-center gap-1",
                  mobileNavOpen && "lg:flex"
                )}
                role="tablist"
              >
                {visibleSections.map((section) => (
                  <button
                    key={section.id}
                    type="button"
                    role="tab"
                    aria-selected={activeSection === section.id}
                    aria-controls={`${section.id}-panel`}
                    id={`${section.id}-tab`}
                    onClick={() => setActiveSection(section.id)}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap",
                      activeSection === section.id
                        ? "bg-[#FF6000] text-white shadow-sm shadow-orange-500/20"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                    )}
                  >
                    <section.icon className="w-4 h-4" />
                    {section.label}
                    {section.count !== undefined && section.count > 0 && (
                      <span className={cn(
                        "px-1.5 py-0.5 rounded-full text-[10px] font-bold",
                        activeSection === section.id
                          ? "bg-white/20 text-white"
                          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                      )}>
                        {section.count}
                      </span>
                    )}
                  </button>
                ))}

                {/* Educator action button */}
                {isEducatorOwner && (
                  <div className="ml-auto flex items-center gap-2 lg:ml-4">
                    <Link
                      href={ROUTES.EDUCATOR_COURSE_MANAGE(course.id)}
                      className="hidden lg:flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Settings className="w-4 h-4" />
                      Manage
                    </Link>
                    <Link
                      href={ROUTES.EDUCATOR_COURSE_EDIT(course.id)}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium bg-[#FF6000] hover:bg-[#E85500] text-white shadow-sm shadow-orange-500/20 transition-all"
                    >
                      <Edit3 className="w-4 h-4" />
                      Edit
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* Mobile dropdown */}
            {mobileNavOpen && (
              <div className="lg:hidden py-2 border-t border-slate-200 dark:border-slate-800" role="tabpanel">
                <div className="flex flex-col gap-1">
                  {visibleSections.map((section) => (
                    <button
                      key={section.id}
                      type="button"
                      role="tab"
                      aria-selected={activeSection === section.id}
                      onClick={() => {
                        setActiveSection(section.id);
                        setMobileNavOpen(false);
                      }}
                      className={cn(
                        "flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                        activeSection === section.id
                          ? "bg-[#FF6000] text-white"
                          : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <section.icon className="w-4 h-4" />
                        {section.label}
                      </span>
                      {section.count !== undefined && section.count > 0 && (
                        <span className={cn(
                          "px-2 py-0.5 rounded-full text-[10px] font-bold",
                          activeSection === section.id
                            ? "bg-white/20 text-white"
                            : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                        )}>
                          {section.count}
                        </span>
                      )}
                    </button>
                  ))}
                  {isEducatorOwner && (
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-2">
                      <Link
                        href={ROUTES.EDUCATOR_COURSE_MANAGE(course.id)}
                        className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        onClick={() => setMobileNavOpen(false)}
                      >
                        <Settings className="w-4 h-4" />
                        Manage Course
                      </Link>
                      <Link
                        href={ROUTES.EDUCATOR_COURSE_EDIT(course.id)}
                        className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium bg-[#FF6000] hover:bg-[#E85500] text-white"
                        onClick={() => setMobileNavOpen(false)}
                      >
                        <Edit3 className="w-4 h-4" />
                        Edit Details
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </nav>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Enrollment CTA */}
        {!isAuthenticated && (
          <div className="mb-8 bg-orange-50 dark:bg-orange-900/20 border border-orange-100/50 dark:border-orange-900/30 rounded-2xl p-4 sm:p-6 flex items-center gap-4">
            <Monitor className="w-6 h-6 text-[#FF6000] flex-shrink-0" />
            <div className="flex-1">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Enroll to start learning</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Log in or create an account to enroll in this course.
              </p>
            </div>
            <Link
              href={ROUTES.LOGIN}
              className="px-4 py-2 rounded-xl bg-[#FF6000] hover:bg-[#E85500] text-white text-xs font-bold transition-colors whitespace-nowrap"
            >
              Log In
            </Link>
          </div>
        )}

        {isAuthenticated && activeRole === "student" && !isEnrolled && course.status === "published" && (
          <div className="mb-8">
            <button
              onClick={() => {
                window.location.href = ROUTES.COURSE_ENROLL(course.id);
              }}
              className="w-full py-3.5 rounded-xl bg-[#FF6000] hover:bg-[#E85500] text-white text-base font-bold shadow-lg shadow-orange-500/30 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
            >
              <Play className="w-5 h-5" />
              <span>
                {course.access_type === "free" ? "Enroll for Free" : "Enroll in Course"}
              </span>
              {course.price && course.price > 0 && (
                <span className="text-sm font-normal opacity-90">
                  {formatPrice(course.price, course.currency)}
                </span>
              )}
            </button>
          </div>
        )}

        {isAuthenticated && activeRole === "student" && isEnrolled && (
          <div className="mb-8 bg-green-50 dark:bg-green-900/20 border border-green-100 dark:border-green-900/30 rounded-2xl p-4 sm:p-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-green-600 dark:text-green-400 flex-shrink-0" />
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">You&apos;re enrolled in this course</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Continue your learning journey</p>
              </div>
            </div>
            <Link
              href={ROUTES.STUDENT_ENROLLMENTS}
              className="px-4 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold transition-colors whitespace-nowrap flex items-center gap-1"
            >
              <Play className="w-4 h-4" />
              Continue Learning
            </Link>
          </div>
        )}

        {isAuthenticated && activeRole === "student" && course.status !== "published" && (
          <div className="mb-8 bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-900/30 rounded-2xl p-4 sm:p-6">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              This course is not currently available for enrollment.
            </p>
          </div>
        )}

        {/* Educator Owner Banner */}
        {isEducatorOwner && (
          <div className="mb-8 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-900/30 rounded-2xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Building2 className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0" />
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">You&apos;re the instructor</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Manage this course from your educator dashboard</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href={ROUTES.EDUCATOR_COURSE_MANAGE(course.id)}
                className="px-3 py-1.5 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Manage
              </Link>
              <Link
                href={ROUTES.EDUCATOR_COURSE_EDIT(course.id)}
                className="px-3 py-1.5 rounded-lg text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white transition-colors"
              >
                Edit
              </Link>
            </div>
          </div>
        )}

        {/* Section Panels */}
        {visibleSections.map((section) => (
          <section
            key={section.id}
            id={`${section.id}-panel`}
            role="tabpanel"
            aria-labelledby={`${section.id}-tab`}
            hidden={activeSection !== section.id}
            className="animate-in fade-in duration-200"
          >
            {/* Overview Section */}
            {section.id === "overview" && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                  {/* About this course */}
                  <article className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 sm:p-8">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">About this course</h2>
                    <div className="prose prose-slate dark:prose-invert max-w-none">
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                        {course.description}
                      </p>
                    </div>
                  </article>

                  {/* Course Materials */}
                  {materials.length > 0 && (
                    <article className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 sm:p-8">
                      <div className="flex items-center justify-between mb-6">
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Course Materials</h2>
                        <span className="text-xs text-slate-500 dark:text-slate-400">{materials.length} items</span>
                      </div>
                      <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {materials.map((material) => (
                          <div
                            key={material.id}
                            className="flex items-center justify-between gap-3 py-4"
                          >
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                              <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0", getFileIconBg(material.file_type))}>
                                {getFileIcon(material.file_type)}
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                  {material.title}
                                </p>
                                <p className="text-[10px] text-slate-400 dark:text-slate-500">
                                  {material.file_type.toUpperCase()} • {(material.file_size / 1024 / 1024).toFixed(2)} MB
                                </p>
                              </div>
                            </div>
                            <a
                              href={material.file_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs font-semibold text-[#FF6000] hover:underline px-3 py-1.5 rounded-lg bg-orange-50 dark:bg-orange-900/30 hover:bg-orange-100 dark:hover:bg-orange-900/50 transition-colors whitespace-nowrap"
                            >
                              Open
                            </a>
                          </div>
                        ))}
                      </div>
                    </article>
                  )}

                  {materials.length === 0 && (
                    <article className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 sm:p-8">
                      <div className="text-center py-8">
                        <FileText className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-700 mb-3" />
                        <h3 className="text-lg font-medium text-slate-900 dark:text-white mb-1">No materials available</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                          The instructor hasn&apos;t added any downloadable resources yet.
                        </p>
                      </div>
                    </article>
                  )}
                </div>

                {/* Sidebar */}
                <div className="space-y-6">
                  {/* Course Details */}
                  <article className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 sm:p-8">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Course Details</h2>
                    <div className="space-y-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400">
                          <BookOpen className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-900 dark:text-white">{totalLessons} Lessons</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">Across {modules.length} module{modules.length !== 1 ? "s" : ""}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400">
                          <Star className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-900 dark:text-white">{reviews.length} Review{reviews.length !== 1 ? "s" : ""}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">Learner ratings</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-900 dark:text-white">{materials.length} Material{materials.length !== 1 ? "s" : ""}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">Downloadable resources</p>
                        </div>
                      </div>
                      {totalDuration > 0 && (
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400">
                            <Clock className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-slate-900 dark:text-white">{formatDuration(totalDuration)}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">Total course duration</p>
                          </div>
                        </div>
                      )}
                      {course.price !== undefined && (
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400">
                            <FileText className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-slate-900 dark:text-white">{formatPrice(course.price, course.currency)}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">Course price</p>
                          </div>
                        </div>
                      )}
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400">
                          <LevelBadge level={course.level} size="sm" className="w-auto h-auto p-0" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-900 dark:text-white">
                            {course.level.charAt(0).toUpperCase() + course.level.slice(1)}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">Difficulty level</p>
                        </div>
                      </div>
                      {course.category_id && (
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400">
                            <File className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-slate-900 dark:text-white">Category ID: {course.category_id.slice(0, 8)}...</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">Category</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </article>

                  {/* Instructor Info */}
                  <article className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 sm:p-8">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Instructor</h2>
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 text-xl font-bold">
                        {getInitials("Educator")}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">Course Instructor</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Educator ID: {course.educator_id.slice(0, 8)}...</p>
                      </div>
                    </div>
                  </article>
                </div>
              </div>
            )}

            {/* Curriculum Section */}
            {section.id === "curriculum" && (
              <article className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
                <div className="p-6 sm:p-8 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">Course Curriculum</h2>
                    <span className="text-sm text-slate-500 dark:text-slate-400">{modules.length} module{modules.length !== 1 ? "s" : ""}</span>
                  </div>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {modules.length === 0 ? (
                    <EmptyState
                      icon={<BookOpen className="w-12 h-12 text-slate-300 dark:text-slate-700" />}
                      title="No modules yet"
                      description="This course doesn&apos;t have any modules published yet."
                    />
                  ) : (
                    modules.map((module) => {
                      const moduleLessons = module.lessons || [];
                      const moduleDuration = moduleLessons.reduce((sum, l) => sum + l.duration_min, 0);
                      const isExpanded = expandedModules.has(module.id);

                      return (
                        <div key={module.id}>
                          {/* Module Header */}
                          <button
                            type="button"
                            onClick={() => toggleModule(module.id)}
                            className="w-full px-6 sm:px-8 py-4 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors text-left"
                            aria-expanded={isExpanded}
                            aria-controls={`module-${module.id}-content`}
                          >
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                              <span className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-500 dark:text-slate-400 flex-shrink-0">
                                {module.order_index + 1}
                              </span>
                              <div className="flex-1 min-w-0">
                                <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">{module.title}</h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                  {moduleLessons.length} lesson{moduleLessons.length !== 1 ? "s" : ""}
                                  {moduleDuration > 0 && (
                                    <> · {formatDuration(moduleDuration)}</>
                                  )}
                                </p>
                              </div>
                            </div>
                            <ChevronDown className={cn(
                              "w-4 h-4 text-slate-400 flex-shrink-0 transition-transform",
                              isExpanded && "rotate-180"
                            )} />
                          </button>

                          {/* Module Lessons - Collapsible */}
                          <div
                            id={`module-${module.id}-content`}
                            role="region"
                            aria-label={`${module.title} lessons`}
                            className={cn("overflow-hidden transition-all duration-200", isExpanded ? "" : "max-h-0")}
                          >
                            <div className="px-6 sm:px-8 pb-4 divide-y divide-slate-50 dark:divide-slate-800/50">
                              {moduleLessons.length === 0 ? (
                                <div className="py-4 text-center text-sm text-slate-500 dark:text-slate-400">
                                  No lessons in this module yet
                                </div>
                              ) : (
                                moduleLessons.map((lesson) => (
                                  <div
                                    key={lesson.id}
                                    className="py-3 flex items-center justify-between group"
                                  >
                                    <div className="flex items-center gap-3 flex-1 min-w-0">
                                      <div className={cn(
                                        "w-2 h-2 rounded-full flex-shrink-0",
                                        lesson.is_preview
                                          ? "bg-[#FF6000]"
                                          : isEnrolled
                                            ? "bg-green-500"
                                            : "bg-slate-300 dark:bg-slate-600"
                                      )} />
                                      <div className="flex items-center gap-2 min-w-0">
                                        <span className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                          {lesson.title}
                                        </span>
                                        {lesson.is_preview && (
                                          <span className="px-1.5 py-0.5 rounded bg-orange-50 dark:bg-orange-900/30 text-[#FF6000] dark:text-orange-400 text-[10px] font-bold whitespace-nowrap">
                                            Preview
                                          </span>
                                        )}
                                        {!lesson.is_preview && !isEnrolled && (
                                          <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[10px] font-bold whitespace-nowrap">
                                            Locked
                                          </span>
                                        )}
                                      </div>
                                      {lesson.duration_min > 0 && (
                                        <p className="text-[10px] text-slate-400 dark:text-slate-500 whitespace-nowrap">
                                          {lesson.duration_min} min
                                        </p>
                                      )}
                                    </div>
                                    {lesson.is_preview && isEnrolled && (
                                      <Link
                                        href={ROUTES.STUDENT_LESSON(enrollment!.id, lesson.id)}
                                        className="text-xs font-semibold text-[#FF6000] hover:underline px-2"
                                      >
                                        Start Lesson
                                      </Link>
                                    )}
                                    {lesson.is_preview && !isEnrolled && isAuthenticated && activeRole === "student" && (
                                      <Link
                                        href={ROUTES.COURSE_ENROLL(course.id)}
                                        className="text-xs font-semibold text-[#FF6000] hover:underline px-2"
                                      >
                                        Enroll to Start
                                      </Link>
                                    )}
                                    {lesson.is_preview && !isAuthenticated && (
                                      <Link
                                        href={ROUTES.COURSE_ENROLL(course.id)}
                                        className="text-xs font-semibold text-[#FF6000] hover:underline px-2"
                                      >
                                        Enroll
                                      </Link>
                                    )}
                                    {!lesson.is_preview && isEnrolled && (
                                      <Link
                                        href={ROUTES.STUDENT_LESSON(enrollment!.id, lesson.id)}
                                        className="text-xs font-semibold text-[#FF6000] hover:underline px-2"
                                      >
                                        Start Lesson
                                      </Link>
                                    )}
                                    {!lesson.is_preview && isEnrolled && (
                                      <CheckCircle2 className="w-3 h-3 text-green-500 flex-shrink-0" />
                                    )}
                                    {!lesson.is_preview && !isEnrolled && (
                                      <span className="text-xs text-slate-400 dark:text-slate-500 px-2">Enroll to access</span>
                                    )}
                                    <ChevronRight className="w-3 h-3 text-slate-300 dark:text-slate-600 group-hover:text-[#FF6000] dark:group-hover:text-orange-400 transition-colors flex-shrink-0" />
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </article>
            )}

            {/* Materials Section */}
            {section.id === "materials" && (
              <article className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 sm:p-8">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">Course Materials</h2>
                  <span className="text-sm text-slate-500 dark:text-slate-400">{materials.length} items</span>
                </div>
                {materials.length === 0 ? (
                  <div className="text-center py-12">
                    <FileText className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-700 mb-3" />
                    <h3 className="text-lg font-medium text-slate-900 dark:text-white mb-1">No materials available</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      The instructor hasn&apos;t added any downloadable resources yet.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {materials.map((material) => (
                      <div
                        key={material.id}
                        className="flex items-center justify-between gap-3 py-4"
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0", getFileIconBg(material.file_type))}>
                            {getFileIcon(material.file_type)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                              {material.title}
                            </p>
                            <p className="text-[10px] text-slate-400 dark:text-slate-500">
                              {material.file_type.toUpperCase()} • {(material.file_size / 1024 / 1024).toFixed(2)} MB
                            </p>
                          </div>
                        </div>
                        <a
                          href={material.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-semibold text-[#FF6000] hover:underline px-3 py-1.5 rounded-lg bg-orange-50 dark:bg-orange-900/30 hover:bg-orange-100 dark:hover:bg-orange-900/50 transition-colors whitespace-nowrap"
                        >
                          Open
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            )}

            {/* Reviews Section */}
            {section.id === "reviews" && (
              <>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">Learner Reviews</h2>
                  {reviews.length > 0 && (
                    <Link
                      href="#reviews"
                      className="text-xs font-semibold text-[#FF6000] hover:underline"
                    >
                      View all →
                    </Link>
                  )}
                </div>
                <ReviewList reviews={reviews} />
              </>
            )}

            {/* Instructor Section */}
            {section.id === "instructor" && (
              <article className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 sm:p-8">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-6">Instructor</h2>
                <div className="flex items-start gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 text-xl font-bold flex-shrink-0">
                    {getInitials("Educator")}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">Course Instructor</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                      Educator ID: {course.educator_id}
                    </p>
                    <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                      <Building2 className="w-4 h-4" />
                      <span>Institution ID: {course.institution_id.slice(0, 8)}...</span>
                    </div>
                  </div>
                </div>
              </article>
            )}
          </section>
        ))}

        {/* Add Review Form */}
        {isAuthenticated && activeRole === "student" && (
          <div className="mt-12">
            <ReviewForm
              courseId={course.id}
              onSubmit={async (data) => {
                try {
                  await courseService.createReview(course.id, data);
                  fetchReviews();
                  window.location.reload();
                } catch (err) {
                  const error = err as { message?: string };
                  alert(error.message || "Failed to submit review");
                }
              }}
              loading={false}
            />
          </div>
        )}
      </main>
    </div>
  );
}