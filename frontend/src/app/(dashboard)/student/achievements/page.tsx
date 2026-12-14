"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Award, BookOpen, CheckCircle2, Trophy } from "lucide-react";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import { EmptyState } from "@/features/course/components";
import type {
  CourseCertificate,
  EnrollmentProgressSummary,
} from "@/types/course";
import { ROUTES } from "@/constants/routes";
import { formatDate } from "@/utils/formatters";
import { useTranslation } from "@/i18n/LanguageContext";

interface EarnedCertificate {
  certificate: CourseCertificate;
  enrollmentId: string;
  courseTitle: string;
}

/**
 * Achievements — what the learner has actually earned: completed
 * courses and issued certificates, from real enrollment/certificate
 * data only. There are no badges or competitions in the platform yet,
 * so none are shown or implied.
 */
export default function StudentAchievementsPage() {
  const { isAuthenticated, activeRole } = useAuth();
  const { t } = useTranslation();
  const router = useRouter();
  const [completed, setCompleted] = useState<EnrollmentProgressSummary[]>([]);
  const [certificates, setCertificates] = useState<EarnedCertificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAchievements = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const summaries = await courseService.listEnrollmentProgress();
      const done = (summaries || []).filter((s) => s.status === "completed");
      setCompleted(done);

      // Certificates are issued per enrollment; a completed course may
      // not have one yet — that is shown honestly, not skipped silently
      // in the completed list above.
      const certs: EarnedCertificate[] = [];
      for (const s of done) {
        try {
          const certificate = await courseService.getCertificate(
            s.enrollment_id,
          );
          certs.push({
            certificate,
            enrollmentId: s.enrollment_id,
            courseTitle: s.course_title,
          });
        } catch {
          // No certificate issued for this completion yet.
        }
      }
      setCertificates(certs);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t("achievements.loadError"),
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
    fetchAchievements();
  }, [isAuthenticated, activeRole, router, fetchAchievements]);

  if (!isAuthenticated) return null;
  if (activeRole !== "student") return null;

  const certificateByEnrollment = new Map(
    certificates.map((c) => [c.enrollmentId, c]),
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-[#C2410C]">{t("nav.skillsInterests")}</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{t("nav.achievements")}</h1>
        <p className="mt-1 text-sm leading-6 text-slate-500">{t("achievements.subtitle")}</p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600">
          {error}{" "}
          <button
            type="button"
            onClick={fetchAchievements}
            className="font-bold underline"
          >{t("common.tryAgain")}</button>
        </div>
      )}

      {loading ? (
        <div className="space-y-4" aria-label={t("achievements.loading")}>
          <div className="h-28 animate-pulse rounded-[12px] bg-slate-200" />
          {[0, 1].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-[12px] border border-[#E2E8F0] bg-white"
            />
          ))}
        </div>
      ) : completed.length === 0 && !error ? (
        <EmptyState
          icon={<Trophy className="h-10 w-10" />}
          title={t("achievements.emptyTitle")}
          description={t("achievements.emptyBody")}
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
          <section className="grid grid-cols-2 gap-4">
            <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-sm">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#64748B]">
                <CheckCircle2 size={14} className="text-[#059669]" />{" "}
                {t("achievements.coursesCompleted")}
              </p>
              <p className="mt-1 text-[28px] leading-[36px] font-bold text-[#1E293B]">
                {completed.length}
              </p>
            </div>
            <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-sm">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#64748B]">
                <Award size={14} className="text-[#C2410C]" />{" "}
                {t("achievements.certificatesEarned")}
              </p>
              <p className="mt-1 text-[28px] leading-[36px] font-bold text-[#1E293B]">
                {certificates.length}
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-lg font-bold text-[#1E293B]">{t("achievements.completedCourses")}</h2>
            <ul className="mt-3 space-y-3">
              {completed.map((s) => {
                const earned = certificateByEnrollment.get(s.enrollment_id);
                return (
                  <li
                    key={s.enrollment_id}
                    className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-sm transition-shadow hover:shadow"
                  >
                    <div className="flex flex-wrap items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#D1FAE5] text-[#047857]">
                        <Trophy size={18} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={ROUTES.COURSE_DETAIL(s.course_id)}
                          className="text-base font-bold text-[#1E293B] hover:text-[#C2410C] hover:underline"
                        >
                          {s.course_title || t("common.course")}
                        </Link>
                        <p className="mt-0.5 text-xs text-[#64748B]">
                          {s.completed_at
                            ? t("students.completedOn", { date: formatDate(s.completed_at) })
                            : t("status.completed")}
                          {s.total_lessons > 0
                            ? ` · ${t("achievements.lessonsCount", { count: s.total_lessons })}`
                            : ""}
                        </p>
                        {earned ? (
                          <p className="mt-1 text-xs font-semibold text-[#047857]">
                            {t("achievements.certificateIssued", {
                              number: earned.certificate.certificate_number,
                              date: formatDate(earned.certificate.issued_at),
                            })}
                          </p>
                        ) : (
                          <p className="mt-1 text-xs text-[#64748B]">{t("achievements.certificateNotIssued")}</p>
                        )}
                      </div>
                      {earned && (
                        <Link
                          href={ROUTES.STUDENT_CERTIFICATE(s.enrollment_id)}
                          className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#FF7A00] px-3.5 py-2 text-sm font-bold text-[#1E293B] transition-colors hover:bg-[#FF8C1A]"
                        >
                          <Award size={14} />{t("progress.viewCertificate")}</Link>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
