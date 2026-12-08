"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  GraduationCap,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Sparkles,
  ShieldCheck,
} from "lucide-react";

import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import type { Course } from "@/types/course";
import { ROUTES } from "@/constants/routes";

interface EnrollPageProps {
  params: Promise<{ id: string }>;
}

export default function EnrollPage({ params }: EnrollPageProps) {
  const { isAuthenticated } = useAuth();
  const router = useRouter();

  const [courseId, setCourseId] = useState<string | null>(null);
  const [course, setCourse] = useState<Course | null>(null);

  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Resolve the route parameters.
  useEffect(() => {
    let cancelled = false;

    params.then(({ id }) => {
      if (!cancelled) {
        setCourseId(id);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [params]);

  // Redirect unauthenticated users.
  useEffect(() => {
    if (!isAuthenticated) {
      router.replace(ROUTES.LOGIN);
    }
  }, [isAuthenticated, router]);

  // Fetch course information.
  const fetchCourse = useCallback(async () => {
    if (!courseId || !isAuthenticated) return;

    setLoading(true);
    setError(null);

    try {
      const result = await courseService.getCourse(courseId);
      setCourse(result);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to load course information.";

      setError(message);
      setCourse(null);
    } finally {
      setLoading(false);
    }
  }, [courseId, isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated && courseId) {
      fetchCourse();
    }
  }, [isAuthenticated, courseId, fetchCourse]);

  // Enroll in course.
  const handleEnroll = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (enrolling || !course || !courseId) return;

    setEnrolling(true);
    setError(null);

    try {
      await courseService.enrollInCourse(courseId);

      router.push(ROUTES.STUDENT_ENROLLMENTS);
    } catch (err) {
      // HTTP 402: the backend blocks premium enrollment until a real
      // payment provider is integrated, and creates no enrollment.
      const status =
        typeof err === "object" && err !== null && "status" in err
          ? (err as { status?: unknown }).status
          : undefined;
      if (status === 402) {
        setError(
          "Payment is not available yet. This is a premium course and enrollment will open once a payment provider is integrated — no payment was taken and no enrollment was created.",
        );
        setEnrolling(false);
        return;
      }

      const message =
        err instanceof Error
          ? err.message
          : "Enrollment failed. Please try again.";

      // Handle duplicate enrollment gracefully.
      const normalizedMessage = message.toLowerCase();

      if (
        normalizedMessage.includes("already enrolled") ||
        normalizedMessage.includes("already have access") ||
        normalizedMessage.includes("already exists")
      ) {
        router.push(ROUTES.STUDENT_ENROLLMENTS);
        return;
      }

      setError(message);
      setEnrolling(false);
    }
  };

  const handleBack = () => {
    router.back();
  };

  // Loading state
  if (loading || !courseId) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center px-4">
        <div className="w-full max-w-md">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-sm">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-orange-100 dark:bg-orange-950/40 flex items-center justify-center">
                <GraduationCap className="w-6 h-6 text-primary-hover" />
              </div>

              <div className="flex-1 space-y-2">
                <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
                <div className="h-3 w-48 rounded bg-slate-100 dark:bg-slate-800 animate-pulse" />
              </div>
            </div>

            <div className="space-y-3">
              <div className="h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
              <div className="h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
              <div className="h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
            </div>

            <div className="h-12 mt-6 rounded-xl bg-orange-100 dark:bg-orange-950/40 animate-pulse" />
          </div>

          <p className="text-center text-sm text-slate-500 mt-4">
            Loading course information...
          </p>
        </div>
      </div>
    );
  }

  // Not authenticated.
  if (!isAuthenticated) {
    return null;
  }

  // Course loading failed.
  if (!course) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 text-center shadow-sm">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-red-50 dark:bg-red-950/30 flex items-center justify-center mb-5">
            <AlertCircle className="w-7 h-7 text-red-500" />
          </div>

          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Unable to load course
          </h1>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {error || "The course may not exist or may no longer be available."}
          </p>

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={fetchCourse}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary hover:bg-primary-hover text-on-primary font-semibold transition-colors"
            >
              Try again
            </button>

            <button
              type="button"
              onClick={handleBack}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Go back
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isFree = course.price == null || Number(course.price) === 0;

  // Premium follows the backend enroll guard exactly: access_type premium
  // OR a price above zero blocks enrollment with HTTP 402 until a real
  // payment provider is integrated. No enrollment is created.
  const isPremium =
    course.access_type === "premium" ||
    (course.price != null && Number(course.price) > 0);

  const formattedPrice = isFree
    ? "Free"
    : `ETB ${Number(course.price).toLocaleString()}`;

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-orange-100/50 dark:bg-orange-950/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-orange-50/50 dark:bg-orange-950/10 rounded-full blur-3xl" />
      </div>

      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Back navigation */}
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors mb-8 group"
        >
          <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
          Back to course
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-8 items-start">
          {/* Main content */}
          <div>
            {/* Heading */}
            <div className="mb-8">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-50 dark:bg-orange-950/30 border border-orange-100 dark:border-orange-900/50 text-primary-hover text-xs font-semibold mb-4">
                <Sparkles className="w-3.5 h-3.5" />
                Start your learning journey
              </div>

              <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight font-heading leading-tight">
                Enroll in your
                <span className="text-primary-hover"> next course</span>
              </h1>

              <p className="mt-3 text-base text-slate-500 dark:text-slate-400 max-w-xl leading-relaxed">
                You&apos;re one step away from expanding your knowledge. Review
                the course details and enroll to get started.
              </p>
            </div>

            {/* Course card */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
              {/* Course header */}
              <div className="p-6 sm:p-8">
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-orange-50 dark:bg-orange-950/40 border border-orange-100 dark:border-orange-900/40 flex items-center justify-center flex-shrink-0">
                    <BookOpen className="w-7 h-7 sm:w-8 sm:h-8 text-primary-hover" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                          isFree
                            ? "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/40"
                            : "bg-orange-50 dark:bg-orange-950/30 text-primary-hover border border-orange-100 dark:border-orange-900/40"
                        }`}
                      >
                        {isFree ? "Free course" : "Premium course"}
                      </span>

                      {course.level && (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-medium capitalize">
                          {course.level}
                        </span>
                      )}
                    </div>

                    <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-snug">
                      {course.title}
                    </h2>
                  </div>
                </div>

                {/* Description */}
                {course.description && (
                  <p className="mt-5 text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
                    {course.description}
                  </p>
                )}
              </div>

              {/* Course summary */}
              <div className="border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-6 sm:p-8">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-primary-hover" />
                  Course overview
                </h3>

                <div className="space-y-3">
                  {/* Course name */}
                  <SummaryRow label="Course">
                    <span className="text-right max-w-[65%] truncate">
                      {course.title}
                    </span>
                  </SummaryRow>

                  {/* Level */}
                  <SummaryRow label="Difficulty">
                    <span className="capitalize">
                      {course.level || "Not specified"}
                    </span>
                  </SummaryRow>

                  {/* Price */}
                  <SummaryRow label="Enrollment">
                    <span
                      className={`font-bold ${
                        isFree
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-primary-hover"
                      }`}
                    >
                      {formattedPrice}
                    </span>
                  </SummaryRow>

                  {/* Instructor */}
                  <SummaryRow label="Instructor">
                    <span className="text-right max-w-[65%] truncate">
                      {course.educator_name || "Not available"}
                    </span>
                  </SummaryRow>

                  {/* Institution */}
                  {course.institution_name && (
                    <SummaryRow label="Institution">
                      <span className="text-right max-w-[65%] truncate">
                        {course.institution_name}
                      </span>
                    </SummaryRow>
                  )}
                </div>
              </div>
            </div>

            {/* What you get */}
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <BenefitItem text="Access course lessons" />
              <BenefitItem text="Learn at your own pace" />
              <BenefitItem text="Track your learning progress" />
              <BenefitItem text="Access course materials" />
            </div>
          </div>

          {/* Enrollment panel */}
          <aside className="lg:sticky lg:top-8">
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
              {/* Panel header */}
              <div className="p-6 border-b border-slate-100 dark:border-slate-800">
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  Enrollment summary
                </p>

                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                    {formattedPrice}
                  </span>
                </div>

                {isFree && (
                  <p className="text-sm text-emerald-600 dark:text-emerald-400 mt-1">
                    No payment required
                  </p>
                )}
              </div>

              <div className="p-6">
                {/* Error */}
                {error && (
                  <div
                    role="alert"
                    className="mb-5 p-4 rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-100 dark:border-red-900/40 text-red-700 dark:text-red-400"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />

                      <div>
                        <p className="text-sm font-semibold">
                          Enrollment unsuccessful
                        </p>

                        <p className="text-sm mt-1 leading-relaxed">{error}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Enrollment form — premium courses cannot enroll yet */}
                {isPremium ? (
                  <div
                    className="rounded-2xl border border-amber-200 dark:border-amber-900/40 bg-amber-50 dark:bg-amber-950/20 p-4 text-center"
                    role="status"
                  >
                    <p className="text-sm font-bold text-amber-700 dark:text-amber-400">
                      Payment not yet available
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-amber-700/80 dark:text-amber-400/80">
                      This premium course costs {formattedPrice}. Enrollment
                      will open once a payment provider is integrated — no
                      payment is taken and no enrollment is created yet.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleEnroll}>
                    <button
                      type="submit"
                      disabled={enrolling}
                      className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary font-bold text-base shadow-lg shadow-orange-500/20 hover:shadow-orange-500/30 transition-all duration-200 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:shadow-none disabled:active:scale-100"
                    >
                      {enrolling ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          Enrolling...
                        </>
                      ) : (
                        <>
                          <GraduationCap className="w-5 h-5" />
                          Enroll in Course
                        </>
                      )}
                    </button>
                  </form>
                )}

                {/* Trust indicator */}
                <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  Secure enrollment through AdadiNEXT
                </div>

                {/* Terms */}
                <p className="mt-5 text-xs text-slate-500 dark:text-slate-400 text-center leading-relaxed">
                  By enrolling, you agree to access the course for educational
                  purposes and follow the course guidelines.
                </p>
              </div>
            </div>

            {/* Help section */}
            <div className="mt-4 p-5 rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Need help?
              </p>

              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                If you have trouble enrolling, try again or return to the course
                page to review the details.
              </p>

              <button
                type="button"
                onClick={handleBack}
                className="mt-3 text-sm font-semibold text-primary-hover hover:text-[#E85500] transition-colors inline-flex items-center gap-1"
              >
                Return to course
                <ArrowLeft className="w-3.5 h-3.5 rotate-180" />
              </button>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

// Reusable summary row.
function SummaryRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm text-slate-500 dark:text-slate-400">
        {label}
      </span>

      <span className="text-sm font-medium text-slate-900 dark:text-white">
        {children}
      </span>
    </div>
  );
}

// Reusable benefit item.
function BenefitItem({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-3 p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
      <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />

      <span className="text-sm text-slate-600 dark:text-slate-300">{text}</span>
    </div>
  );
}
