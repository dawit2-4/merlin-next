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
import { STITCH } from "@/features/course/components/stitch";
import type { Course } from "@/types/course";
import { ROUTES } from "@/constants/routes";
import { DASHBOARD_VIEW_NAV } from "@/config/navigation";
import { useDashboardNav } from "@/components/layout/DashboardNavContext";
import { cn } from "@/utils/cn";

export const EducatorDashboardScreen: React.FC = () => {
  const router = useRouter();
  const { user, activeRole, isAuthenticated } = useAuth();

  const [activeTab, setActiveTab] = useState("classes");

  // Publish this screen's navigation to the shared AppShell. The shell
  // renders the sidebar; this screen keeps owning its view state.
  // "Curriculum & Lessons" is a real route (My Courses, where the
  // curriculum is managed) rather than a second in-screen view — the
  // screen has only one view, the classes grid, so a second tab that
  // only changed the highlight would be a dead tab.
  const activeTabLabel =
    DASHBOARD_VIEW_NAV.educator.find((item) => item.key === activeTab)
      ?.label ?? "My Classes";
  useDashboardNav({
    items: DASHBOARD_VIEW_NAV.educator,
    activeKey: activeTab,
    onSelect: (key) => {
      const item = DASHBOARD_VIEW_NAV.educator.find((i) => i.key === key);
      if (item?.href) {
        router.push(item.href);
        return;
      }
      setActiveTab(key);
    },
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

  const metricCards = [
    {
      label: "Courses Published",
      value: `${stats.published} ${stats.published === 1 ? "Course" : "Courses"}`,
      sub: "Live for learners",
      subClass: "text-[#059669]",
    },
    {
      label: "Awaiting Institution Review",
      value: `${stats.awaitingInstitution} ${stats.awaitingInstitution === 1 ? "Course" : "Courses"}`,
      sub: "With your institution",
      subClass: "text-[#D97706]",
    },
    {
      label: "Awaiting Platform Approval",
      value: `${stats.awaitingPlatform} ${stats.awaitingPlatform === 1 ? "Course" : "Courses"}`,
      sub: "With the platform admin",
      subClass: "text-[#D97706]",
    },
    {
      label: "Draft Courses",
      value: `${stats.draft} ${stats.draft === 1 ? "Course" : "Courses"}`,
      sub: "Not yet submitted",
      subClass: "text-[#4F46E5]",
    },
    {
      label: "Total Courses",
      value: `${stats.total} ${stats.total === 1 ? "Course" : "Courses"}`,
      sub: "Across all statuses",
      subClass: "text-[#059669]",
    },
  ];

  return (
    <>
      <div className="space-y-6 sm:space-y-7">
          {/* Educator Welcome Banner — Stitch light card (screen 1) */}
          <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <span className="mb-3 inline-flex items-center gap-1 rounded-full bg-[#FFF7ED] px-2.5 py-1 text-[11px] font-semibold text-[#C2410C] ring-1 ring-[#FF7A00]/30">
                  <GraduationCap className="h-3 w-3" />
                  Educator Workspace
                </span>
                <h1 className="text-2xl font-bold tracking-tight text-[#1E293B] sm:text-3xl">
                  Welcome, Educator!
                </h1>
                <p className="mt-1 text-xs text-[#475569] sm:text-sm">
                  Manage your courses and track their review progress.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <Link
                  href="/select-profile"
                  className={cn(STITCH.secondary, "px-4 py-2.5 text-xs")}
                >
                  Switch Profile
                </Link>
                <button
                  type="button"
                  onClick={() => router.push(ROUTES.EDUCATOR_COURSE_CREATE)}
                  className={cn(STITCH.primary, "px-4 py-2.5 text-xs")}
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Course</span>
                </button>
              </div>
            </div>

            {/* Quick Metrics — real counts from the educator's courses */}
            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[#E2E8F0] pt-6 sm:grid-cols-3 lg:grid-cols-5">
              {metricCards.map((metric) => (
                <div
                  key={metric.label}
                  className="rounded-[12px] bg-[#F8FAFC] p-3 ring-1 ring-[#E2E8F0]"
                >
                  <p className="text-[10px] font-medium text-[#64748B]">{metric.label}</p>
                  <p className="mt-0.5 text-base font-bold text-[#1E293B] sm:text-lg">
                    {metric.value}
                  </p>
                  <p className={cn("mt-0.5 text-[10px]", metric.subClass)}>{metric.sub}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Active Classes Grid */}
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#1E293B]">Your Active Classes</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={fetchCourses}
                  disabled={coursesLoading}
                  className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#475569] shadow-sm transition-colors hover:bg-[#F8FAFC] hover:text-[#1E293B] disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${coursesLoading ? "animate-spin" : ""}`}
                  />
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={() => router.push(ROUTES.EDUCATOR_COURSES)}
                  className="text-xs font-semibold text-[#C2410C] hover:underline"
                >
                  View all &rarr;
                </button>
              </div>
            </div>

            {coursesLoading ? (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="animate-pulse rounded-[12px] border border-[#E2E8F0] bg-white p-6 shadow-sm">
                    <h3 className="text-base font-bold text-[#E2E8F0]">Loading course…</h3>
                  </div>
                ))}
              </div>
            ) : courses.length === 0 ? (
              <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-12 text-center shadow-sm">
                <p className="text-sm text-[#475569]">No courses found.</p>
                <p className="mt-1 text-xs text-[#64748B]">
                  Create your first course to get started.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {courses.map((course) => (
                  <div
                    key={course.id}
                    className="rounded-[12px] border border-[#E2E8F0] bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <span className="rounded-full bg-[#F8FAFC] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#475569] ring-1 ring-[#E2E8F0]">
                        {course.level}
                      </span>
                      <StatusBadge status={course.status} size="sm" />
                    </div>
                    <h3 className="text-base font-bold text-[#1E293B]">{course.title}</h3>
                    <p className="mt-1 text-xs text-[#64748B]">
                      Created {new Date(course.created_at).toLocaleDateString()}
                    </p>

                    <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#E2E8F0] pt-4">
                      <div className="min-w-0 text-xs">
                        <span className="text-[#64748B]">Course ID: </span>
                        <span className="truncate font-mono text-xs font-bold text-[#1E293B]">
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
                          className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[#475569] hover:text-[#C2410C]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>
                            {course.status === "published"
                              ? "View Course"
                              : "Preview"}
                          </span>
                        </Link>
                        <Link
                          href={ROUTES.EDUCATOR_COURSE_MANAGE(course.id)}
                          className="flex cursor-pointer items-center gap-1 text-xs font-bold text-[#C2410C] hover:underline"
                        >
                          <span>Manage Class</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Pending Submissions to Grade */}
          <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-base font-bold text-[#1E293B]">Submissions Ready for Review</h2>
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
