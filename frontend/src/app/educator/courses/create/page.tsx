"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import { institutionService } from "@/features/institution/services/institutionService";
import { CourseForm } from "@/features/course/components";
import { ROUTES } from "@/constants/routes";
import type {
  CourseLevel,
  CreateCourseRequest,
  UpdateCourseRequest,
} from "@/types/course";
import {
  ArrowLeft,
  BookOpen,
  Building2,
  AlertCircle,
  Loader2,
  GraduationCap,
} from "lucide-react";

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
        setCategoriesError(
          "Failed to load categories. Please refresh the page.",
        );
        setCategoriesLoading(false);
      });
  }, []);

  const handleSubmit = async (
    data: CreateCourseRequest | UpdateCourseRequest,
  ) => {
    setLoading(true);

    try {
      // Cast to CreateCourseRequest since this is a create page
      const createData = data as CreateCourseRequest;

      const course = await courseService.createCourse({
        title: createData.title,
        slug: createData.slug,
        description: createData.description,
        short_description: createData.short_description,
        category_id: createData.category_id,
        institution_id: createData.institution_id || selectedInstitution,
        ...(createData.price !== undefined && createData.price !== null
          ? { price: Number(createData.price) }
          : {}),
        currency: createData.currency || "USD",
        level: createData.level || ("beginner" as CourseLevel),
      });

      router.push(ROUTES.EDUCATOR_COURSE_MANAGE(course.id));
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to create course");
    } finally {
      setLoading(false);
    }
  };

  // Loading state
  if (!refsLoaded) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
        <header className="border-b border-slate-200/70 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-50 dark:bg-orange-950/30 flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-[#FF6000]" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                  Create Course
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Educator Workspace
                </p>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-sm">
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-12 h-12 rounded-2xl bg-orange-50 dark:bg-orange-950/30 flex items-center justify-center mb-4">
                <Loader2 className="w-6 h-6 text-[#FF6000] animate-spin" />
              </div>

              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Preparing your workspace
              </p>

              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Loading your institution information...
              </p>

              <div className="w-full max-w-xs mt-8 space-y-3">
                <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 animate-pulse" />
                <div className="h-3 w-3/4 mx-auto rounded-full bg-slate-100 dark:bg-slate-800 animate-pulse" />
                <div className="h-3 w-1/2 mx-auto rounded-full bg-slate-100 dark:bg-slate-800 animate-pulse" />
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!isAuthenticated || activeRole !== "educator") return null;

  // Shared header
  const PageHeader = () => (
    <header className="sticky top-0 z-30 border-b border-slate-200/70 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href={ROUTES.EDUCATOR_COURSES}
              className="flex items-center justify-center w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:text-[#FF6000] hover:border-orange-200 dark:hover:border-orange-900 transition-all shrink-0"
              aria-label="Back to my courses"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>

            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <BookOpen className="w-3.5 h-3.5 text-[#FF6000]" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF6000]">
                  Educator Workspace
                </span>
              </div>

              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white font-heading truncate">
                Create Course
              </h1>
            </div>
          </div>

          <Link
            href={ROUTES.EDUCATOR_COURSES}
            className="hidden sm:inline-flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors shrink-0"
          >
            Cancel
          </Link>
        </div>
      </div>
    </header>
  );

  // Institution error state
  if (institutionError) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
        <PageHeader />

        <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <div className="mb-8">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Courses <span className="mx-1.5">/</span>
              <span className="text-slate-900 dark:text-white font-medium">
                Create
              </span>
            </p>

            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-3">
              Create something <span className="text-[#FF6000]">great.</span>
            </h2>

            <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 mt-2">
              Share your knowledge with learners by creating a course.
            </p>
          </div>

          <div className="rounded-2xl border border-amber-200 dark:border-amber-900/40 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
            <div className="h-1 bg-amber-400" />

            <div className="p-5 sm:p-7">
              <div className="flex items-start gap-4">
                <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/30 shrink-0">
                  <Building2 className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                </div>

                <div className="flex-1 min-w-0">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Institution Required
                  </h2>

                  <p className="text-sm leading-6 text-slate-500 dark:text-slate-400 mt-2">
                    {institutionError}
                  </p>

                  <div className="flex flex-wrap gap-3 mt-6">
                    <Link
                      href={ROUTES.EDUCATOR_COURSES}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF6000] hover:bg-[#E85500] text-white text-sm font-semibold shadow-sm shadow-orange-500/20 transition-all active:scale-[0.98]"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Back to My Courses
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <PageHeader />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* Page introduction */}
        <section className="mb-8">
          <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <Link
              href={ROUTES.EDUCATOR_COURSES}
              className="hover:text-[#FF6000] transition-colors"
            >
              My Courses
            </Link>

            <span>/</span>

            <span className="text-slate-900 dark:text-white font-medium">
              New Course
            </span>
          </div>

          <div className="mt-5">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-50 dark:bg-orange-950/30 border border-orange-100 dark:border-orange-900/40 text-[#FF6000] text-xs font-semibold mb-3">
              <GraduationCap className="w-3.5 h-3.5" />
              Course Creation
            </div>

            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white font-heading">
              Create something <span className="text-[#FF6000]">great.</span>
            </h2>

            <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 mt-2 leading-relaxed max-w-xl">
              Share your knowledge with learners. Start by giving your course a
              title, description, and the details learners need to get started.
            </p>
          </div>
        </section>

        {/* Form notifications */}
        {categoriesLoading && (
          <div className="mb-5 flex items-center gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <Loader2 className="w-4 h-4 text-[#FF6000] animate-spin shrink-0" />

            <div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Loading course categories
              </p>

              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Preparing the available categories...
              </p>
            </div>
          </div>
        )}

        {categoriesError && (
          <div className="mb-5 flex items-start gap-3 p-4 rounded-xl border border-amber-200 dark:border-amber-900/40 bg-amber-50/70 dark:bg-amber-950/20">
            <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />

            <div>
              <p className="text-sm font-semibold text-amber-800 dark:text-amber-400">
                Categories unavailable
              </p>

              <p className="text-sm text-amber-700 dark:text-amber-400/80 mt-1">
                {categoriesError}
              </p>
            </div>
          </div>
        )}

        {/* Main form container */}
        <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          {/* Accent */}
          <div className="h-1 bg-[#FF6000]" />

          <div className="p-4 sm:p-6 lg:p-8">
            <CourseForm
              institutions={institutions}
              categories={categories}
              onSubmit={handleSubmit}
              loading={loading}
              mode="create"
            />
          </div>
        </section>

        {/* Bottom information */}
        <div className="mt-5 flex items-start gap-3 px-1">
          <div className="w-8 h-8 rounded-lg bg-orange-50 dark:bg-orange-950/30 flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4 text-[#FF6000]" />
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Your course, your way
            </p>

            <p className="text-xs leading-5 text-slate-500 dark:text-slate-400 mt-1">
              You can add modules, lessons, and learning materials after
              creating your course. You can also update the course details at
              any time.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
