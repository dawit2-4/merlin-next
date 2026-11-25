"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import { EmptyState, CertificateView, EnrollmentCard } from "@/features/course/components";
import { RequireStudent } from "@/features/course/components/RequireRole";
import type { CourseCertificate } from "@/types/course";
import { ROUTES } from "@/constants/routes";
import Link from "next/link";

export default function StudentCertificatesPage() {
  const { isAuthenticated, activeRole } = useAuth();
  const router = useRouter();
  const [certificates, setCertificates] = useState<CourseCertificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCertificates = useCallback(async () => {
    try {
      setLoading(true);
      // List enrollments to find completed ones with certificates
      const enrollments = await courseService.listEnrollments();
      const completed = enrollments.filter(
        (e) => e.status === "completed"
      );
      const certs: CourseCertificate[] = [];
      for (const e of completed) {
        try {
          const res = await courseService.getCertificate(e.id);
          certs.push(res);
        } catch {
          // Certificate may not be issued yet, skip
        }
      }
      setCertificates(certs);
    } catch (err: any) {
      setError(err.message || "Failed to load certificates");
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
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse h-8 w-32 rounded-full bg-slate-200" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200/60 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <h1 className="text-2xl font-bold text-slate-900 font-heading">
            My Certificates
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Your certificates of completion
          </p>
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
            icon={<span className="w-12 h-12 text-slate-300">🏆</span>}
            title="No certificates yet"
            description="Complete courses to earn certificates of completion."
            action={
              <Link
                href={ROUTES.COURSES}
                className="px-4 py-2 rounded-xl bg-[#FF6000] text-white text-xs font-bold hover:bg-[#E85500] transition-colors"
              >
                Browse Courses
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {certificates.map((cert) => (
              <div
                key={cert.id}
                className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden"
              >
                <CertificateView certificate={cert} className="h-full" />
                <div className="px-6 sm:px-8 py-4">
                  <Link
                    href={ROUTES.STUDENT_CERTIFICATE(cert.enrollment_id)}
                    className="px-4 py-2 rounded-xl bg-[#FF6000] hover:bg-[#E85500] text-white text-xs font-bold text-center block transition-all active:scale-[0.98]"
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
