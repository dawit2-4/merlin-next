"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Loader2,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  Save,
  Layers,
} from "lucide-react";

import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import { CourseForm, EmptyState } from "@/features/course/components";
import type { Course, UpdateCourseRequest } from "@/types/course";
import { ROUTES } from "@/constants/routes";

interface Category {
  id: string;
  name: string;
}

export default function EducatorCourseEditPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const { isAuthenticated, activeRole } = useAuth();

  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  // --------------------------------------------------
  // Fetch course
  // --------------------------------------------------

  const fetchCourse = useCallback(async () => {
    if (!id) return;

    setLoading(true);
    setError(null);

    try {
      const result = await courseService.getCourse(id);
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
  }, [id]);

  // --------------------------------------------------
  // Authentication / role protection
  // --------------------------------------------------

  useEffect(() => {
    if (!isAuthenticated) return;

    if (activeRole !== "educator") {
      router.replace("/");
      return;
    }

    fetchCourse();
  }, [isAuthenticated, activeRole, fetchCourse, router]);

  // --------------------------------------------------
  // Fetch categories
  // --------------------------------------------------

  const fetchCategories = useCallback(async () => {
    setCategoriesLoading(true);
    setCategoriesError(null);

    try {
      const result = await courseService.listAllCategories();
      setCategories(result ?? []);
    } catch (err) {
      console.error("Failed to load categories:", err);

      setCategoriesError(
        err instanceof Error
          ? err.message
          : "Unable to load course categories.",
      );
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated || activeRole !== "educator") return;

    fetchCategories();
  }, [isAuthenticated, activeRole, fetchCategories]);

  // --------------------------------------------------
  // Form submission
  // --------------------------------------------------

  const handleSubmit = useCallback(
    async (data: UpdateCourseRequest) => {
      if (submitting) return;

      setError(null);

      // Validate required fields.
      if (!data.title?.trim()) {
        setError("Course title is required.");
        return;
      }

      if (!data.description?.trim()) {
        setError("Course description is required.");
        return;
      }

      // Validate price.
      const price =
        data.price !== undefined && data.price !== null
          ? Number(data.price)
          : undefined;

      if (price !== undefined && (!Number.isFinite(price) || price < 0)) {
        setError("Please enter a valid non-negative course price.");
        return;
      }

      setSubmitting(true);

      try {
        const payload: UpdateCourseRequest = {
          title: data.title.trim(),
          slug: data.slug,
          description: data.description.trim(),
          short_description: data.short_description,
          category_id: data.category_id,
          price,
          currency: data.currency,
          level: data.level,
        };

        const updatedCourse = await courseService.updateCourse(id, payload);

        router.push(ROUTES.EDUCATOR_COURSE_MANAGE(updatedCourse.id));
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to update course. Please try again.";

        setError(message);
      } finally {
        setSubmitting(false);
      }
    },
    [id, router, submitting],
  );

  // --------------------------------------------------
  // Access guards
  // --------------------------------------------------

  if (!isAuthenticated) {
    return null;
  }

  if (activeRole !== "educator") {
    return null;
  }

  // --------------------------------------------------
  // Loading state
  // --------------------------------------------------

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse space-y-6">
            {/* Header */}
            <div className="h-24 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />

            {/* Form */}
            <div className="max-w-3xl mx-auto space-y-5">
              <div className="h-20 rounded-2xl bg-white dark:bg-slate-900" />
              <div className="h-40 rounded-2xl bg-white dark:bg-slate-900" />
              <div className="h-32 rounded-2xl bg-white dark:bg-slate-900" />
              <div className="h-16 rounded-2xl bg-white dark:bg-slate-900" />
            </div>
          </div>

          <div className="flex justify-center items-center gap-2 mt-8 text-sm text-slate-500 dark:text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin text-[#FF6000]" />
            Loading course details...
          </div>
        </div>
      </main>
    );
  }

  // --------------------------------------------------
  // Error state
  // --------------------------------------------------

  if (error && !course) {
    return (
      <main className="min-h-screen bg-slate-50 dark:bg-slate-950">
        <header className="bg-white dark:bg-slate-900 border-b border-slate-200/70 dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
            <div className="flex items-center gap-3">
              <Link
                href={ROUTES.EDUCATOR_COURSES}
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label="Back to courses"
              >
                <ArrowLeft className="w-5 h-5" />
              </Link>

              <div>
                <h1 className="text-xl font-bold text-slate-900 dark:text-white font-heading">
                  Edit course
                </h1>

                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Manage your course information
                </p>
              </div>
            </div>
          </div>
        </header>

        <div className="max-w-xl mx-auto px-4 py-12">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm p-8 text-center">
            <div className="w-16 h-16 rounded-2xl bg-red-50 dark:bg-red-950/30 flex items-center justify-center mx-auto mb-5">
              <AlertCircle className="w-8 h-8 text-red-500" />
            </div>

            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Unable to load course
            </h2>

            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              {error}
            </p>

            <div className="flex flex-col sm:flex-row gap-3 mt-6">
              <button
                type="button"
                onClick={fetchCourse}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#FF6000] hover:bg-[#E85500] text-white font-semibold transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Try again
              </button>

              <Link
                href={ROUTES.EDUCATOR_COURSES}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold transition-colors"
              >
                Back to courses
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (!course) {
    return <EmptyState title="Course not found" />;
  }

  // --------------------------------------------------
  // Main UI
  // --------------------------------------------------

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/70 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-4 gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <Link
                href={ROUTES.EDUCATOR_COURSES}
                className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label="Back to my courses"
              >
                <ArrowLeft className="w-5 h-5" />
              </Link>

              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white font-heading">
                  Edit course
                </h1>

                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  Update your course information and settings
                </p>
              </div>
            </div>

            <Link
              href={ROUTES.EDUCATOR_COURSE_MANAGE(course.id)}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <BookOpen className="w-4 h-4" />
              Manage course
            </Link>
          </div>
        </div>
      </header>

      {/* Page content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* Intro */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-11 h-11 rounded-2xl bg-orange-50 dark:bg-orange-950/30 border border-orange-100 dark:border-orange-900/40 flex items-center justify-center">
              <Layers className="w-5 h-5 text-[#FF6000]" />
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Course information
              </h2>

              <p className="text-sm text-slate-500 dark:text-slate-400">
                Edit the details learners see when discovering your course.
              </p>
            </div>
          </div>

          <div className="mt-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/70 dark:border-slate-800 p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-50 dark:bg-orange-950/30 flex items-center justify-center flex-shrink-0">
                <BookOpen className="w-5 h-5 text-[#FF6000]" />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Currently editing
                </p>

                <h3 className="font-semibold text-slate-900 dark:text-white truncate">
                  {course.title}
                </h3>

                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Changes will update your course information.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Error banner */}
        {error && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 p-4 rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-100 dark:border-red-900/40 text-red-700 dark:text-red-400"
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />

            <div className="min-w-0">
              <p className="text-sm font-semibold">Unable to save changes</p>
              <p className="text-sm mt-1 leading-relaxed">{error}</p>
            </div>
          </div>
        )}

        {/* Category loading */}
        {categoriesLoading && (
          <div className="mb-5 flex items-center gap-3 p-4 rounded-2xl bg-orange-50 dark:bg-orange-950/20 border border-orange-100 dark:border-orange-900/30">
            <Loader2 className="w-4 h-4 animate-spin text-[#FF6000]" />

            <p className="text-sm text-slate-600 dark:text-slate-300">
              Loading course categories...
            </p>
          </div>
        )}

        {/* Category error */}
        {categoriesError && (
          <div
            role="alert"
            className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/30"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />

              <p className="text-sm text-amber-700 dark:text-amber-400">
                {categoriesError}
              </p>
            </div>

            <button
              type="button"
              onClick={fetchCategories}
              disabled={categoriesLoading}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/50 text-sm font-semibold text-amber-700 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-950/40 disabled:opacity-50 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Retry
            </button>
          </div>
        )}

        {/* Course form */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="p-5 sm:p-7 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Edit course details
            </h3>

            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Update your course title, description, category and other details.
            </p>
          </div>

          <div className="p-5 sm:p-7">
            <CourseForm
              initialData={{
                title: course.title,
                slug: course.slug,
                description: course.description,
                short_description: course.short_description || "",
                category_id: course.category_id || "",
                institution_id: course.institution_id,
                price: course.price,
                currency: course.currency,
                level: course.level,
              }}
              institutions={[]}
              categories={categories}
              onSubmit={handleSubmit}
              loading={submitting}
              mode="edit"
            />
          </div>
        </section>

        {/* Footer info */}
        <div className="mt-6 flex items-start gap-3 p-4 rounded-2xl bg-slate-100/70 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800">
          <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />

          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
            Keep your course information accurate and clear so learners can
            understand what they will learn before enrolling.
          </p>
        </div>
      </div>
    </main>
  );
}
