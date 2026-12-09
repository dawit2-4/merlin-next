"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import { institutionService } from "@/features/institution/services/institutionService";
import { CourseForm } from "@/features/course/components";
import type {
  CourseFormSubmitOptions,
  PlannedModule,
} from "@/features/course/components/CourseForm";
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
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated || activeRole !== "educator") {
      router.push("/");
    }
  }, [isAuthenticated, activeRole, router]);

  const loadInstitution = useCallback(async () => {
    try {
      // /institutions/my returns only institutions where the user holds an
      // ACTIVE membership — i.e. an accepted invitation. That is exactly
      // the set the backend accepts for institution courses
      // (ValidateEducatorInInstitution requires status='active'), so the
      // picker can never offer an institution the educator cannot use.
      // /institutions/me is deliberately not used here: it returns the
      // representative's institution, which may have no educator
      // membership behind it.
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

  /**
   * Stitch View 2 final step: "Create & Submit for Review" is one button
   * but sequential backend calls (create, cover upload, planned
   * modules/lessons, then submit for review), in between. If any call
   * after the course is created fails, the educator still lands on the
   * manage page with the course saved as a draft — and an honest error
   * explaining what did not happen, via a session notice the manage
   * page reads on mount. Never a false success. Review path depends
   * on the provider: independent courses skip institution review and
   * submit straight to platform review (submit-review); institution
   * courses submit to their institution first.
   */
  const handleSubmit = async (
    data: CreateCourseRequest | UpdateCourseRequest,
    options?: CourseFormSubmitOptions,
  ) => {
    setLoading(true);
    setSubmitError(null);

    try {
      // Cast to CreateCourseRequest since this is a create page
      const createData = data as CreateCourseRequest;
      const providerType = options?.extras?.providerType ?? "institution";

      const course = await courseService.createCourse({
        title: createData.title,
        slug: createData.slug,
        description: createData.description,
        short_description: createData.short_description,
        category_id: createData.category_id,
        institution_id:
          providerType === "institution"
            ? createData.institution_id || selectedInstitution
            : undefined,
        provider_type: providerType,
        skills_stage: options?.extras?.skillsStageId || undefined,
        learning_objectives: options?.extras?.learningObjectives?.length
          ? options.extras.learningObjectives
          : undefined,
        ...(createData.price !== undefined && createData.price !== null
          ? { price: Number(createData.price) }
          : {}),
        currency: createData.currency || "USD",
        level: createData.level || ("beginner" as CourseLevel),
      });

      // Upload the cover image now that the course exists (P2).
      if (options?.extras?.coverFile) {
        try {
          await courseService.uploadCourseCover(
            course.id,
            options.extras.coverFile,
          );
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Cover upload failed.";
          sessionStorage.setItem(
            "adadinext:course-notice",
            JSON.stringify({
              type: "error",
              message: `Your course "${course.title}" was created, but the cover image could not be uploaded (${message}). You can upload it from the manage page.`,
            }),
          );
        }
      }

      // Create the modules (and their lessons) planned in the wizard's
      // Curriculum Tree step, in plan order.
      const plannedModules: PlannedModule[] = options?.plannedModules ?? [];
      try {
        for (let moduleIndex = 0; moduleIndex < plannedModules.length; moduleIndex++) {
          const plannedModule = plannedModules[moduleIndex];
          const createdModule = await courseService.createModule(course.id, {
            title: plannedModule.title,
            description: plannedModule.description || undefined,
            order_index: moduleIndex + 1,
          });
          for (let lessonIndex = 0; lessonIndex < plannedModule.lessons.length; lessonIndex++) {
            await courseService.createLesson(course.id, createdModule.id, {
              title: plannedModule.lessons[lessonIndex].title,
              order_index: lessonIndex + 1,
            });
          }
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to add planned curriculum.";
        sessionStorage.setItem(
          "adadinext:course-notice",
          JSON.stringify({
            type: "error",
            message: `Your course "${course.title}" was created as a draft, but some planned modules or lessons could not be added (${message}). Add them from the Curriculum tab.`,
          }),
        );
        router.push(ROUTES.EDUCATOR_COURSE_MANAGE(course.id));
        return;
      }

      if (options?.submitForReview) {
        try {
          if (providerType === "independent") {
            await courseService.submitCourseForReview(course.id);
          } else {
            await courseService.submitCourseForInstitutionReview(course.id);
          }
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Failed to submit for review.";
          sessionStorage.setItem(
            "adadinext:course-notice",
            JSON.stringify({
              type: "error",
              message: `Your course "${course.title}" was created as a draft, but submitting it for review failed (${message}). You can submit it from the Review tab once ready.`,
            }),
          );
        }
      }

      router.push(ROUTES.EDUCATOR_COURSE_MANAGE(course.id));
    } catch (err: unknown) {
      // Course creation itself failed — nothing was created, so stay on
      // the wizard with an inline error instead of a false redirect.
      setSubmitError(
        err instanceof Error ? err.message : "Failed to create course",
      );
    } finally {
      setLoading(false);
    }
  };

  // Loading state
  if (!refsLoaded) {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        <header className="border-b border-[#E2E8F0] bg-white/90">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[8px] bg-orange-50 dark:bg-orange-950/30 flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-primary-hover" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-[#1E293B]">
                  Create Course
                </h1>
                <p className="text-xs text-[#475569]">
                  Educator Workspace
                </p>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-8 shadow-sm">
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-12 h-12 rounded-[12px] bg-orange-50 dark:bg-orange-950/30 flex items-center justify-center mb-4">
                <Loader2 className="w-6 h-6 text-primary-hover animate-spin" />
              </div>

              <p className="text-sm font-semibold text-[#1E293B]">
                Preparing your workspace
              </p>

              <p className="text-sm text-[#475569] mt-1">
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
    <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/90 backdrop-blur-xl">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href={ROUTES.EDUCATOR_COURSES}
              className="flex items-center justify-center w-10 h-10 rounded-[8px] border border-slate-200 dark:border-slate-700 bg-white text-[#475569] hover:text-primary-hover hover:border-orange-200 dark:hover:border-orange-900 transition-all shrink-0"
              aria-label="Back to my courses"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>

            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <BookOpen className="w-3.5 h-3.5 text-primary-hover" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-primary-hover">
                  Educator Workspace
                </span>
              </div>

              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[#1E293B] font-heading truncate">
                Create Course
              </h1>
            </div>
          </div>

          <Link
            href={ROUTES.EDUCATOR_COURSES}
            className="hidden sm:inline-flex items-center gap-2 text-sm font-medium text-[#475569] hover:text-slate-900 dark:hover:text-white transition-colors shrink-0"
          >
            Cancel
          </Link>
        </div>
      </div>
    </header>
  );

  // Institution membership is only required for institution courses.
  // An educator with no institution can still open the wizard and
  // choose the independent path — the form explains that the backend
  // does not support it yet, instead of this page blocking them
  // outright. The banner below (rendered in the main return) carries
  // the same message when it applies.

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <PageHeader />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* Page introduction */}
        <section className="mb-8">
          <div className="flex items-center gap-2 text-sm text-[#475569]">
            <Link
              href={ROUTES.EDUCATOR_COURSES}
              className="hover:text-primary-hover transition-colors"
            >
              My Courses
            </Link>

            <span>/</span>

            <span className="text-[#1E293B] font-medium">
              New Course
            </span>
          </div>

          <div className="mt-5">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-50 dark:bg-orange-950/30 border border-orange-100 dark:border-orange-900/40 text-primary-hover text-xs font-semibold mb-3">
              <GraduationCap className="w-3.5 h-3.5" />
              Course Creation
            </div>

            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1E293B] font-heading">
              Create something <span className="text-primary-hover">great.</span>
            </h2>

            <p className="text-sm sm:text-base text-[#475569] mt-2 leading-relaxed max-w-xl">
              Share your knowledge with learners. Start by giving your course a
              title, description, and the details learners need to get started.
            </p>
          </div>
        </section>

        {/* Form notifications */}
        {institutionError && (
          <div className="mb-5 flex items-start gap-3 p-4 rounded-[8px] border border-amber-200 dark:border-amber-900/40 bg-amber-50/70 dark:bg-amber-950/20">
            <Building2 className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />

            <div>
              <p className="text-sm font-semibold text-amber-800 dark:text-amber-400">
                No institution membership found
              </p>

              <p className="text-sm text-amber-700 dark:text-amber-400/80 mt-1">
                {institutionError} You can still create a course under an
                institution once you are added to one — or choose
                “Independent educator” in the form below to see what is
                needed for that path.
              </p>
            </div>
          </div>
        )}

        {categoriesLoading && (
          <div className="mb-5 flex items-center gap-3 p-4 rounded-[8px] border border-[#E2E8F0] bg-white">
            <Loader2 className="w-4 h-4 text-primary-hover animate-spin shrink-0" />

            <div>
              <p className="text-sm font-medium text-[#1E293B]">
                Loading course categories
              </p>

              <p className="text-xs text-[#475569] mt-0.5">
                Preparing the available categories...
              </p>
            </div>
          </div>
        )}

        {categoriesError && (
          <div className="mb-5 flex items-start gap-3 p-4 rounded-[8px] border border-amber-200 dark:border-amber-900/40 bg-amber-50/70 dark:bg-amber-950/20">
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

        {submitError && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-3 p-4 rounded-[8px] border border-[#DC2626]/25 bg-white"
          >
            <AlertCircle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#1E293B]">
                Could not create course
              </p>

              <p className="text-sm text-[#475569] mt-1">{submitError}</p>

              <button
                type="button"
                onClick={() => setSubmitError(null)}
                className="mt-2 text-sm font-bold text-[#C2410C] hover:underline"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Main form container */}
        <section className="rounded-[12px] border border-slate-200/80 dark:border-slate-800 bg-white shadow-sm overflow-hidden">
          {/* Accent */}
          <div className="h-1 bg-[#FF7A00]" />

          <div className="p-4 sm:p-6 lg:p-8">
            <CourseForm
              institutions={institutions}
              categories={categories}
              onSubmit={handleSubmit}
              loading={loading}
              mode="create"
              wizard
            />
          </div>
        </section>

        {/* Bottom information */}
        <div className="mt-5 flex items-start gap-3 px-1">
          <div className="w-8 h-8 rounded-lg bg-orange-50 dark:bg-orange-950/30 flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4 text-primary-hover" />
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Three steps to a course
            </p>

            <p className="text-xs leading-5 text-[#475569] mt-1">
              Add your course info, provider and audience, plan the
              curriculum tree, then review readiness. You can create the
              course as a draft at any point, or submit it for review
              (institution review first for institution courses, platform
              review directly for independent courses) once all five
              readiness checks pass. Educators cannot self-publish.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
