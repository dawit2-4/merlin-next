"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import { EmptyState, ProgressBar } from "@/features/course/components";
import type { Course, Enrollment } from "@/types/course";
import { ROUTES } from "@/constants/routes";
import Link from "next/link";
import { Play, ArrowRight, Building2, User, BookOpen } from "lucide-react";

export default function StudentEnrollmentsPage() {
  const { isAuthenticated, activeRole } = useAuth();
  const router = useRouter();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  // Course records for the enrolled courses (published courses are
  // public, so getCourse works for the student). The Enrollment record
  // itself carries no title, instructor or institution.
  const [coursesById, setCoursesById] = useState<Map<string, Course>>(
    new Map(),
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"active" | "completed">("active");
  // Per-enrollment "Continue Learning" fallback message, shown when no
  // incomplete lesson could be found.
  const [continueMessages, setContinueMessages] = useState<
    Record<string, { kind: "completed" | "none" }>
  >({});
  const [continueLoadingId, setContinueLoadingId] = useState<string | null>(null);

  const fetchEnrollments = useCallback(async () => {
    try {
      setLoading(true);
      const res = await courseService.listEnrollments();
      setEnrollments(res);

      // Load each course's title / instructor / institution in parallel.
      const courseResults = await Promise.all(
        res.map(async (enrollment) => {
          try {
            const course = await courseService.getCourse(enrollment.course_id);
            return [enrollment.course_id, course] as const;
          } catch {
            return null;
          }
        }),
      );
      const next = new Map<string, Course>();
      courseResults.forEach((entry) => {
        if (entry) next.set(entry[0], entry[1]);
      });
      setCoursesById(next);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load enrollments";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push(ROUTES.LOGIN);
      return;
    }
    if (activeRole !== "student") {
      router.push(ROUTES.DASHBOARD);
      return;
    }
    fetchEnrollments();
  }, [isAuthenticated, activeRole, router, fetchEnrollments]);

  if (!isAuthenticated) return null;
  if (activeRole !== "student") return null;

  const activeEnrollments = enrollments.filter(
    (e) => e.status === "active"
  );
  const completedEnrollments = enrollments.filter(
    (e) => e.status === "completed"
  );

  const getContinueLessonUrl = async (enrollmentId: string): Promise<string | null> => {
    try {
      const progressData = await courseService.getCourseProgress(enrollmentId);
      // Find first incomplete lesson
      const enrollment = enrollments.find((e) => e.id === enrollmentId);
      if (!enrollment) return null;

      const modules = await courseService.listCourseModules(enrollment.course_id);
      for (const mod of modules) {
        const lessons = await courseService.listLessons(enrollment.course_id, mod.id);
        for (const lesson of lessons) {
          if (!progressData.completedLessonIds.includes(lesson.id)) {
            return `/courses/${enrollment.course_id}/learn/${lesson.id}`;
          }
        }
      }
      return null;
    } catch {
      return null;
    }
  };

  const handleContinueLearning = async (enrollment: Enrollment) => {
    setContinueLoadingId(enrollment.id);
    setContinueMessages((prev) => {
      const next = { ...prev };
      delete next[enrollment.id];
      return next;
    });
    const url = await getContinueLessonUrl(enrollment.id);
    setContinueLoadingId(null);
    if (url) {
      router.push(url);
      return;
    }
    // No incomplete lesson found: the course is done (or has no lessons
    // yet). Completed learners go to their certificate; otherwise say so
    // honestly instead of silently doing nothing.
    setContinueMessages((prev) => ({
      ...prev,
      [enrollment.id]: {
        kind:
          enrollment.status === "completed" || enrollment.progress >= 100
            ? "completed"
            : "none",
      },
    }));
  };

  const visibleEnrollments =
    activeTab === "active" ? activeEnrollments : completedEnrollments;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
          <div className="h-8 w-56 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-4 w-80 max-w-full animate-pulse rounded bg-slate-200" />
        </div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="animate-pulse rounded-[12px] border border-[#E2E8F0] bg-white p-6"
            >
              <div className="mb-3 h-5 w-20 rounded-full bg-slate-200" />
              <div className="mb-2 h-5 w-3/4 rounded bg-slate-200" />
              <div className="mb-4 h-3 w-1/2 rounded bg-slate-200" />
              <div className="h-2 rounded-full bg-slate-200" />
              <div className="mt-5 h-10 rounded-xl bg-slate-200" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page header — in-shell: the AppShell top bar already provides
          breadcrumb and search, so this is an in-content header, not a
          second sticky bar. */}
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-[#C2410C]">
          Skills &amp; Interests
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          My Enrollments
        </h1>
        <p className="mt-1 text-sm leading-6 text-slate-500">
          Your courses and learning progress —{" "}
          {activeEnrollments.length} in progress
          {completedEnrollments.length > 0 &&
            ` · ${completedEnrollments.length} completed`}
        </p>
      </div>
        {error && (
          <div className="mb-6 p-3 rounded-xl bg-red-50 border border-red-100 text-sm text-red-600">
            {error}
          </div>
        )}

        {/* Status tabs — pill style with live counts. */}
        <div className="flex gap-2" role="tablist" aria-label="Enrollment status">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "active"}
            onClick={() => setActiveTab("active")}
            className={
              activeTab === "active"
                ? "inline-flex items-center gap-2 rounded-full bg-[#1E293B] px-4 py-2 text-sm font-bold text-white shadow-sm transition-all"
                : "inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-slate-500 transition-all hover:border-[#CBD5E1] hover:text-slate-900"
            }
          >
            In Progress
            <span
              className={
                activeTab === "active"
                  ? "rounded-full bg-[#FF7A00] px-2 py-0.5 text-[11px] font-bold text-[#1E293B]"
                  : "rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-500"
              }
            >
              {activeEnrollments.length}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "completed"}
            onClick={() => setActiveTab("completed")}
            className={
              activeTab === "completed"
                ? "inline-flex items-center gap-2 rounded-full bg-[#1E293B] px-4 py-2 text-sm font-bold text-white shadow-sm transition-all"
                : "inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-slate-500 transition-all hover:border-[#CBD5E1] hover:text-slate-900"
            }
          >
            Completed
            <span
              className={
                activeTab === "completed"
                  ? "rounded-full bg-[#FF7A00] px-2 py-0.5 text-[11px] font-bold text-[#1E293B]"
                  : "rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-500"
              }
            >
              {completedEnrollments.length}
            </span>
          </button>
        </div>

        {enrollments.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-10 w-10" />}
            title="No enrollments yet"
            description="Browse courses and enroll to start learning."
            action={
              <Link
                href={ROUTES.COURSES}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FF7A00] px-5 py-2.5 text-sm font-bold text-[#1E293B] shadow-sm transition-all hover:bg-[#FF8C1A] active:scale-[0.98]"
              >
                Browse Courses
              </Link>
            }
          />
        ) : visibleEnrollments.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-10 w-10" />}
            title={
              activeTab === "active"
                ? "No active enrollments"
                : "No completed courses yet"
            }
            description={
              activeTab === "active"
                ? "You have no courses in progress right now."
                : "Finish a course to see it here with its certificate."
            }
            action={
              <Link
                href={ROUTES.COURSES}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FF7A00] px-5 py-2.5 text-sm font-bold text-[#1E293B] shadow-sm transition-all hover:bg-[#FF8C1A] active:scale-[0.98]"
              >
                Browse Courses
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {visibleEnrollments.map((enrollment) => {
              const course = coursesById.get(enrollment.course_id);
              return (
              <div
                key={enrollment.id}
                className="group overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#FFB366] hover:shadow-md"
              >
                <div className="px-6 py-5">
                  <div className="mb-3 flex items-center justify-between">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${
                        enrollment.status === "completed"
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20"
                          : "bg-[#FFEDD5] text-[#C2410C] ring-1 ring-[#FF7A00]/25"
                      }`}
                    >
                      {enrollment.status === "completed" ? "Completed" : "In progress"}
                    </span>
                    <span className="text-xs font-bold text-slate-500">
                      {enrollment.progress}% complete
                    </span>
                  </div>
                  <h3 className="mb-1 text-base font-bold leading-snug text-slate-900 transition-colors group-hover:text-[#C2410C]">
                    {course?.title || "Course unavailable"}
                  </h3>
                  {(course?.educator_name || course?.institution_name) && (
                    <div className="mb-3 space-y-1 text-xs text-slate-500">
                      {course.educator_name && (
                        <p className="flex items-center gap-1.5">
                          <User className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          {course.educator_name}
                        </p>
                      )}
                      {course.institution_name && (
                        <p className="flex items-center gap-1.5">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          {course.institution_name}
                        </p>
                      )}
                    </div>
                  )}
                  <p className="text-xs text-slate-500 mb-4">
                    Enrolled{" "}
                    <time dateTime={enrollment.enrolled_at}>
                      {new Date(enrollment.enrolled_at).toLocaleDateString()}
                    </time>
                  </p>
                  <ProgressBar
                    progress={enrollment.progress}
                    showLabel
                    className="h-2 mb-3"
                  />

                  {enrollment.status === "active" && (
                    <>
                      <button
                        onClick={() => handleContinueLearning(enrollment)}
                        disabled={continueLoadingId === enrollment.id}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-on-primary rounded-xl font-medium text-sm hover:bg-primary-hover transition-colors mt-3 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Play className="w-4 h-4" />
                        {continueLoadingId === enrollment.id
                          ? "Finding your lesson..."
                          : "Continue Learning"}
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      {continueMessages[enrollment.id]?.kind === "completed" && (
                        <p className="mt-3 text-sm text-slate-600">
                          You&apos;ve completed all lessons —{" "}
                          <Link
                            href={ROUTES.STUDENT_CERTIFICATES}
                            className="font-semibold text-primary-hover hover:underline"
                          >
                            view your certificate
                          </Link>
                          .
                        </p>
                      )}
                      {continueMessages[enrollment.id]?.kind === "none" && (
                        <p className="mt-3 text-sm text-slate-500">
                          No lessons available yet — check back once the
                          instructor adds lessons.
                        </p>
                      )}
                    </>
                  )}

                  {enrollment.status === "completed" && (
                    <Link
                      href={ROUTES.STUDENT_CERTIFICATE(enrollment.id)}
                      className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-white text-slate-700 border border-slate-200 rounded-xl font-medium text-sm hover:bg-slate-50 hover:border-slate-300 transition-colors mt-3 block"
                    >
                      <span className="w-4 h-4" />
                      View Certificate
                    </Link>
                  )}
                </div>
              </div>
              );
            })}
          </div>
        )}
    </div>
  );
}
