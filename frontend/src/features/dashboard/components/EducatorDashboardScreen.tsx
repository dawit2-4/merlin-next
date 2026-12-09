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
  CheckCircle2,
  Clock,
  FileText,
  Layers,
  BookOpen,
} from "lucide-react";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services/courseService";
import { StatusBadge } from "@/features/course/components/StatusBadge";
import { EmptyState } from "@/features/course/components/EmptyState";
import { STITCH } from "@/features/course/components/stitch";
import { formatPrice } from "@/utils/formatters";
import type { Course } from "@/types/course";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/utils/cn";

export const EducatorDashboardScreen: React.FC = () => {
  const router = useRouter();
  const { user, activeRole, isAuthenticated } = useAuth();

  // Navigation is NOT registered here: the educator sidebar is the single
  // route nav in ROLE_ROUTE_NAV.educator (config/navigation.ts), rendered
  // by the AppShell on every educator page. Registering the old two-item
  // in-screen nav ("My Classes" / "Curriculum & Lessons") made the
  // sidebar contents change by page; with no registration the shell
  // always falls back to the unified route nav.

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
      value: stats.published,
      sub: "Live for learners",
      icon: CheckCircle2,
      chip: "bg-[#059669]/10 text-[#059669]",
      href: null as string | null,
    },
    {
      label: "Awaiting Institution Review",
      value: stats.awaitingInstitution,
      sub: "With your institution",
      icon: Clock,
      chip: "bg-[#D97706]/10 text-[#D97706]",
      href: ROUTES.EDUCATOR_COURSES,
    },
    {
      label: "Awaiting Platform Approval",
      value: stats.awaitingPlatform,
      sub: "With the platform admin",
      icon: Clock,
      chip: "bg-[#D97706]/10 text-[#D97706]",
      href: ROUTES.EDUCATOR_COURSES,
    },
    {
      label: "Draft Courses",
      value: stats.draft,
      sub: "Not yet submitted",
      icon: FileText,
      chip: "bg-[#4F46E5]/10 text-[#4F46E5]",
      href: null as string | null,
    },
    {
      label: "Total Courses",
      value: stats.total,
      sub: "Across all statuses",
      icon: Layers,
      chip: "bg-[#FF7A00]/10 text-[#C2410C]",
      href: ROUTES.EDUCATOR_COURSES,
    },
  ];

  // Greeting uses the educator's real display name, never a placeholder.
  const displayName =
    user?.educator_profile?.display_name ||
    user?.learner_profile?.first_name ||
    user?.email?.split("@")[0] ||
    "Educator";

  // Honest cover band for course cards: there is no cover-image URL in
  // the API (only POST /courses/:id/cover + storage metadata), so cards
  // use the same deterministic soft-tint treatment as CourseCard's
  // placeholder — a tint picked from the course title, never a fake
  // image and never a stock photo pretending to be the course cover.
  const coverThemes = [
    "from-orange-500/25 via-orange-400/10 to-amber-500/25",
    "from-blue-500/25 via-blue-400/10 to-cyan-500/25",
    "from-emerald-500/25 via-emerald-400/10 to-teal-500/25",
    "from-purple-500/25 via-purple-400/10 to-violet-500/25",
    "from-rose-500/25 via-rose-400/10 to-pink-500/25",
    "from-indigo-500/25 via-indigo-400/10 to-blue-500/25",
  ];
  const coverThemeFor = (title: string) => {
    const seed = title ? title.charCodeAt(0) : 0;
    return coverThemes[seed % coverThemes.length];
  };

  return (
    <>
      <div className="space-y-6 sm:space-y-7">
          {/* Educator Welcome Banner — Stitch light card (screen 1) */}
          <div className="relative overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-8">
            <div className="absolute inset-y-0 left-0 w-1 bg-[#FF7A00]" aria-hidden="true" />
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <span className="mb-3 inline-flex items-center gap-1 rounded-full bg-[#FFF7ED] px-2.5 py-1 text-[11px] font-semibold text-[#C2410C] ring-1 ring-[#FF7A00]/30">
                  <GraduationCap className="h-3 w-3" />
                  Educator Workspace
                </span>
                <h1 className="text-2xl font-bold tracking-tight text-[#1E293B] sm:text-3xl">
                  Welcome, {displayName}!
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
          </div>

          {/* Quick Metrics — real counts from the educator's courses.
              The two review-stage cards link to My Courses, where the
              educator can see exactly which courses are waiting. */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {metricCards.map((metric) => {
              const Icon = metric.icon;
              const card = (
                <div
                  className={cn(
                    "h-full rounded-[12px] border border-[#E2E8F0] bg-white p-4 shadow-sm transition-all",
                    metric.href && "hover:-translate-y-0.5 hover:border-[#FF7A00]/40 hover:shadow-md",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-[10px]",
                        metric.chip,
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-2xl font-bold tracking-tight text-[#1E293B]">
                      {metric.value}
                    </span>
                  </div>
                  <p className="mt-3 text-xs font-bold leading-tight text-[#1E293B]">
                    {metric.label}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#64748B]">{metric.sub}</p>
                </div>
              );
              return metric.href ? (
                <Link key={metric.label} href={metric.href} aria-label={`${metric.label}: ${metric.value}`}>
                  {card}
                </Link>
              ) : (
                <div key={metric.label}>{card}</div>
              );
            })}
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
                  <div key={i} className="animate-pulse overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-white shadow-sm">
                    <div className="h-28 bg-[#E2E8F0]/60" />
                    <div className="space-y-3 p-5">
                      <div className="h-4 w-3/4 rounded bg-[#E2E8F0]" />
                      <div className="h-3 w-full rounded bg-[#F1F5F9]" />
                      <div className="h-3 w-1/2 rounded bg-[#F1F5F9]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : courses.length === 0 ? (
              <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-12 text-center shadow-sm">
                <p className="text-sm font-semibold text-[#1E293B]">No courses yet</p>
                <p className="mt-1 text-xs text-[#64748B]">
                  Create your first course to get started.
                </p>
                <Link
                  href={ROUTES.EDUCATOR_COURSE_CREATE}
                  className={cn(STITCH.primary, "mt-5")}
                >
                  <Plus className="h-4 w-4" />
                  Create Course
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {courses.map((course) => (
                  <div
                    key={course.id}
                    className="group overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
                  >
                    {/* Cover band — deterministic tint placeholder (no cover
                        URL exists in the API); status + price overlaid. */}
                    <div
                      className={cn(
                        "relative flex h-28 items-center justify-center bg-gradient-to-br",
                        coverThemeFor(course.title),
                      )}
                    >
                      <BookOpen className="h-10 w-10 text-white/70" aria-hidden="true" />
                      <div className="absolute left-3 top-3">
                        <StatusBadge status={course.status} size="sm" />
                      </div>
                      <span className="absolute bottom-3 right-3 inline-flex items-center rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-slate-900 shadow-sm">
                        {formatPrice(course.price, course.currency)}
                      </span>
                    </div>
                    <div className="p-5">
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-[#F8FAFC] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#475569] ring-1 ring-[#E2E8F0]">
                          {course.level}
                        </span>
                        <span className="text-xs text-[#64748B]">
                          Created {new Date(course.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <h3 className="mt-2 line-clamp-1 text-base font-bold text-[#1E293B]">
                        {course.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 min-h-[2.25rem] text-sm leading-6 text-[#475569]">
                        {course.short_description || course.description || "No description provided."}
                      </p>

                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E2E8F0] pt-4">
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
