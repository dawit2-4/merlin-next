"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  GraduationCap,
  Plus,
  ArrowRight,
  RefreshCw,
  Eye,
} from "lucide-react";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services/courseService";
import { StatusBadge } from "@/features/course/components/StatusBadge";
import { EmptyState } from "@/features/course/components/EmptyState";
import type { Course } from "@/types/course";
import { ROUTES } from "@/constants/routes";
import { DASHBOARD_VIEW_NAV } from "@/config/navigation";
import { useDashboardNav } from "@/components/layout/DashboardNavContext";

export const EducatorDashboardScreen: React.FC = () => {
  const router = useRouter();
  const { user, activeRole, isAuthenticated } = useAuth();

  const [activeTab, setActiveTab] = useState("classes");

  // Publish this screen's navigation to the shared AppShell. The shell
  // renders the sidebar; this screen keeps owning its view state.
  const activeTabLabel =
    DASHBOARD_VIEW_NAV.educator.find((item) => item.key === activeTab)
      ?.label ?? "My Classes";
  useDashboardNav({
    items: DASHBOARD_VIEW_NAV.educator,
    activeKey: activeTab,
    onSelect: (key) => setActiveTab(key),
    title: activeTabLabel,
  });

  // Real educator courses
  const [courses, setCourses] = useState<Course[]>([]);
  const [coursesLoading, setCoursesLoading] = useState<boolean>(false);

  // Fetch the authenticated educator's own courses from the backend.
  // The educator-scoped list returns every status (draft through
  // published); the backend only forces published-only for public,
  // unscoped browsing, so an admin-approved course arrives here with
  // status "published".
  const fetchCourses = useCallback(async () => {
    if (!isAuthenticated || activeRole !== "educator" || !user?.id) return;

    setCoursesLoading(true);
    try {
      const res = await courseService.listCourses({
        educator_id: user.id,
        limit: 100,
      });
      setCourses(res.courses || []);
    } catch (err) {
      console.warn("Could not fetch educator courses:", err);
      setCourses([]);
    } finally {
      setCoursesLoading(false);
    }
  }, [isAuthenticated, activeRole, user?.id]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  // Stats are computed from the real course list only. The two review
  // stages are counted separately — institution approval moves a course
  // from inst_pending_review to pending_review, and that move must be
  // visible here. They used to be summed into one "In Review" card, so
  // an institution approval changed nothing on this screen even though
  // the backend status had changed.
  const stats = useMemo(
    () => ({
      total: courses.length,
      published: courses.filter((c) => c.status === "published").length,
      awaitingInstitution: courses.filter(
        (c) => c.status === "inst_pending_review",
      ).length,
      awaitingPlatform: courses.filter(
        (c) => c.status === "pending_review",
      ).length,
      draft: courses.filter((c) => c.status === "draft").length,
    }),
    [courses],
  );

  // Approval happens in another session (institution / platform admin), so
  // the dashboard must not rely on a single mount-time fetch: refetch when
  // the tab regains focus so a course approved while the educator was away
  // shows up as Published without a manual reload. A full page refresh
  // also re-runs the mount fetch above, so refresh preserves the status.
  useEffect(() => {
    const handleFocus = () => {
      fetchCourses();
    };
    window.addEventListener("focus", handleFocus);
    return () => {
      window.removeEventListener("focus", handleFocus);
    };
  }, [fetchCourses]);

  return (
    <>
      <div className="space-y-6 sm:space-y-7">
          {/* Educator Welcome Banner */}
          <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-xl">
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-blue-300 backdrop-blur-sm mb-3">
                  <GraduationCap className="w-3 h-3 text-blue-300" />
                  Educator Workspace
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Welcome, Instructor!
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  Manage your courses, track student analytics, and review assignments.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <Link
                  href="/select-profile"
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition-all cursor-pointer backdrop-blur-sm"
                >
                  Switch Profile
                </Link>
                <button
                  type="button"
                  onClick={() => router.push(ROUTES.EDUCATOR_COURSE_CREATE)}
                  className="px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-lg shadow-orange-500/30 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Course</span>
                </button>
              </div>
            </div>

            {/* Quick Metrics — real counts from the educator's courses */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mt-6 pt-6 border-t border-white/10">
              <div className="bg-white/5 rounded-2xl p-3 border border-white/10">
                <p className="text-[10px] text-slate-400 font-medium">Courses Published</p>
                <p className="text-base sm:text-lg font-bold text-white mt-0.5">
                  {stats.published} {stats.published === 1 ? "Course" : "Courses"}
                </p>
                <p className="text-[10px] text-emerald-400 mt-0.5">Live for learners</p>
              </div>
              <div className="bg-white/5 rounded-2xl p-3 border border-white/10">
                <p className="text-[10px] text-slate-400 font-medium">Awaiting Institution Review</p>
                <p className="text-base sm:text-lg font-bold text-white mt-0.5">
                  {stats.awaitingInstitution} {stats.awaitingInstitution === 1 ? "Course" : "Courses"}
                </p>
                <p className="text-[10px] text-amber-300 mt-0.5">With your institution</p>
              </div>
              <div className="bg-white/5 rounded-2xl p-3 border border-white/10">
                <p className="text-[10px] text-slate-400 font-medium">Awaiting Platform Approval</p>
                <p className="text-base sm:text-lg font-bold text-white mt-0.5">
                  {stats.awaitingPlatform} {stats.awaitingPlatform === 1 ? "Course" : "Courses"}
                </p>
                <p className="text-[10px] text-amber-300 mt-0.5">With the platform admin</p>
              </div>
              <div className="bg-white/5 rounded-2xl p-3 border border-white/10">
                <p className="text-[10px] text-slate-400 font-medium">Draft Courses</p>
                <p className="text-base sm:text-lg font-bold text-white mt-0.5">
                  {stats.draft} {stats.draft === 1 ? "Course" : "Courses"}
                </p>
                <p className="text-[10px] text-blue-300 mt-0.5">Not yet submitted</p>
              </div>
              <div className="bg-white/5 rounded-2xl p-3 border border-white/10">
                <p className="text-[10px] text-slate-400 font-medium">Total Courses</p>
                <p className="text-base sm:text-lg font-bold text-white mt-0.5">
                  {stats.total} {stats.total === 1 ? "Course" : "Courses"}
                </p>
                <p className="text-[10px] text-emerald-400 mt-0.5">Across all statuses</p>
              </div>
            </div>
          </div>

          {/* Active Classes Grid */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">Your Active Classes</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={fetchCourses}
                  disabled={coursesLoading}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${coursesLoading ? "animate-spin" : ""}`}
                  />
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={() => router.push(ROUTES.EDUCATOR_COURSES)}
                  className="text-xs font-semibold text-primary-hover hover:underline"
                >
                  View all &rarr;
                </button>
              </div>
            </div>

            {coursesLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm animate-pulse">
                    <h3 className="text-base font-bold text-slate-200">Loading course…</h3>
                  </div>
                ))}
              </div>
            ) : courses.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 border border-slate-200/80 shadow-sm text-center">
                <p className="text-slate-500 text-sm">No courses found.</p>
                <p className="text-xs text-slate-400 mt-1">
                  Create your first course to get started.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {courses.map((course) => (
                  <div
                    key={course.id}
                    className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full uppercase tracking-wider">
                        {course.level}
                      </span>
                      <StatusBadge status={course.status} size="sm" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{course.title}</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Created {new Date(course.created_at).toLocaleDateString()}
                    </p>

                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div className="text-xs min-w-0">
                        <span className="text-slate-400">Course ID: </span>
                        <span className="text-slate-800 font-bold text-xs truncate max-w-[120px]">
                          {course.id.slice(0, 8)}…
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <Link
                          href={
                            course.status === "published"
                              ? ROUTES.COURSE_DETAIL(course.id)
                              : ROUTES.COURSE_PREVIEW(course.id)
                          }
                          className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-[#C2410C] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>
                            {course.status === "published"
                              ? "View Course"
                              : "Preview"}
                          </span>
                        </Link>
                        <Link
                          href={ROUTES.EDUCATOR_COURSE_MANAGE(course.id)}
                          className="text-xs font-bold text-primary-hover hover:text-[#E85500] flex items-center gap-1 cursor-pointer"
                        >
                          <span>Manage Class</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Pending Submissions to Grade */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 mb-4">Submissions Ready for Review</h2>
            {/* No submissions endpoint exists yet, so there is no real
                submission data to list here. Show an honest empty state
                instead of invented learners and assignments. */}
            <EmptyState
              title="No submissions to review yet"
              description="Learner submissions will appear here once submissions and grading are available."
              className="py-8"
            />
          </div>
      </div>
    </>
  );
};
