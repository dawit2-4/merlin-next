"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import { EmptyState, ProgressBar } from "@/features/course/components";
import type { Course, Enrollment } from "@/types/course";
import { ROUTES } from "@/constants/routes";
import Link from "next/link";
import { Play, ArrowRight, Building2, User } from "lucide-react";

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
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="animate-pulse h-8 w-32 rounded-full bg-slate-200" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <header className="bg-white border-b border-[#E2E8F0] sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <h1 className="text-2xl font-bold text-slate-900 font-heading">
            My Enrollments
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Your courses and learning progress
          </p>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="mb-6 p-3 rounded-xl bg-red-50 border border-red-100 text-sm text-red-600">
            {error}
          </div>
        )}

        <div className="border-b border-[#E2E8F0] mb-6">
          <div className="flex gap-8 pb-2" role="tablist" aria-label="Enrollment status">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "active"}
              className={
                activeTab === "active"
                  ? "text-sm font-medium text-primary-hover border-b-2 border-[#FF7A00] pb-2"
                  : "text-sm font-medium text-slate-500 hover:text-slate-900 pb-2 transition-colors"
              }
              onClick={() => setActiveTab("active")}
            >
              Active ({activeEnrollments.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "completed"}
              className={
                activeTab === "completed"
                  ? "text-sm font-medium text-primary-hover border-b-2 border-[#FF7A00] pb-2"
                  : "text-sm font-medium text-slate-500 hover:text-slate-900 pb-2 transition-colors"
              }
              onClick={() => setActiveTab("completed")}
            >
              Completed ({completedEnrollments.length})
            </button>
          </div>
        </div>

        {enrollments.length === 0 ? (
          <EmptyState
            icon={<span className="w-12 h-12 text-slate-300">📚</span>}
            title="No enrollments yet"
            description="Browse courses and enroll to start learning."
            action={
              <Link
                href={ROUTES.COURSES}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-hover transition-colors"
              >
                Browse Courses
              </Link>
            }
          />
        ) : visibleEnrollments.length === 0 ? (
          <EmptyState
            icon={<span className="w-12 h-12 text-slate-300">📚</span>}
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
                className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-hover transition-colors"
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
                className="bg-white rounded-[12px] border border-[#E2E8F0] shadow-sm overflow-hidden hover:shadow-md transition-shadow"
              >
                <div className="px-6 sm:px-8 py-5">
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        enrollment.status === "completed"
                          ? "bg-emerald-50 text-emerald-600"
                          : "bg-blue-50 text-blue-600"
                      }`}
                    >
                      {enrollment.status}
                    </span>
                    <span className="text-xs font-medium text-slate-400">
                      {enrollment.progress}%
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 mb-1">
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
    </div>
  );
}
