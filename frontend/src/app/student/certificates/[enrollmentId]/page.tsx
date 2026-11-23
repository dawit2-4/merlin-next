"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import { EmptyState, CertificateView } from "@/features/course/components";
import { RequireStudent } from "@/features/course/components/RequireRole";
import type { CourseCertificate, Enrollment } from "@/types/course";
import { ROUTES } from "@/constants/routes";
import Link from "next/link";

interface CertificatePageProps {
  params: { enrollmentId: string };
}

export default function StudentCertificatePage({
  params,
}: CertificatePageProps) {
  const { enrollmentId } = params;
  const { isAuthenticated, activeRole } = useAuth();
  const router = useRouter();
  const [certificate, setCertificate] = useState<CourseCertificate | null>(
    null
  );
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEnrollment = useCallback(async () => {
    try {
      const res = await courseService.getEnrollment(enrollmentId);
      setEnrollment(res);
    } catch (err: any) {
      console.error("Failed to load enrollment:", err);
    }
  }, [enrollmentId]);

  const fetchCertificate = useCallback(async () => {
    try {
      setLoading(true);
      const res = await courseService.getCertificate(enrollmentId);
      setCertificate(res);
    } catch (err: any) {
      setError(err.message || "Failed to load certificate");
    } finally {
      setLoading(false);
    }
  }, [enrollmentId]);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push(ROUTES.LOGIN);
      return;
    }
    if (activeRole !== "student") {
      router.push(ROUTES.DASHBOARD);
      return;
    }
    fetchEnrollment();
    fetchCertificate();
  }, [isAuthenticated, activeRole, router, fetchEnrollment, fetchCertificate]);

  if (!isAuthenticated) return null;
  if (activeRole !== "student") return null;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse h-8 w-32 rounded-full bg-slate-200" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50">
        <header className="bg-white border-b border-slate-200/60 sticky top-0 z-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <h1 className="text-2xl font-bold text-slate-900 font-heading">
              Certificate
            </h1>
          </div>
        </header>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <EmptyState
            icon={<span className="w-12 h-12 text-slate-300">⚠️</span>}
            title="Certificate not found"
            description={error}
            action={
              <Link
                href={ROUTES.STUDENT_CERTIFICATES}
                className="px-4 py-2 rounded-xl bg-[#FF6000] text-white text-xs font-bold hover:bg-[#E85500] transition-colors"
              >
                Back to Certificates
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  if (!certificate || !enrollment) return <EmptyState title="Certificate not found" />;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200/60 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <Link
                href={ROUTES.STUDENT_CERTIFICATES}
                className="text-sm text-slate-500 hover:text-[#FF6000] hover:underline"
              >
                ← My Certificates
              </Link>
              <h1 className="text-2xl font-bold text-slate-900 font-heading mt-1">
                Certificate of Completion
              </h1>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-center">
          <CertificateView
            certificate={{
              ...certificate,
              enrollment: {
                ...enrollment,
                course: { title: "Course" },
              },
            }}
            className="max-w-md"
          />
        </div>
        <div className="mt-8 flex justify-center">
          <Link
            href={ROUTES.STUDENT_CERTIFICATES}
            className="text-sm text-[#FF6000] font-medium hover:underline"
          >
            Back to My Certificates
          </Link>
        </div>
      </div>
    </div>
  );
}
