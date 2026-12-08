"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import { EmptyState, CertificateView } from "@/features/course/components";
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
  const { isAuthenticated, activeRole, user } = useAuth();
  const router = useRouter();
  const [certificate, setCertificate] = useState<CourseCertificate | null>(
    null
  );
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  // Real course title for the certificate. null = the title could not be
  // loaded (shown honestly as "Course unavailable" by the caller below).
  const [courseTitle, setCourseTitle] = useState<string | null>(null);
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

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const enrollmentRes = await courseService.getEnrollment(enrollmentId);
      setEnrollment(enrollmentRes);
      try {
        const courseRes = await courseService.getCourse(
          enrollmentRes.course_id
        );
        setCourseTitle(courseRes.title);
      } catch (err) {
        console.error("Failed to load course title:", err);
        setCourseTitle(null);
      }
      const certRes = await courseService.getCertificate(enrollmentId);
      setCertificate(certRes);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load certificate";
      setError(message);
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
    fetchData();
  }, [isAuthenticated, activeRole, router, fetchData]);

  if (!isAuthenticated) return null;
  if (activeRole !== "student") return null;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="animate-pulse h-8 w-32 rounded-full bg-slate-200" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        <header className="bg-white border-b border-[#E2E8F0] sticky top-0 z-20">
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
                className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-hover transition-colors"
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
    <div className="min-h-screen bg-[#F8FAFC]">
      <header className="bg-white border-b border-[#E2E8F0] sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <Link
                href={ROUTES.STUDENT_CERTIFICATES}
                className="text-sm text-slate-500 hover:text-primary-hover hover:underline"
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
                course: { title: courseTitle ?? "Course unavailable" },
              },
            }}
            learnerName={learnerName}
            className="max-w-md"
          />
        </div>
        <div className="mt-8 flex justify-center">
          <Link
            href={ROUTES.STUDENT_CERTIFICATES}
            className="text-sm text-primary-hover font-medium hover:underline"
          >
            Back to My Certificates
          </Link>
        </div>
      </div>
    </div>
  );
}
