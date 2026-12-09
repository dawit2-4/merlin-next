"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import { EmptyState, CertificateView } from "@/features/course/components";
import type { CourseCertificate } from "@/types/course";
import { ROUTES } from "@/constants/routes";
import Link from "next/link";
import { ArrowRight, Award } from "lucide-react";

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
      <div className="min-h-screen bg-[#F8FAFC]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="animate-pulse overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-white"
              >
                <div className="h-40 bg-slate-100" />
                <div className="space-y-3 px-5 py-4">
                  <div className="h-4 w-2/3 rounded bg-slate-100" />
                  <div className="h-3 w-1/3 rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <header className="sticky top-0 z-20 border-b border-[#E2E8F0] bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#FEF3C7] ring-1 ring-[#D97706]/25">
            <Award className="h-5 w-5 text-[#D97706]" />
          </span>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#D97706]">
              Learner Workspace
            </p>
            <h1 className="text-xl font-bold tracking-tight text-[#1E293B] sm:text-2xl">
              My Certificates
            </h1>
            <p className="text-sm text-[#64748B]">
              Your certificates of completion
            </p>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="mb-6 p-3 rounded-xl bg-red-50 border border-red-100 text-sm text-red-600">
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
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#FF7A00] text-[#1E293B] text-sm font-bold hover:bg-[#FF8C1A] transition-colors"
              >
                Browse Courses
                <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {certificates.map((cert) => (
              <div
                key={cert.id}
                className="bg-white rounded-[12px] border border-[#E2E8F0] shadow-sm overflow-hidden"
              >
                <CertificateView
                  certificate={cert}
                  learnerName={learnerName}
                  className="h-full"
                />
                <div className="px-6 sm:px-8 py-4">
                  <Link
                    href={ROUTES.STUDENT_CERTIFICATE(cert.enrollment_id)}
                    className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold text-center block transition-all active:scale-[0.98]"
                  >
                    View Certificate
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
