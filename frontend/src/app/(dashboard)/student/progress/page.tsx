"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BarChart3, BookOpen, CheckCircle2, Play } from "lucide-react";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import { EmptyState, ProgressBar } from "@/features/course/components";
import { summarizeLearnerProgress } from "@/features/course/learnerProgress";
import type { EnrollmentProgressSummary } from "@/types/course";
import { ROUTES } from "@/constants/routes";
import { formatDate } from "@/utils/formatters";
import { cn } from "@/utils/cn";
import { useTranslation } from "@/i18n/LanguageContext";

/**
 * My Progress — Skills & Interests completion per course plus an overall
 * summary, from GET /enrollments/progress (course titles + version-pinned
 * lesson counts + persisted percent). No invented figures: every number
 * comes from the learner's real enrollments.
 */
export default function StudentProgressPage() {
  const { isAuthenticated, activeRole } = useAuth();
  const { t } = useTranslation();
  const router = useRouter();
  const [summaries, setSummaries] = useState<EnrollmentProgressSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProgress = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await courseService.listEnrollmentProgress();
      setSummaries(res || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t("progress.loadError"),
      );
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push(ROUTES.LOGIN);
      return;
    }
    if (activeRole !== "student") {
      router.push(ROUTES.DASHBOARD);
      return;
    }
    fetchProgress();
  }, [isAuthenticated, activeRole, router, fetchProgress]);

  const overall = useMemo(
    () => summarizeLearnerProgress(summaries),
    [summaries],
  );
  const active = summaries.filter((s) => s.status === "active");
  const completed = summaries.filter((s) => s.status === "completed");
  const withdrawn = summaries.filter((s) => s.status === "withdrawn");

  if (!isAuthenticated) return null;
  if (activeRole !== "student") return null;

  const renderCourse = (s: EnrollmentProgressSummary) => (
    <li
      key={s.enrollment_id}
      className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-sm transition-shadow hover:shadow"
    >
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <Link
            href={ROUTES.COURSE_DETAIL(s.course_id)}
            className="text-base font-bold text-[#1E293B] hover:text-[#C2410C] hover:underline"
          >
            {s.course_title || t("common.course")}
          </Link>
          <p className="mt-0.5 text-xs text-[#64748B]">
            {t("students.enrolledOn", { date: formatDate(s.enrolled_at) })}
            {s.completed_at
              ? ` · ${t("students.completedOn", { date: formatDate(s.completed_at) })}`
              : ""}
          </p>
        </div>
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide",
            s.status === "completed" && "bg-[#D1FAE5] text-[#047857]",
            s.status === "active" && "bg-[#EEF2FF] text-[#4F46E5]",
            s.status !== "completed" &&
              s.status !== "active" &&
              "bg-[#F1F5F9] text-[#64748B]",
          )}
        >
          {s.status === "active" ? t("status.inProgress") : s.status === "completed" ? t("status.completed") : t("status.withdrawn")}
        </span>
      </div>
      <div className="mt-4">
        <ProgressBar progress={s.progress} size="md" />
        <p className="mt-1.5 text-xs font-semibold text-[#475569]">
          {s.total_lessons > 0
            ? t("progress.lessonsCompleted", { done: s.completed_lessons, total: s.total_lessons })
            : t("progress.noLessons")}
        </p>
      </div>
      {s.status === "active" && (
        <Link
          href={ROUTES.STUDENT_CONTINUE_LEARNING}
          className="mt-4 inline-flex items-center gap-1.5 rounded-[8px] bg-[#FF7A00] px-3.5 py-2 text-sm font-bold text-[#1E293B] transition-colors hover:bg-[#FF8C1A]"
        >
          <Play size={14} />{t("nav.continueLearning")}</Link>
      )}
      {s.status === "completed" && (
        <Link
          href={ROUTES.STUDENT_CERTIFICATE(s.enrollment_id)}
          className="mt-4 inline-flex items-center gap-1.5 rounded-[8px] border border-[#E2E8F0] px-3.5 py-2 text-sm font-bold text-[#1E293B] transition-colors hover:bg-[#F8FAFC]"
        >
          <CheckCircle2 size={14} className="text-[#059669]" />{t("progress.viewCertificate")}</Link>
      )}
    </li>
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-[#C2410C]">{t("nav.skillsInterests")}</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{t("nav.myProgress")}</h1>
        <p className="mt-1 text-sm leading-6 text-slate-500">{t("progress.subtitle")}</p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600">
          {error}{" "}
          <button
            type="button"
            onClick={fetchProgress}
            className="font-bold underline"
          >{t("common.tryAgain")}</button>
        </div>
      )}

      {loading ? (
        <div className="space-y-4" aria-label={t("progress.loading")}>
          <div className="h-28 animate-pulse rounded-[12px] bg-slate-200" />
          {[0, 1].map((i) => (
            <div
              key={i}
              className="h-36 animate-pulse rounded-[12px] border border-[#E2E8F0] bg-white"
            />
          ))}
        </div>
      ) : summaries.length === 0 && !error ? (
        <EmptyState
          icon={<BarChart3 className="h-10 w-10" />}
          title={t("progress.emptyTitle")}
          description={t("progress.emptyBody")}
          action={
            <Link
              href={ROUTES.COURSES}
              className="inline-flex items-center gap-2 rounded-xl bg-[#FF7A00] px-5 py-2.5 text-sm font-bold text-[#1E293B] shadow-sm transition-all hover:bg-[#FF8C1A] active:scale-[0.98]"
            >
              <BookOpen size={16} />{t("common.exploreCourses")}</Link>
          }
        />
      ) : (
        <>
          {/* Overall summary — real totals across active + completed
              enrollments; withdrawn history is excluded. */}
          <section className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">{t("progress.overall")}</p>
                <p className="mt-1 text-[28px] leading-[36px] font-bold text-[#1E293B]">
                  {overall.overallPercent}%
                </p>
                <p className="text-xs text-[#64748B]">
                  {t("progress.lessonsOf", { done: overall.completedLessons, total: overall.totalLessons })}
                </p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">{t("status.inProgress")}</p>
                <p className="mt-1 text-[28px] leading-[36px] font-bold text-[#1E293B]">
                  {overall.activeCount}
                </p>
                <p className="text-xs text-[#64748B]">{t("progress.courses")}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">{t("status.completed")}</p>
                <p className="mt-1 text-[28px] leading-[36px] font-bold text-[#1E293B]">
                  {overall.completedCount}
                </p>
                <p className="text-xs text-[#64748B]">{t("progress.courses")}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">{t("progress.lessonsDone")}</p>
                <p className="mt-1 text-[28px] leading-[36px] font-bold text-[#1E293B]">
                  {overall.completedLessons}
                </p>
                <p className="text-xs text-[#64748B]">
                  {t("progress.ofTotal", { total: overall.totalLessons })}
                </p>
              </div>
            </div>
            <div className="mt-5">
              <ProgressBar progress={overall.overallPercent} size="lg" />
            </div>
          </section>

          {active.length > 0 && (
            <section>
              <h2 className="text-lg font-bold text-[#1E293B]">{t("status.inProgress")}</h2>
              <ul className="mt-3 space-y-3">{active.map(renderCourse)}</ul>
            </section>
          )}
          {completed.length > 0 && (
            <section>
              <h2 className="text-lg font-bold text-[#1E293B]">{t("status.completed")}</h2>
              <ul className="mt-3 space-y-3">{completed.map(renderCourse)}</ul>
            </section>
          )}
          {withdrawn.length > 0 && (
            <section>
              <h2 className="text-lg font-bold text-[#1E293B]">{t("status.withdrawn")}</h2>
              <ul className="mt-3 space-y-3">{withdrawn.map(renderCourse)}</ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
