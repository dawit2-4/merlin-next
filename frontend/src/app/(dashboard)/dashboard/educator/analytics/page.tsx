import React from "react";
import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { ROUTES } from "@/constants/routes";

/**
 * Honest unavailable-state shell for educator Earnings & Analytics,
 * in the same pattern as the student AcademicUnavailable shells.
 *
 * No earnings or analytics endpoint exists in the backend — a broad
 * search for earning/revenue/payout/analytics across frontend/src and
 * backend/ finds only analytics *permission* rows in the seeder, no
 * route, page, nav item or endpoint — so this page renders a
 * navigation shell + empty state and nothing else. No charts, no
 * numbers, no named metrics or figures, and no buttons that imply an
 * action. The only links are to real routes: back to the educator
 * Overview, and to My Courses, where the real course data lives.
 */
export default function EducatorAnalyticsPage() {
  return (
    <div className="space-y-6 sm:space-y-7">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
          Earnings &amp; Analytics
        </h1>
        <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
          Educator Workspace
        </p>
      </div>

      <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[#FFF7ED] text-[#C2410C] ring-1 ring-[#E2E8F0]">
            <BarChart3 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#1E293B] sm:text-lg">
              Earnings and analytics are not available yet
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-[#64748B]">
              There is no earnings or analytics data to show yet. The
              backend does not provide earnings or analytics for educators
              today, so nothing here is estimated or filled in — this page
              will show your real earnings and course analytics once the
              backend provides them.
            </p>
          </div>
        </div>

        <div className="mt-6 border-t border-[#E2E8F0] pt-5">
          <h3 className="text-sm font-bold text-[#1E293B]">
            What will appear here
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-[#64748B]">
            Once the backend provides it, this page will show the earnings
            and analytics for your courses — drawn from the same real course
            and enrollment data you already see in My Courses. Until then,
            your course statuses, review progress and readiness checks on
            the Overview and My Courses pages are the up-to-date picture.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-[#E2E8F0] pt-5">
          <Link
            href={ROUTES.EDUCATOR_COURSES}
            className="text-sm font-bold text-[#C2410C] underline underline-offset-2 hover:text-[#C2410C]"
          >
            View your courses
          </Link>
          <Link
            href={ROUTES.DASHBOARD_EDUCATOR}
            className="text-sm font-bold text-[#475569] hover:text-[#1E293B]"
          >
            &larr; Back to Overview
          </Link>
        </div>
      </div>
    </div>
  );
}
