"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Plus,
  Pencil,
  Trash2,
  Layers,
  FileText,
  Loader2,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Clock,
  Lock,
  Send,
  ChevronRight,
  GraduationCap,
  X,
  Sparkles,
  Check,
  XCircle,
  HelpCircle,
} from "lucide-react";

import { useAuth } from "@/store/AuthContext";
import { courseService, type ApiError, type PublishValidationError } from "@/features/course/services";
import { CourseMaterialForm } from "@/features/course/components/CourseMaterialForm";
import { CourseMaterialList } from "@/features/course/components/CourseMaterialList";
import {
  StatusBadge,
  type CourseStatus,
} from "@/features/course/components/StatusBadge";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import type { CourseModule, Lesson, LessonMaterial } from "@/types/course";

interface ModuleFormData {
  title: string;
  description: string;
  order_index: number;
}

interface SelectedLesson {
  courseId: string;
  moduleId: string;
  lessonId: string;
}

interface ReadinessCheck {
  label: string;
  met: boolean;
  detail?: string;
  actionHref?: string;
  actionLabel?: string;
}

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-[#FF6000] focus:ring-4 focus:ring-orange-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-white";

const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.98]";

export default function EducatorCourseManagePage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { isAuthenticated, activeRole } = useAuth();

  const [modules, setModules] = useState<CourseModule[]>([]);
  const [lessonsByModule, setLessonsByModule] = useState<Map<string, Lesson[]>>(
    new Map(),
  );
  const [materialsByLesson, setMaterialsByLesson] = useState<
    Map<string, LessonMaterial[]>
  >(new Map());

  const [courseData, setCourseData] = useState<{
    title: string;
    description: string;
    category_id?: string;
  } | null>(null);
  const [courseStatus, setCourseStatus] = useState<string>("draft");
  const [reviewFeedback, setReviewFeedback] = useState("");

  const [loading, setLoading] = useState(true);
  const [materialsLoading, setMaterialsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [showModuleForm, setShowModuleForm] = useState(false);
  const [editingModuleId, setEditingModuleId] = useState<string | null>(null);

  const [moduleForm, setModuleForm] = useState<ModuleFormData>({
    title: "",
    description: "",
    order_index: 1,
  });

  const [selectedLesson, setSelectedLesson] = useState<SelectedLesson | null>(
    null,
  );

  // Confirmation modal states
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showDeleteModuleModal, setShowDeleteModuleModal] = useState<string | null>(null);
  const [showDeleteMaterialModal, setShowDeleteMaterialModal] = useState<{ moduleId: string; lessonId: string; materialId: string } | null>(null);

  const canEdit =
    courseStatus !== "pending_review" &&
    courseStatus !== "rejected" &&
    courseStatus !== "archived";

  // --------------------------------------------------
  // Fetch course + modules
  // --------------------------------------------------

  const fetchModules = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [courseData, moduleList] = await Promise.all([
        courseService.getCourse(id),
        courseService.listCourseModules(id),
      ]);

      setCourseData({
        title: courseData.title,
        description: courseData.description,
        category_id: courseData.category_id,
      });
      setCourseStatus(courseData.status);
      setReviewFeedback(courseData.review_feedback || "");

      setModules([...moduleList].sort((a, b) => a.order_index - b.order_index));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load course.");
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

    fetchModules();
  }, [isAuthenticated, activeRole, fetchModules, router]);

  // --------------------------------------------------
  // Fetch lessons + materials
  // --------------------------------------------------

  useEffect(() => {
    if (!isAuthenticated || activeRole !== "educator") return;

    let cancelled = false;

    const loadLessonsAndMaterials = async () => {
      setMaterialsLoading(true);

      try {
        const moduleResults = await Promise.all(
          modules.map(async (module) => ({
            moduleId: module.id,
            lessons: await courseService.listLessons(id, module.id),
          })),
        );

        if (cancelled) return;

        const lessonMap = new Map<string, Lesson[]>();

        moduleResults.forEach(({ moduleId, lessons }) => {
          lessonMap.set(moduleId, lessons);
        });

        setLessonsByModule(lessonMap);

        const allLessons = moduleResults.flatMap(({ moduleId, lessons }) =>
          lessons.map((lesson) => ({ moduleId, lesson })),
        );

        const materialResults = await Promise.all(
          allLessons.map(async ({ moduleId, lesson }) => ({
            lessonId: lesson.id,
            materials: await courseService.listLessonMaterials(
              id,
              moduleId,
              lesson.id,
            ),
          })),
        );

        if (cancelled) return;

        const materialMap = new Map<string, LessonMaterial[]>();

        materialResults.forEach(({ lessonId, materials }) => {
          materialMap.set(lessonId, materials);
        });

        setMaterialsByLesson(materialMap);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load lessons or materials.",
          );
        }
      } finally {
        if (!cancelled) setMaterialsLoading(false);
      }
    };

    loadLessonsAndMaterials();

    return () => {
      cancelled = true;
    };
  }, [modules, id, isAuthenticated, activeRole]);

  // --------------------------------------------------
  // Submit for institution review
  // --------------------------------------------------

  const handleSubmitForInstitutionReview = () => {
    setShowSubmitModal(true);
  };

  const handleSubmitConfirm = async () => {
    const isResubmission = courseStatus === "revision_required";
    const action = isResubmission ? "resubmit for review" : "submit for institution review";

    setShowSubmitModal(false);
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const submittedCourse = await courseService.submitCourseForInstitutionReview(id);

      setCourseStatus(submittedCourse.status);
      setReviewFeedback(submittedCourse.review_feedback || "");

      setShowModuleForm(false);
      setSelectedLesson(null);

      setSuccess(
        isResubmission
          ? "Your course has been resubmitted for institution review."
          : "Your course has been submitted for institution review.",
      );
    } catch (err) {
      const apiError = err as ApiError;
      if (apiError.validationErrors) {
        setError(formatValidationErrors(apiError.validationErrors));
      } else {
        setError(
          err instanceof Error ? err.message : `Failed to ${action} course.`,
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  // --------------------------------------------------
  // Module form
  // --------------------------------------------------

  const openCreateModuleForm = () => {
    setEditingModuleId(null);

    setModuleForm({
      title: "",
      description: "",
      order_index: modules.length + 1,
    });

    setShowModuleForm(true);
    setError(null);
    setSuccess(null);
  };

  const openEditModuleForm = (module: CourseModule) => {
    setEditingModuleId(module.id);

    setModuleForm({
      title: module.title,
      description: module.description || "",
      order_index: module.order_index,
    });

    setShowModuleForm(true);
    setError(null);
    setSuccess(null);
  };

  const closeModuleForm = () => {
    setShowModuleForm(false);
    setEditingModuleId(null);
  };

  const handleModuleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!moduleForm.title.trim()) {
      setError("Module title is required.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const payload = {
        title: moduleForm.title.trim(),
        description: moduleForm.description.trim(),
        order_index: Number(moduleForm.order_index),
      };

      if (editingModuleId) {
        await courseService.updateModule(id, editingModuleId, payload);
        setSuccess("Module updated successfully.");
      } else {
        await courseService.createModule(id, payload);
        setSuccess("Module created successfully.");
      }

      closeModuleForm();
      await fetchModules();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save module.");
    } finally {
      setSubmitting(false);
    }
  };

  // --------------------------------------------------
  // Delete module
  // --------------------------------------------------

  const handleDeleteModule = (moduleId: string) => {
    setShowDeleteModuleModal(moduleId);
  };

  const handleDeleteModuleConfirm = async (moduleId: string) => {
    setShowDeleteModuleModal(null);
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      await courseService.deleteModule(id, moduleId);

      setModules((prev) => prev.filter((module) => module.id !== moduleId));

      setLessonsByModule((prev) => {
        const next = new Map(prev);
        next.delete(moduleId);
        return next;
      });

      setSuccess("Module deleted successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete module.");
    } finally {
      setSubmitting(false);
    }
  };

  // --------------------------------------------------
  // Create lesson material
  // --------------------------------------------------

  const handleCreateMaterial = async (data: {
    title: string;
    file_url: string;
    file_type: string;
  }) => {
    if (!selectedLesson) return;

    setError(null);
    setSuccess(null);

    try {
      const createdMaterial = await courseService.createLessonMaterial(
        selectedLesson.courseId,
        selectedLesson.moduleId,
        selectedLesson.lessonId,
        data,
      );

      setMaterialsByLesson((prev) => {
        const next = new Map(prev);
        const existing = next.get(selectedLesson.lessonId) || [];

        next.set(selectedLesson.lessonId, [...existing, createdMaterial]);

        return next;
      });

      setSelectedLesson(null);
      setSuccess("Material added successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add material.");
      throw err;
    }
  };

  // --------------------------------------------------
  // Delete material
  // --------------------------------------------------

  const handleRemoveMaterial = (
    moduleId: string,
    lessonId: string,
    materialId: string,
  ) => {
    setShowDeleteMaterialModal({ moduleId, lessonId, materialId });
  };

  const handleDeleteMaterialConfirm = async (
    moduleId: string,
    lessonId: string,
    materialId: string,
  ) => {
    setShowDeleteMaterialModal(null);
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      await courseService.deleteLessonMaterial(
        id,
        moduleId,
        lessonId,
        materialId,
      );

      setMaterialsByLesson((prev) => {
        const next = new Map(prev);

        next.set(
          lessonId,
          (next.get(lessonId) || []).filter(
            (material) => material.id !== materialId,
          ),
        );

        return next;
      });

      setSuccess("Material removed successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to remove material.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  // --------------------------------------------------
  // Derived counts
  // --------------------------------------------------

  const totalLessons = Array.from(lessonsByModule.values()).reduce(
    (total, lessons) => total + lessons.length,
    0,
  );

  const totalMaterials = Array.from(materialsByLesson.values()).reduce(
    (total, materials) => total + materials.length,
    0,
  );

  // --------------------------------------------------
  // Publishing readiness checks
  // --------------------------------------------------

  const readinessChecks = useMemo<ReadinessCheck[]>(() => {
    const hasTitle = courseData?.title != null && courseData.title.trim().length > 0;
    const hasDescription = courseData?.description != null && courseData.description.trim().length > 0;
    const hasCategory = courseData?.category_id != null;

    const checks: ReadinessCheck[] = [
      {
        label: "Course title",
        met: hasTitle,
        detail: hasTitle ? "Title is set" : "Title is required to publish",
        actionHref: hasTitle ? undefined : `/educator/courses/${id}/edit`,
        actionLabel: hasTitle ? undefined : "Edit course details",
      },
      {
        label: "Course description",
        met: hasDescription,
        detail: hasDescription ? "Description is set" : "Description is required to publish",
        actionHref: hasDescription ? undefined : `/educator/courses/${id}/edit`,
        actionLabel: hasDescription ? undefined : "Edit course details",
      },
      {
        label: "Course category",
        met: hasCategory,
        detail: hasCategory ? "Category is selected" : "A category must be selected",
        actionHref: hasCategory ? undefined : `/educator/courses/${id}/edit`,
        actionLabel: hasCategory ? undefined : "Edit course details",
      },
      {
        label: "At least one module",
        met: modules.length > 0,
        detail: modules.length === 0
          ? "Create at least one module"
          : `${modules.length} module${modules.length !== 1 ? "s" : ""} created`,
        actionHref: undefined,
        actionLabel: undefined,
      },
      {
        label: "At least one lesson in a module",
        met: totalLessons > 0,
        detail: totalLessons === 0
          ? "Add lessons to your modules"
          : `${totalLessons} lesson${totalLessons !== 1 ? "s" : ""} across modules`,
        actionHref:
          totalLessons === 0 && modules.length > 0
            ? `/educator/courses/${id}/modules/${modules[0].id}`
            : undefined,
        actionLabel: totalLessons === 0 && modules.length > 0 ? "Add lesson" : undefined,
      },
    ];
    return checks;
  }, [id, modules.length, totalLessons, courseData]);

  const pendingChecks = readinessChecks.filter((check) => !check.met).length;

  // --------------------------------------------------
  // Validation error formatting
  // --------------------------------------------------

  const formatValidationErrors = (errors: PublishValidationError): string => {
    const messages: string[] = [];
    if (errors.missing_title) messages.push("Course title is required");
    if (errors.missing_description) messages.push("Course description is required");
    if (errors.missing_category) messages.push("A category must be selected");
    if (errors.missing_modules) messages.push("At least one module is required");
    if (errors.missing_lessons) messages.push("At least one lesson is required in a module");
    return messages.join("\n");
  };

  // --------------------------------------------------
  // Auth/loading
  // --------------------------------------------------

  if (!isAuthenticated || activeRole !== "educator") {
    return null;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="animate-pulse space-y-6">
            <div className="h-8 w-56 rounded-lg bg-slate-200 dark:bg-slate-800" />
            <div className="h-40 rounded-3xl bg-slate-200 dark:bg-slate-800" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800" />
              <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800" />
              <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800" />
            </div>
            <div className="h-64 rounded-3xl bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      </div>
    );
  }

  // --------------------------------------------------
  // Main page
  // --------------------------------------------------

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/85 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/85">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/educator/courses"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-all hover:border-orange-200 hover:bg-orange-50 hover:text-[#FF6000] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-orange-950/20"
              aria-label="Back to my courses"
            >
              <ArrowLeft size={18} />
            </Link>

            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                Course Management
              </h1>
              <p className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block">
                Manage your learning content
              </p>
            </div>
          </div>

          <Link
            href={`/educator/courses/${id}/edit`}
            className={`${buttonBase} border border-slate-200 bg-white text-slate-700 hover:border-orange-200 hover:bg-orange-50 hover:text-[#FF6000] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800`}
          >
            <Pencil size={15} />
            <span className="hidden sm:inline">Edit Course Details</span>
            <span className="sm:hidden">Edit Course</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Breadcrumb */}
        <div className="mb-6 flex items-center gap-2 text-sm">
          <Link
            href="/educator/courses"
            className="font-medium text-slate-400 transition hover:text-[#FF6000]"
          >
            My Courses
          </Link>
          <ChevronRight size={14} className="text-slate-300" />
          <span className="font-medium text-slate-700 dark:text-slate-300">
            Course Management
          </span>
        </div>

        {/* Page intro */}
        <div className="mb-7">
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-orange-100 bg-orange-50 px-2.5 py-1 text-xs font-semibold text-[#FF6000] dark:border-orange-900/40 dark:bg-orange-950/30">
            <Sparkles size={13} />
            Course workspace
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Build your curriculum
          </h2>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
            Organize your course into modules, lessons, and learning materials.
            Keep everything structured and ready for your students.
          </p>
        </div>

        {/* Alerts */}
        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 shrink-0" size={18} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">Something went wrong</p>
              <p className="mt-1 text-sm">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => setError(null)}
              className="rounded-lg p-1 transition hover:bg-red-100 dark:hover:bg-red-900/30"
              aria-label="Dismiss error"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-5 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300"
          >
            <CheckCircle2 className="mt-0.5 shrink-0" size={18} />
            <p className="flex-1 text-sm font-medium">{success}</p>
            <button
              type="button"
              onClick={() => setSuccess(null)}
              className="rounded-lg p-1 transition hover:bg-emerald-100 dark:hover:bg-emerald-900/30"
              aria-label="Dismiss success message"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Course status */}
        <section className="relative mb-6 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="absolute left-0 top-0 h-full w-1 bg-[#FF6000]" />

          <div className="p-5 sm:p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <GraduationCap size={15} />
                  Course status
                </div>

                <StatusBadge status={courseStatus as CourseStatus} size="md" />
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                {courseStatus === "draft" && (
                  <button
                    type="button"
                    onClick={handleSubmitForInstitutionReview}
                    disabled={submitting}
                    className={`${buttonBase} bg-[#FF6000] text-white shadow-lg shadow-orange-500/15 hover:bg-[#E85500]`}
                  >
                    {submitting ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Send size={16} />
                    )}
                    {submitting ? "Submitting..." : "Submit for Institution Review"}
                  </button>
                )}

                {courseStatus === "revision_required" && (
                  <button
                    type="button"
                    onClick={handleSubmitForInstitutionReview}
                    disabled={submitting}
                    className={`${buttonBase} bg-[#FF6000] text-white shadow-lg shadow-orange-500/15 hover:bg-[#E85500]`}
                  >
                    {submitting ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <RefreshCw size={16} />
                    )}
                    {submitting ? "Resubmitting..." : "Resubmit for Institution Review"}
                  </button>
                )}

                {courseStatus === "pending_review" && (
                  <div className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-300">
                    <Clock size={16} />
                    Awaiting review
                  </div>
                )}

                {courseStatus === "published" && (
                  <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-300">
                    <CheckCircle2 size={16} />
                    Published
                  </div>
                )}

                {courseStatus === "rejected" && (
                  <div className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300">
                    <AlertCircle size={16} />
                    Rejected
                  </div>
                )}

                {courseStatus === "archived" && (
                  <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    <Lock size={16} />
                    Archived
                  </div>
                )}
              </div>
            </div>

            {/* Feedback */}
            {(courseStatus === "revision_required" ||
              courseStatus === "rejected") &&
              reviewFeedback && (
                <div className="mt-5 rounded-2xl border border-amber-200/70 bg-amber-50/70 p-4 dark:border-amber-900/40 dark:bg-amber-950/20 sm:p-5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                      <AlertCircle size={17} />
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Review Feedback
                      </h3>
                      <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-600 dark:text-slate-300">
                        {reviewFeedback}
                      </p>
                    </div>
                  </div>
                </div>
              )}

            {/* Status guidance */}
            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
              {courseStatus === "draft" && (
                <p className="text-sm leading-6 text-slate-500 dark:text-slate-400">
                  Your course is a draft. Complete your modules and lessons,
                  then submit it for review when you&apos;re ready.
                </p>
              )}

              {courseStatus === "revision_required" && (
                <p className="text-sm leading-6 text-slate-500 dark:text-slate-400">
                  Make the requested changes, update your course content, and
                  resubmit it for review.
                </p>
              )}

              {courseStatus === "pending_review" && (
                <p className="text-sm leading-6 text-slate-500 dark:text-slate-400">
                  Your course is being reviewed. Editing modules, lessons, and
                  materials is disabled until the review is complete.
                </p>
              )}

              {courseStatus === "published" && (
                <p className="text-sm leading-6 text-slate-500 dark:text-slate-400">
                  Your course is published and available to learners.
                </p>
              )}

              {courseStatus === "rejected" && (
                <p className="text-sm leading-6 text-slate-500 dark:text-slate-400">
                  This course has been rejected. Course content editing is
                  currently disabled.
                </p>
              )}

              {courseStatus === "archived" && (
                <p className="text-sm leading-6 text-slate-500 dark:text-slate-400">
                  This course is archived. Content management is currently
                  disabled.
                </p>
              )}
            </div>

            {/* Publishing Readiness Checklist */}
            {(courseStatus === "draft" || courseStatus === "revision_required") && (
              <div className="mt-6 border-t border-slate-100 pt-6 dark:border-slate-800">
                <div className="flex items-center gap-2 mb-4">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 text-[#FF6000] dark:bg-orange-950/30">
                    <Check size={17} />
                  </div>
                  <h3 className="font-bold text-slate-900 dark:text-white">
                    Publishing Readiness
                  </h3>
                  <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-xs font-semibold text-[#FF6000] dark:border-orange-900/40 dark:bg-orange-950/30">
                    {readinessChecks.filter((c) => c.met).length} / {readinessChecks.length} ready
                  </span>
                </div>

                <div className="space-y-3" role="list" aria-label="Publishing requirements">
                  {readinessChecks.map((check, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-3 p-3 rounded-xl border transition-colors
                        {check.met
                          ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/30 dark:bg-emerald-950/10'
                          : 'border-red-200 bg-red-50/50 dark:border-red-900/30 dark:bg-red-950/10'}"
                      role="listitem"
                    >
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors
                        {check.met
                          ? 'border-emerald-500 bg-emerald-500 text-white'
                          : 'border-red-400 bg-transparent text-red-500'}">
                        {check.met ? (
                          <Check size={10} />
                        ) : (
                          <XCircle size={10} />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium
                          {check.met ? 'text-emerald-800 dark:text-emerald-300' : 'text-red-800 dark:text-red-300'}">
                          {check.label}
                        </p>
                        <p className="mt-0.5 text-sm
                          {check.met ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}">
                          {check.detail}
                        </p>
                        {check.actionHref && check.actionLabel && (
                          <Link
                            href={check.actionHref}
                            className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#FF6000] hover:underline"
                          >
                            {check.actionLabel}
                            <ChevronRight size={12} />
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {pendingChecks > 0 && (
                  <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/40 dark:bg-red-950/20">
                    <div className="flex items-start gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300">
                        <HelpCircle size={17} />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          Cannot submit for review yet
                        </p>
                        <p className="mt-1 text-sm text-red-700 dark:text-red-400">
                          Complete the {pendingChecks} remaining requirement{pendingChecks !== 1 ? "s" : ""} above before submitting your course for review.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

          </div>
        </section>

        {/* Statistics */}
        <section className="mb-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 sm:p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  Modules
                </p>
                <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {modules.length}
                </p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-[#FF6000] transition-transform group-hover:scale-105 dark:bg-orange-950/30">
                <Layers size={20} />
              </div>
            </div>
            <div className="mt-3 text-xs text-slate-400">Course sections</div>
          </div>

          <div className="group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 sm:p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  Lessons
                </p>
                <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {totalLessons}
                </p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-transform group-hover:scale-105 dark:bg-blue-950/30 dark:text-blue-400">
                <BookOpen size={20} />
              </div>
            </div>
            <div className="mt-3 text-xs text-slate-400">Learning sessions</div>
          </div>

          <div className="group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 sm:p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  Materials
                </p>
                <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {totalMaterials}
                </p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600 transition-transform group-hover:scale-105 dark:bg-violet-950/30 dark:text-violet-400">
                <FileText size={20} />
              </div>
            </div>
            <div className="mt-3 text-xs text-slate-400">
              Resources attached
            </div>
          </div>
        </section>

        {/* Curriculum */}
        <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          {/* Section header */}
          <div className="border-b border-slate-100 p-5 dark:border-slate-800 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-[#FF6000] dark:bg-orange-950/30">
                    <Layers size={17} />
                  </div>
                  <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                    Course Curriculum
                  </h2>
                </div>

                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  Structure your content into modules, lessons, and materials.
                </p>
              </div>

              {canEdit ? (
                <button
                  type="button"
                  onClick={openCreateModuleForm}
                  disabled={submitting}
                  className={`${buttonBase} bg-[#FF6000] text-white shadow-md shadow-orange-500/15 hover:bg-[#E85500]`}
                >
                  <Plus size={17} />
                  Add Module
                </button>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  <Lock size={14} />
                  Editing disabled
                </div>
              )}
            </div>
          </div>

          {/* Module form */}
          {canEdit && showModuleForm && (
            <div className="border-b border-slate-100 bg-orange-50/40 p-5 dark:border-slate-800 dark:bg-orange-950/10 sm:p-6">
              <form
                onSubmit={handleModuleSubmit}
                className="mx-auto max-w-3xl space-y-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {editingModuleId ? "Edit Module" : "Create a Module"}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Define a section of your course curriculum.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={closeModuleForm}
                    disabled={submitting}
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-white hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
                    aria-label="Close form"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div>
                  <label
                    htmlFor="module-title"
                    className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Module title <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="module-title"
                    type="text"
                    value={moduleForm.title}
                    onChange={(e) =>
                      setModuleForm((prev) => ({
                        ...prev,
                        title: e.target.value,
                      }))
                    }
                    required
                    maxLength={200}
                    placeholder="e.g. Introduction to Programming"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="module-description"
                    className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Description
                  </label>
                  <textarea
                    id="module-description"
                    value={moduleForm.description}
                    onChange={(e) =>
                      setModuleForm((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    rows={3}
                    maxLength={2000}
                    placeholder="Describe what learners will cover in this module..."
                    className={`${inputClass} resize-y`}
                  />
                </div>

                <div className="max-w-xs">
                  <label
                    htmlFor="module-order"
                    className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Module order
                  </label>
                  <input
                    id="module-order"
                    type="number"
                    min={0}
                    value={moduleForm.order_index}
                    onChange={(e) =>
                      setModuleForm((prev) => ({
                        ...prev,
                        order_index: Number(e.target.value),
                      }))
                    }
                    className={inputClass}
                  />
                </div>

                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeModuleForm}
                    disabled={submitting}
                    className={`${buttonBase} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800`}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={submitting || !moduleForm.title.trim()}
                    className={`${buttonBase} bg-[#FF6000] text-white hover:bg-[#E85500]`}
                  >
                    {submitting && (
                      <Loader2 size={16} className="animate-spin" />
                    )}
                    {submitting
                      ? "Saving..."
                      : editingModuleId
                        ? "Save Changes"
                        : "Create Module"}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Module list */}
          <div className="p-4 sm:p-6">
            {modules.length === 0 ? (
              <div className="py-12">
                <div className="mx-auto max-w-md text-center">
                  <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-50 dark:bg-orange-950/30">
                    <Layers size={28} className="text-[#FF6000]" />
                  </div>
                  <h3 className="mb-2 text-lg font-bold text-slate-900 dark:text-white">
                    No modules yet
                  </h3>
                  <p className="mb-6 text-sm text-slate-500 dark:text-slate-400">
                    Modules are the top-level sections of your course curriculum.
                    Create your first module to start organizing your lessons.
                  </p>
                  {canEdit && !showModuleForm && (
                    <button
                      type="button"
                      onClick={openCreateModuleForm}
                      className={`${buttonBase} bg-[#FF6000] text-white shadow-md shadow-orange-500/15 hover:bg-[#E85500] w-full sm:w-auto`}
                    >
                      <Plus size={17} />
                      Create Your First Module
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {modules.map((module, index) => {
                  const lessons = lessonsByModule.get(module.id) || [];

                  return (
                    <article
                      key={module.id}
                      className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition-all duration-200 hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
                    >
                      {/* Module header */}
                      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                        <div className="flex min-w-0 items-start gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-sm font-bold text-[#FF6000] ring-1 ring-orange-100 dark:bg-orange-950/30 dark:ring-orange-900/30">
                            {String(index + 1).padStart(2, "0")}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-bold text-slate-900 dark:text-white">
                                {module.title}
                              </h3>

                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                Module {index + 1}
                              </span>
                            </div>

                            {module.description && (
                              <p className="mt-1.5 text-sm leading-5 text-slate-500 dark:text-slate-400">
                                {module.description}
                              </p>
                            )}

                            <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                              <span className="inline-flex items-center gap-1.5">
                                <BookOpen size={13} />
                                {lessons.length}{" "}
                                {lessons.length === 1 ? "lesson" : "lessons"}
                              </span>

                              <span className="h-1 w-1 rounded-full bg-slate-300" />

                              <span>
                                {lessons.reduce(
                                  (total, lesson) =>
                                    total +
                                    (materialsByLesson.get(lesson.id)?.length ||
                                      0),
                                  0,
                                )}{" "}
                                materials
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                          {canEdit && (
                            <>
                              <Link
                                href={`/educator/courses/${id}/modules/${module.id}`}
                                className={`${buttonBase} border border-orange-200 bg-orange-50 text-[#FF6000] hover:border-orange-300 hover:bg-orange-100 dark:border-orange-900/50 dark:bg-orange-950/20 dark:hover:bg-orange-950/40`}
                              >
                                <BookOpen size={15} />
                                Manage Lessons
                              </Link>

                              <button
                                type="button"
                                onClick={() => openEditModuleForm(module)}
                                disabled={submitting}
                                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#FF6000] disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-orange-950/20"
                                aria-label={`Edit ${module.title}`}
                                title="Edit module"
                              >
                                <Pencil size={15} />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteModule(module.id)}
                                disabled={submitting}
                                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-red-950/20"
                                aria-label={`Delete ${module.title}`}
                                title="Delete module"
                              >
                                <Trash2 size={15} />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Lessons */}
                      <div className="border-t border-slate-100 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/20 sm:p-5">
                        <div className="mb-4 flex items-center justify-between">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Module Lessons
                          </h4>

                          {materialsLoading && (
                            <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                              <Loader2 size={13} className="animate-spin" />
                              Loading content
                            </span>
                          )}
                        </div>

                        {lessons.length === 0 ? (
                          <div className="rounded-xl border-2 border-dashed border-slate-200 bg-white px-4 py-8 text-center dark:border-slate-700 dark:bg-slate-900">
                            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 dark:bg-orange-950/30">
                              <BookOpen size={22} className="text-[#FF6000]" />
                            </div>

                            <p className="mb-1 text-sm font-semibold text-slate-900 dark:text-white">
                              No lessons in this module yet
                            </p>

                            <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
                              Lessons contain the actual learning content. Add your first lesson to start building this module.
                            </p>

                            {canEdit && (
                              <Link
                                href={`/educator/courses/${id}/modules/${module.id}`}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF6000] text-white text-sm font-semibold shadow-md shadow-orange-500/15 hover:bg-[#E85500] transition-all"
                              >
                                <Plus size={14} />
                                Add Your First Lesson
                              </Link>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {lessons.map((lesson, lessonIndex) => {
                              const materials =
                                materialsByLesson.get(lesson.id) || [];

                              return (
                                <div
                                  key={lesson.id}
                                  className="rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
                                >
                                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                    <div className="flex min-w-0 items-start gap-3">
                                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                        {lessonIndex + 1}
                                      </div>

                                      <div className="min-w-0">
                                        <h5 className="font-semibold text-slate-800 dark:text-slate-200">
                                          {lesson.title}
                                        </h5>

                                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                          {materials.length}{" "}
                                          {materials.length === 1
                                            ? "resource"
                                            : "resources"}
                                        </p>
                                      </div>
                                    </div>

                                    {canEdit && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setSelectedLesson({
                                            courseId: id,
                                            moduleId: module.id,
                                            lessonId: lesson.id,
                                          })
                                        }
                                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-orange-50 px-3 py-2 text-xs font-semibold text-[#FF6000] transition hover:bg-orange-100 dark:bg-orange-950/30 dark:hover:bg-orange-950/50"
                                      >
                                        <Plus size={14} />
                                        Add Material
                                      </button>
                                    )}
                                  </div>

                                  {/* Materials */}
                                  <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                                    <CourseMaterialList
                                      materials={materials}
                                      lessonTitle={lesson.title}
                                      onRemove={
                                        canEdit
                                          ? (materialId) =>
                                              handleRemoveMaterial(
                                                module.id,
                                                lesson.id,
                                                materialId,
                                              )
                                          : undefined
                                      }
                                      showAddMaterial={
                                        canEdit
                                          ? () =>
                                              setSelectedLesson({
                                                courseId: id,
                                                moduleId: module.id,
                                                lessonId: lesson.id,
                                              })
                                          : undefined
                                      }
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Add material form */}
        {selectedLesson && (
          <section className="mt-6 overflow-hidden rounded-2xl border border-orange-200/70 bg-white shadow-sm dark:border-orange-900/40 dark:bg-slate-900">
            <div className="border-b border-orange-100 bg-orange-50/50 p-4 dark:border-orange-900/30 dark:bg-orange-950/10 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-100 text-[#FF6000] dark:bg-orange-950/40">
                      <FileText size={16} />
                    </div>

                    <h2 className="font-bold text-slate-900 dark:text-white">
                      Add Learning Material
                    </h2>
                  </div>

                  <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                    Attach a resource to the selected lesson.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedLesson(null)}
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-white hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
                  aria-label="Close material form"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-6">
              <CourseMaterialForm
                lessonId={selectedLesson.lessonId}
                onCreate={handleCreateMaterial}
                onClose={() => setSelectedLesson(null)}
                initialData={null}
              />
            </div>
          </section>
        )}

        {/* Bottom guidance */}
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            <GraduationCap size={16} />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Keep your curriculum organized
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
              Organize content into modules, add lessons inside each module, and
              attach learning materials to lessons. Once your course is ready,
              submit it for institution review.
            </p>
          </div>
        </div>

        {/* Confirmation Modals */}
        <ConfirmationModal
          isOpen={showSubmitModal}
          onClose={() => setShowSubmitModal(false)}
          onConfirm={handleSubmitConfirm}
          title="Submit Course for Institution Review"
          message={
            `Are you sure you want to ${courseStatus === "revision_required" ? "resubmit" : "submit"} this course for institution review?\n\nBefore submitting, make sure:`
          }
          items={[
            "Title and description are filled in",
            "A category is selected",
            "At least one module has at least one lesson",
          ]}
          confirmLabel={courseStatus === "revision_required" ? "Resubmit" : "Submit"}
          cancelLabel="Cancel"
          variant="primary"
          loading={submitting}
          icon="warning"
        />

        {showDeleteModuleModal && (
          <ConfirmationModal
            isOpen={true}
            onClose={() => setShowDeleteModuleModal(null)}
            onConfirm={() => handleDeleteModuleConfirm(showDeleteModuleModal)}
            title="Delete Module"
            message="Delete this module and all its lessons? This action cannot be undone."
            confirmLabel="Delete"
            cancelLabel="Cancel"
            variant="danger"
            loading={submitting}
            icon="error"
          />
        )}

        {showDeleteMaterialModal && (
          <ConfirmationModal
            isOpen={true}
            onClose={() => setShowDeleteMaterialModal(null)}
            onConfirm={() =>
              handleDeleteMaterialConfirm(
                showDeleteMaterialModal.moduleId,
                showDeleteMaterialModal.lessonId,
                showDeleteMaterialModal.materialId,
              )
            }
            title="Remove Material"
            message="Are you sure you want to remove this learning material?"
            confirmLabel="Remove"
            cancelLabel="Cancel"
            variant="danger"
            loading={submitting}
            icon="error"
          />
        )}
      </main>
    </div>
  );
}
