"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import { EmptyState, ProgressBar } from "@/features/course/components";
import type { Course } from "@/types/course";
import { ROUTES } from "@/constants/routes";

interface EnrollPageProps {
  params: { id: string };
}

export default function EnrollPage({ params }: EnrollPageProps) {
  const { isAuthenticated, user } = useAuth();
  const router = useRouter();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCourse = useCallback(async () => {
    try {
      const res = await courseService.getCourse(params.id);
      setCourse(res);
    } catch (err: any) {
      setError(err.message || "Failed to load course");
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push(ROUTES.LOGIN);
      return;
    }
    fetchCourse();
  }, [isAuthenticated, router, fetchCourse]);

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnrolling(true);
    setError(null);
    try {
      await courseService.enrollInCourse(params.id);
      router.push(ROUTES.STUDENT_ENROLLMENTS);
    } catch (err: any) {
      setError(err.message || "Failed to enroll. Please try again.");
      setEnrolling(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse h-8 w-32 rounded-full bg-slate-200" />
      </div>
    );
  }

  if (!course) return <div>Course not found</div>;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center text-[#FF6000]">
              <span className="text-lg">🎓</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 font-heading">
              Enroll in {course.title}
            </h1>
          </div>

          <div className="bg-slate-50 rounded-2xl p-4 sm:p-6 mb-6 border border-slate-100">
            <h2 className="text-base font-bold text-slate-900 mb-3">Course Summary</h2>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-slate-600">Course</span>
                <span className="text-sm font-medium text-slate-900">
                  {course.title}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-slate-600">Level</span>
                <span className="text-sm font-medium text-slate-900 capitalize">
                  {course.level}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-slate-600">Price</span>
                <span className="text-sm font-medium text-slate-900">
                  {course.price == null || course.price === 0 ? "Free" : `ETB ${course.price}`}
                </span>
              </div>
            </div>
          </div>

          {error && (
            <div className="mb-6 p-3 rounded-xl bg-red-50 border border-red-100 text-sm text-red-600 flex items-center gap-2">
              <span className="w-4 h-4 flex-shrink-0">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="12"
                  height="12"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </span>
              {error}
            </div>
          )}

          <form onSubmit={handleEnroll} className="space-y-4">
            <p className="text-sm text-slate-600">
              By enrolling, you agree to the course terms and will gain access
              to all lessons and materials.
            </p>

            <button
              type="submit"
              disabled={enrolling}
              className="w-full py-3.5 rounded-xl bg-[#FF6000] hover:bg-[#E85500] text-white text-base font-bold shadow-lg shadow-orange-500/30 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {enrolling ? (
                <>
                  <svg className="w-4 h-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Enrolling...
                </>
              ) : (
                <>
                  <span className="text-lg">📝</span>
                  <span>Enroll in Course</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-slate-100">
            <button
              type="button"
              onClick={() => router.back()}
              className="text-sm text-slate-500 hover:text-slate-900 flex items-center gap-1 transition-colors"
            >
              <span>←</span> Back to course
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
