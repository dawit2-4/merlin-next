"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import { CourseForm } from "@/features/course/components";
import { EmptyState } from "@/features/course/components";
import type { Course } from "@/types/course";
import { cn } from "@/utils/cn";
import { ROUTES } from "@/constants/routes";

export default function EducatorCourseEditPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { isAuthenticated, activeRole } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean | null>(null);
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);

  const fetchCourse = useCallback(async () => {
    try {
      setLoading(true);
      const res = await courseService.getCourse(id);
      setCourse(res);
    } catch (err: any) {
      setError(err.message || "Failed to load course");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (activeRole !== "educator") {
      router.push("/");
      return;
    }
    fetchCourse();
  }, [isAuthenticated, activeRole, fetchCourse]);

  const handleSubmit = useCallback(async (data: any) => {
    setSubmitting(true);
    setError(null);
    try {
      // Client-side validation
      if (!data.title || data.title.trim().length === 0) {
        setError("Title is required");
        setSubmitting(false);
        return;
      }
      if (!data.description || data.description.trim().length === 0) {
        setError("Description is required");
        setSubmitting(false);
        return;
      }
      if (data.price !== undefined && data.price < 0) {
        setError("Price must be a non-negative number");
        setSubmitting(false);
        return;
      }

      const payload: any = {
        title: data.title,
        slug: data.slug,
        description: data.description,
        short_description: data.short_description,
        category_id: data.category_id || undefined,
        ...(data.price !== undefined && data.price !== ""
          ? { price: Number(data.price) }
          : {}),
        currency: data.currency || "USD",
        level: data.level || "beginner",
      };
      const res = await courseService.updateCourse(id, payload);
      setSuccess(true);
      router.push(ROUTES.EDUCATOR_COURSE_MANAGE(res.id));
    } catch (err: any) {
      setError(err.message || "Failed to update course");
    } finally {
      setSubmitting(false);
    }
  }, [id]);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (activeRole !== "educator") {
      router.push("/");
      return;
    }
    fetchCourse();
  }, [isAuthenticated, activeRole, fetchCourse]);

  // Fetch categories (global list)
  useEffect(() => {
    setCategoriesLoading(true);
    setCategoriesError(null);
    courseService
      .listAllCategories()
      .then((cats) => {
        setCategories(cats);
        setCategoriesLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load categories:", err);
        setCategoriesError("Failed to load categories. Please refresh the page.");
        setCategoriesLoading(false);
      });
  }, []);

  if (!isAuthenticated) return null;
  if (activeRole !== "educator") return null;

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
              Edit Course
            </h1>
          </div>
        </header>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
            <h2 className="text-lg font-bold text-slate-900 mb-4">
              Error
            </h2>
            <p className="text-slate-600 mb-6">{error}</p>
            <Link
              href={ROUTES.EDUCATOR_COURSES}
              className="text-sm text-[#FF6000] font-medium hover:underline"
            >
              Back to My Courses
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!course) return <EmptyState title="Course not found" />;

  // Client-side form validation
  const validateForm = (data: any): string | null => {
    if (!data.title || data.title.trim().length === 0) {
      return "Title is required";
    }
    if (!data.description || data.description.trim().length === 0) {
      return "Description is required";
    }
    if (data.price !== undefined && data.price < 0) {
      return "Price must be a non-negative number";
    }
    return null;
  };

  const formError = validateForm({
    title: course?.title,
    description: course?.description,
    price: course?.price,
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200/60 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <h1 className="text-2xl font-bold text-slate-900 font-heading">
            Edit Course
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Update course details for "{course.title}"
          </p>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {formError && (
          <div className="mb-6 p-3 rounded-xl bg-red-50 border border-red-100 text-sm text-red-600">
            {formError}
          </div>
        )}
        {error && (
          <div className="mb-6 p-3 rounded-xl bg-red-50 border border-red-100 text-sm text-red-600">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-6 p-3 rounded-xl bg-green-50 border border-green-100 text-sm text-green-600">
            Course updated successfully
          </div>
        )}
        {categoriesLoading && (
          <div className="mb-4 p-3 rounded-xl bg-blue-50 border border-blue-200 text-sm text-blue-700">
            Loading categories...
          </div>
        )}
        {categoriesError && (
          <div className="mb-4 p-3 rounded-xl bg-yellow-50 border border-yellow-200 text-sm text-yellow-700">
            {categoriesError}
          </div>
        )}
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
    </div>
  );
}