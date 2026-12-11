"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import { EmptyState, CertificateView } from "@/features/course/components";
import type { CourseCertificate } from "@/types/course";
import { ROUTES } from "@/constants/routes";
import Link from "next/link";
import { Award } from "lucide-react";

export default function StudentCertificatesPage() {
  const { isAuthenticated, activeRole, user } = useAuth();
  const router = useRouter();
  const [certificates, setCertificates] = useState<
    (CourseCertificate & {
      enrollment?: { course?: { title: string } };
    })[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Real learner name from the signed-in learner's profile
  // (authService / AuthContext). Falls back to "Learner" inside
  // CertificateView when no profile name exists.
  const learnerProfile = user?.learner_profile;
  const learnerName = learnerProfile
    ? [learnerProfile.first_name, learnerProfile.last_name]
        .filter(Boolean)
        .join(" ")
    : undefined;

  const fetchCertificates = useCallback(async () => {
    try {
      setLoading(true);
      // List enrollments to find completed ones with certificates
      const enrollments = await courseService.listEnrollments();
      const completed = enrollments.filter(
        (e) => e.status === "completed"
      );
      const certs: (CourseCertificate & {
        enrollment?: { course?: { title: string } };
      })[] = [];
      for (const e of completed) {
        try {
          const res = await courseService.getCertificate(e.id);
          // Attach the real course title so the card never shows the
          // "Course" placeholder; failures keep the fallback.
          let certWithTitle: (typeof certs)[number] = res;
          try {
            const course = await courseService.getCourse(e.course_id);
            certWithTitle = { ...res, enrollment: { course: { title: course.title } } };
          } catch {
            // Title stays unavailable; CertificateView falls back to "Course".
          }
          certs.push(certWithTitle);
        } catch {
          // Certificate may not be issued yet, skip
        }
      }
      setCertificates(certs);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load certificates";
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
    fetchCertificates();
  }, [isAuthenticated, activeRole, router, fetchCertificates]);

  if (!isAuthenticated) return null;
  if (activeRole !== "student") return null;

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
              <div className="mb-4 h-32 rounded-[8px] bg-slate-200" />
              <div className="h-10 rounded-xl bg-slate-200" />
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
          My Certificates
        </h1>
        <p className="mt-1 text-sm leading-6 text-slate-500">
          Your certificates of completion
          {certificates.length > 0 && ` — ${certificates.length} earned`}
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600">
          {error}
        </div>
      )}

        {certificates.length === 0 ? (
          <EmptyState
            icon={<Award className="h-10 w-10" />}
            title="No certificates yet"
            description="Complete courses to earn certificates of completion."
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
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {certificates.map((cert) => (
              <div
                key={cert.id}
                className="group overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#FFB366] hover:shadow-md"
              >
                <CertificateView
                  certificate={cert}
                  learnerName={learnerName}
                  className="h-full"
                />
                <div className="px-6 py-4">
                  <Link
                    href={ROUTES.STUDENT_CERTIFICATE(cert.enrollment_id)}
                    className="block rounded-xl bg-[#FF7A00] px-4 py-2.5 text-center text-sm font-bold text-[#1E293B] shadow-sm transition-all hover:bg-[#FF8C1A] active:scale-[0.98]"
                  >
                    View Certificate
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
    </div>
  );
}
