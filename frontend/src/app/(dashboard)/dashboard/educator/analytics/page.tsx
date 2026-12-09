"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  RefreshCw,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";

import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import { StatusBadge } from "@/features/course/components/StatusBadge";
import { EmptyState } from "@/features/course/components/EmptyState";
import { STITCH, StitchStatCard } from "@/features/course/components/stitch";
import type {
  CourseStatus,
  EducatorAnalytics,
} from "@/types/course";
import { ROUTES } from "@/constants/routes";
import { formatPrice } from "@/utils/formatters";
import { cn } from "@/utils/cn";

/**
 * Educator Earnings & Analytics.
 *
 * Every number on this page is a real aggregate from GET
 * /api/v1/educator/analytics — enrollments on courses the signed-in
 * educator owns. There is deliberately NO revenue section with figures:
 * no payment provider is integrated, so no money has ever changed hands
 * and any "earnings" number would be fabricated. The earnings card says
 * so plainly instead of showing fake financials.
 */
export default function EducatorAnalyticsPage() {
  const { isAuthenticated, activeRole } = useAuth();
  const router = useRouter();

  const [analytics, setAnalytics] = useState<EducatorAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setAnalytics(await courseService.getMyAnalytics());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load analytics. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push(ROUTES.LOGIN);
      return;
    }
    if (activeRole !== "educator") {
      router.push(ROUTES.DASHBOARD);
      return;
    }
    load();
  }, [isAuthenticated, activeRole, router, load]);

  const trendMax = useMemo(
    () =>
      Math.max(
        1,
        ...(analytics?.enrollment_trend.map((p) => p.enrollments) ?? [0]),
      ),
    [analytics],
  );

  const trendTotal = useMemo(
    () =>
      (analytics?.enrollment_trend ?? []).reduce(
        (sum, p) => sum + p.enrollments,
        0,
      ),
    [analytics],
  );

  if (!isAuthenticated || activeRole !== "educator") return null;

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className={cn(STITCH.eyebrow, "mb-1 flex items-center gap-2")}>
            <BarChart3 className="h-3.5 w-3.5" />
            AdadiNEXT · Educator Suite
          </p>
          <h1 className={STITCH.h1}>Earnings &amp; Analytics</h1>
          <p className="mt-1 text-sm leading-6 text-[#475569]">
            Enrollment and learner activity across your courses — real numbers
            from your catalogue.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className={STITCH.secondary}
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            Refresh
          </button>
          <Link href={ROUTES.EDUCATOR_COURSES} className={STITCH.primary}>
            <BookOpen className="h-4 w-4" />
            My Courses
          </Link>
        </div>
      </div>

      {loading && !analytics ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-[12px] border border-[#E2E8F0] bg-white"
            />
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col items-center gap-3 rounded-[12px] border border-[#DC2626]/25 bg-white p-8 text-center"
        >
          <p className="text-sm font-semibold text-[#1E293B]">
            Could not load analytics
          </p>
          <p className="text-sm text-[#475569]">{error}</p>
          <button type="button" onClick={load} className={STITCH.secondary}>
            <RefreshCw className="h-4 w-4" />
            Try again
          </button>
        </div>
      ) : analytics && analytics.total_courses === 0 ? (
        <EmptyState
          variant="create"
          title="No courses yet"
          description="Once you create your first course, enrollments, learners and weekly trends will show up here."
          action={
            <Link href={ROUTES.EDUCATOR_COURSE_CREATE} className={STITCH.primary}>
              <BookOpen className="h-4 w-4" />
              Create your first course
            </Link>
          }
        />
      ) : analytics ? (
        <>
          {/* Headline metrics — real enrollment counts only */}
          <section
            aria-label="Overview"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <StitchStatCard
              label="Total courses"
              value={analytics.total_courses}
              sub={`${analytics.published_courses} published · ${analytics.draft_courses} draft`}
              icon={<BookOpen className="h-4 w-4" />}
            />
            <StitchStatCard
              label="Active enrollments"
              value={analytics.active_enrollments}
              sub="Learners currently enrolled"
              icon={<Users className="h-4 w-4" />}
              accent="bg-[#EEF2FF] text-[#4F46E5]"
            />
            <StitchStatCard
              label="Completed"
              value={analytics.completed_enrollments}
              sub="Enrollments finished"
              icon={<CheckCircle2 className="h-4 w-4" />}
              accent="bg-[#059669]/10 text-[#059669]"
            />
            <StitchStatCard
              label="Unique learners"
              value={analytics.unique_learners}
              sub="Distinct learners across your courses"
              icon={<GraduationCap className="h-4 w-4" />}
              accent="bg-[#FFF7ED] text-[#C2410C]"
            />
          </section>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            {/* Enrollment trend */}
            <section
              aria-label="Enrollment trend"
              className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-sm xl:col-span-2"
            >
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <h2 className={STITCH.h3}>Enrollment trend</h2>
                <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-[#F8FAFC] px-2.5 py-1 text-xs font-bold text-[#475569] ring-1 ring-[#E2E8F0]">
                  <TrendingUp className="h-3.5 w-3.5 text-[#C2410C]" />
                  {trendTotal} in the last 12 weeks
                </span>
              </div>
              <div className="flex h-44 items-end gap-1.5 sm:gap-2">
                {analytics.enrollment_trend.map((point) => {
                  const pct =
                    trendMax > 0
                      ? Math.max(4, Math.round((point.enrollments / trendMax) * 100))
                      : 4;
                  return (
                    <div
                      key={point.week_start}
                      className="group flex min-w-0 flex-1 flex-col items-center gap-1.5"
                      title={`${point.week_start}: ${point.enrollments} enrollment${point.enrollments !== 1 ? "s" : ""}`}
                    >
                      <span className="text-[10px] font-bold text-[#64748B] opacity-0 transition-opacity group-hover:opacity-100">
                        {point.enrollments}
                      </span>
                      <div
                        className={cn(
                          "w-full rounded-t-[6px] transition-all",
                          point.enrollments > 0
                            ? "bg-[#FF7A00] group-hover:bg-[#C2410C]"
                            : "bg-[#E2E8F0]",
                        )}
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex justify-between text-[10px] font-semibold text-[#64748B]">
                <span>{analytics.enrollment_trend[0]?.week_start}</span>
                <span>Weekly enrollments</span>
                <span>
                  {analytics.enrollment_trend[
                    analytics.enrollment_trend.length - 1
                  ]?.week_start}
                </span>
              </div>
            </section>

            {/* Earnings — honest state, no fabricated figures */}
            <section
              aria-label="Earnings"
              className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-sm"
            >
              <div className="mb-3 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#FFF7ED] text-[#C2410C]">
                  <Wallet className="h-4 w-4" />
                </span>
                <h2 className={STITCH.h3}>Earnings</h2>
              </div>
              <div className="rounded-[10px] border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <p className="text-sm font-semibold text-[#1E293B]">
                  Payments aren&apos;t live yet
                </p>
                <p className="mt-1.5 text-sm leading-6 text-[#475569]">
                  AdadiNEXT has not integrated a payment provider, so no
                  payments have been taken and there are no earnings,
                  balances, or sales to report. This section will show real
                  figures once payments launch — nothing here is estimated.
                </p>
              </div>
              <p className="mt-3 text-xs leading-5 text-[#64748B]">
                Course prices are set per course and stored in the currency
                you chose — see each course below.
              </p>
            </section>
          </div>

          {/* Per-course breakdown */}
          <section
            aria-label="Per-course analytics"
            className="overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-white shadow-sm"
          >
            <div className="flex flex-wrap items-center gap-3 border-b border-[#E2E8F0] px-5 py-4">
              <h2 className={STITCH.h3}>By course</h2>
              <span className="ml-auto text-xs font-semibold text-[#64748B]">
                {analytics.courses.length} course
                {analytics.courses.length !== 1 ? "s" : ""}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-left text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                    <th className="px-5 py-3">Course</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Price</th>
                    <th className="px-5 py-3 text-right">Active</th>
                    <th className="px-5 py-3 text-right">Completed</th>
                    <th className="px-5 py-3 text-right">Withdrawn</th>
                    <th className="px-5 py-3 text-right">Total</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {analytics.courses.map((course) => (
                    <tr
                      key={course.course_id}
                      className="border-b border-[#E2E8F0] last:border-0 hover:bg-[#F8FAFC]/60"
                    >
                      <td className="max-w-[280px] px-5 py-3.5">
                        <p className="truncate font-semibold text-[#1E293B]">
                          {course.title}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge
                          status={course.status as CourseStatus}
                          size="sm"
                        />
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-[#1E293B]">
                        {formatPrice(course.price ?? 0, course.currency || "USD")}
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-[#1E293B]">
                        {course.active_enrollments}
                      </td>
                      <td className="px-5 py-3.5 text-right text-[#475569]">
                        {course.completed_enrollments}
                      </td>
                      <td className="px-5 py-3.5 text-right text-[#475569]">
                        {course.withdrawn_enrollments}
                      </td>
                      <td className="px-5 py-3.5 text-right font-bold text-[#1E293B]">
                        {course.total_enrollments}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          href={ROUTES.EDUCATOR_COURSE_MANAGE(course.course_id)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#C2410C] hover:underline"
                        >
                          Manage
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
