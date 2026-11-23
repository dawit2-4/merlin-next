"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import { institutionService } from "@/features/institution/services/institutionService";
import { CourseForm } from "@/features/course/components";
import { ROUTES } from "@/constants/routes";

export default function EducatorCourseCreatePage() {
  const { isAuthenticated, activeRole } = useAuth();
  const router = useRouter();

  const [institutions, setInstitutions] = useState<
    { id: string; name: string }[]
  >([]);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>(
    [],
  );
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [selectedInstitution, setSelectedInstitution] = useState("");
  const [loading, setLoading] = useState(false);
  const [refsLoaded, setRefsLoaded] = useState(false);
  const [institutionError, setInstitutionError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated || activeRole !== "educator") {
      router.push("/");
    }
  }, [isAuthenticated, activeRole, router]);

  const loadInstitution = useCallback(async () => {
    try {
      // First try getting the single institution.
      const inst = await institutionService.getMyInstitution();

      if (inst) {
        setInstitutions([{ id: inst.id, name: inst.name }]);
        setSelectedInstitution(inst.id);
        setInstitutionError(null);
        return;
      }

      // A null result means we should try the user's institution list.
      throw new Error("No single institution found");
    } catch {
      try {
        const insts = await institutionService.getMyInstitutions();

        setInstitutions(
          insts.map((inst) => ({
            id: inst.id,
            name: inst.name,
          })),
        );

        if (insts.length === 1) {
          setSelectedInstitution(insts[0].id);
          setInstitutionError(null);
        } else if (insts.length > 1) {
          // Let the educator choose an institution.
          setSelectedInstitution("");
          setInstitutionError(null);
        } else {
          setSelectedInstitution("");
          setInstitutionError(
            "You are not a member of any institution. Please contact support to be added to an institution before creating courses.",
          );
        }
      } catch (fallbackErr) {
        console.error("Failed to load educator institutions:", fallbackErr);

        setInstitutions([]);
        setSelectedInstitution("");
        setInstitutionError(
          "You are not a member of any institution. Please contact support to be added to an institution before creating courses.",
        );
      }
    }
  }, []);

  const loadRefs = useCallback(async () => {
    try {
      await loadInstitution();
    } finally {
      setRefsLoaded(true);
    }
  }, [loadInstitution]);

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  // Fetch categories when page loads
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

  const handleSubmit = async (data: any) => {
    setLoading(true);

    try {
      const course = await courseService.createCourse({
        title: data.title,
        slug: data.slug,
        description: data.description,
        short_description: data.short_description,
        category_id: data.category_id || undefined,
        institution_id: data.institution_id || selectedInstitution,
        ...(data.price !== undefined && data.price !== ""
          ? { price: Number(data.price) }
          : {}),
        currency: data.currency || "USD",
        level: data.level || "beginner",
      });

      router.push(ROUTES.EDUCATOR_COURSE_MANAGE(course.id));
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to create course");
    } finally {
      setLoading(false);
    }
  };

  if (!refsLoaded) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse h-8 w-32 rounded-full bg-slate-200" />
      </div>
    );
  }

  if (!isAuthenticated || activeRole !== "educator") return null;

  if (institutionError) {
    return (
      <div className="min-h-screen bg-slate-50">
        <header className="bg-white border-b border-slate-200/60 sticky top-0 z-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <h1 className="text-2xl font-bold text-slate-900 font-heading">
              Create Course
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Build your course step by step
            </p>
          </div>
        </header>

        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
            <h2 className="text-lg font-bold text-slate-900 mb-4">
              Institution Required
            </h2>

            <p className="text-slate-600 mb-6">{institutionError}</p>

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

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200/60 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <h1 className="text-2xl font-bold text-slate-900 font-heading">
            Create Course
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Build your course step by step
          </p>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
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
          institutions={institutions}
          categories={categories}
          onSubmit={handleSubmit}
          loading={loading}
          mode="create"
        />
      </div>
    </div>
  );
}
