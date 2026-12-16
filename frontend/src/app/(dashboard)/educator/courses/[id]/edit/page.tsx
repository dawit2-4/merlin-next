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
  Layers,
} from "lucide-react";

import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import { CourseForm, EmptyState } from "@/features/course/components";
import type { CourseFormSubmitOptions } from "@/features/course/components/CourseForm";
import type { Course, UpdateCourseRequest } from "@/types/course";
import { isCourseEditable } from "@/types/course";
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
    async (data: UpdateCourseRequest, options?: CourseFormSubmitOptions) => {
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
          skills_stage: data.skills_stage,
          learning_objectives: data.learning_objectives,
          price,
          currency: data.currency,
          level: data.level,
        };

        const updatedCourse = await courseService.updateCourse(id, payload);

        // A cover picked in the form replaces the current one. This
        // used to be silently dropped in edit mode: the picker existed
        // but nothing uploaded the file.
        if (options?.extras?.coverFile) {
          try {
            await courseService.uploadCourseCover(
              updatedCourse.id,
              options.extras.coverFile,
            );
          } catch (err) {
            const message =
              err instanceof Error ? err.message : "Cover upload failed.";
            setError(
              `Your course was updated, but the cover image could not be uploaded (${message}). Please try again.`,
            );
            return;
          }
        }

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
      <div className="space-y-6">
        <div>
          <div className="animate-pulse space-y-6">
            {/* Header */}
            <div className="h-24 rounded-[12px] bg-white border border-[#E2E8F0]" />

            {/* Form */}
            <div className="max-w-3xl mx-auto space-y-5">
              <div className="h-20 rounded-[12px] bg-white" />
              <div className="h-40 rounded-[12px] bg-white" />
              <div className="h-32 rounded-[12px] bg-white" />
              <div className="h-16 rounded-[12px] bg-white" />
            </div>
          </div>

          <div className="flex justify-center items-center gap-2 mt-8 text-sm text-[#475569]">
            <Loader2 className="w-4 h-4 animate-spin text-primary-hover" />
            Loading course details...
          </div>
        </div>
      </div>
    );
  }

  // --------------------------------------------------
  // Error state
  // --------------------------------------------------

  if (error && !course) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
              <Link
                href={ROUTES.EDUCATOR_COURSES}
                className="p-2 rounded-[8px] text-[#64748B] hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors"
                aria-label="Back to courses"
              >
                <ArrowLeft className="w-5 h-5" />
              </Link>

              <div>
                <h1 className="text-xl font-bold text-[#1E293B] font-heading">
                  Edit course
                </h1>

                <p className="text-sm text-[#475569]">
                  Manage your course information
                </p>
              </div>
            </div>

        <div className="mx-auto max-w-xl py-6">
          <div className="bg-white rounded-[12px] border border-[#E2E8F0] shadow-sm p-8 text-center">
            <div className="w-16 h-16 rounded-[12px] bg-[#FEE2E2] flex items-center justify-center mx-auto mb-5">
              <AlertCircle className="w-8 h-8 text-[#DC2626]" />
            </div>

            <h2 className="text-xl font-bold text-[#1E293B]">
              Unable to load course
            </h2>

            <p className="mt-2 text-sm text-[#475569] leading-relaxed">
              {error}
            </p>

            <div className="flex flex-col sm:flex-row gap-3 mt-6">
              <button
                type="button"
                onClick={fetchCourse}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[8px] bg-[#FF7A00] hover:bg-[#FF8C1A] text-[#1E293B] font-semibold transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Try again
              </button>

              <Link
                href={ROUTES.EDUCATOR_COURSES}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[8px] border border-[#E2E8F0] dark:border-slate-700 text-[#475569] hover:bg-[#F8FAFC] dark:hover:bg-slate-800 font-semibold transition-colors"
              >
                Back to courses
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!course) {
    return <EmptyState title="Course not found" />;
  }

  // Backend edit lock: only draft or revision_required courses can be
  // edited. Show a clear locked message instead of the form — the
  // backend would reject the update otherwise.
  if (!isCourseEditable(course.status)) {
    return (
      <div className="mx-auto max-w-xl py-6">
          <div className="bg-white rounded-[12px] border border-[#E2E8F0] shadow-sm p-8 text-center">
            <div className="w-16 h-16 rounded-[12px] bg-[#FEF3C7] flex items-center justify-center mx-auto mb-5">
              <AlertCircle className="w-8 h-8 text-[#D97706]" />
            </div>
            <h2 className="text-xl font-bold text-[#1E293B]">
              Editing is locked
            </h2>
            <p className="mt-2 text-sm text-[#475569] leading-relaxed">
              “{course.title}” is {course.status.replace(/_/g, " ")}. Only
              draft or revision-required courses can be edited — published,
              rejected and under-review courses are locked by the backend.
              {course.status === "rejected" &&
                " Rejected courses cannot be edited or resubmitted."}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 mt-6">
              <Link
                href={ROUTES.EDUCATOR_COURSE_MANAGE(course.id)}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[8px] bg-[#FF7A00] hover:bg-[#FF8C1A] text-[#1E293B] font-semibold transition-colors"
              >
                Back to course management
              </Link>
              <Link
                href={ROUTES.EDUCATOR_COURSES}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[8px] border border-[#E2E8F0] text-[#475569] hover:bg-[#F8FAFC] font-semibold transition-colors"
              >
                My Courses
              </Link>
            </div>
          </div>
      </div>
    );
  }

  // --------------------------------------------------
  // Main UI
  // --------------------------------------------------

  return (
    <div className="space-y-6">
      {/* In-page heading — AppShell provides sidebar/topbar. */}
      <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] pb-5">
            <div className="flex items-center gap-3 min-w-0">
              <Link
                href={ROUTES.EDUCATOR_COURSES}
                className="p-2 rounded-[8px] text-[#64748B] hover:text-[#1E293B] dark:hover:text-white hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors"
                aria-label="Back to my courses"
              >
                <ArrowLeft className="w-5 h-5" />
              </Link>

              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B] font-heading">
                  Edit course
                </h1>

                <p className="text-sm text-[#475569] mt-0.5 truncate">
                  Update your course information and settings
                </p>
              </div>
            </div>

            <Link
              href={ROUTES.EDUCATOR_COURSE_MANAGE(course.id)}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-[8px] border border-[#E2E8F0] dark:border-slate-700 text-sm font-medium text-[#475569] hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors"
            >
              <BookOpen className="w-4 h-4" />
              Manage course
            </Link>
      </div>

      {/* Page content */}
      <div className="space-y-6">
        {/* Intro */}
        <div>
          <div className="flex items-center gap-3 mb-3">
            <div className="w-11 h-11 rounded-[12px] bg-[#FFF7ED] border border-[#FF7A00]/20 flex items-center justify-center">
              <Layers className="w-5 h-5 text-primary-hover" />
            </div>

            <div>
              <h2 className="text-lg font-bold text-[#1E293B]">
                Course information
              </h2>

              <p className="text-sm text-[#475569]">
                Edit the details learners see when discovering your course.
              </p>
            </div>
          </div>

          <div className="mt-4 bg-white rounded-[12px] border border-[#E2E8F0] p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-[8px] bg-[#FFF7ED] flex items-center justify-center flex-shrink-0">
                <BookOpen className="w-5 h-5 text-primary-hover" />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-[#475569] mb-1">
                  Currently editing
                </p>

                <h3 className="font-semibold text-[#1E293B] truncate">
                  {course.title}
                </h3>

                <p className="text-xs text-[#475569] mt-1">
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
            className="mb-6 flex items-start gap-3 p-4 rounded-[12px] bg-[#DC2626]/[0.03] border border-[#DC2626]/25 text-[#DC2626]"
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
          <div className="mb-5 flex items-center gap-3 p-4 rounded-[12px] bg-[#FFF7ED] border border-[#FF7A00]/20">
            <Loader2 className="w-4 h-4 animate-spin text-primary-hover" />

            <p className="text-sm text-[#475569]">
              Loading course categories...
            </p>
          </div>
        )}

        {/* Category error */}
        {categoriesError && (
          <div
            role="alert"
            className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-[12px] bg-[#FEF3C7] border border-[#D97706]/30"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-[#D97706] flex-shrink-0 mt-0.5" />

              <p className="text-sm text-[#92400E]">
                {categoriesError}
              </p>
            </div>

            <button
              type="button"
              onClick={fetchCategories}
              disabled={categoriesLoading}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[8px] bg-white border border-[#D97706]/30 text-sm font-semibold text-[#92400E] hover:bg-[#FEF3C7] disabled:opacity-50 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Retry
            </button>
          </div>
        )}

        {/* Course form */}
        <section className="bg-white rounded-[12px] border border-[#E2E8F0] dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="p-5 sm:p-7 border-b border-[#E2E8F0] dark:border-slate-800">
            <h3 className="text-base font-bold text-[#1E293B]">
              Edit course details
            </h3>

            <p className="text-sm text-[#475569] mt-1">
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
                provider_type: course.provider_type,
                skills_stage: course.skills_stage,
                learning_objectives: course.learning_objectives,
                price: course.price,
                currency: course.currency,
                level: course.level,
              }}
              institutions={[]}
              categories={categories}
              onSubmit={handleSubmit}
              loading={submitting}
              mode="edit"
              existingCover={{
                thumbnail_url: course.thumbnail_url,
                status: course.status,
                title: course.title,
              }}
            />
          </div>
        </section>

        {/* Footer info */}
        <div className="mt-6 flex items-start gap-3 p-4 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0]">
          <CheckCircle2 className="w-5 h-5 text-[#059669] flex-shrink-0 mt-0.5" />

          <p className="text-sm text-[#475569] leading-relaxed">
            Keep your course information accurate and clear so learners can
            understand what they will learn before enrolling.
          </p>
        </div>
      </div>
    </div>
  );
}
