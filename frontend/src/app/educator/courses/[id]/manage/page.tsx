"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import { EmptyState } from "@/features/course/components";
import { CourseMaterialForm } from "@/features/course/components/CourseMaterialForm";
import { CourseMaterialList } from "@/features/course/components/CourseMaterialList";
import { StatusBadge, type CourseStatus } from "@/features/course/components/StatusBadge";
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

  const [courseStatus, setCourseStatus] = useState<string>("draft");
  const [reviewFeedback, setReviewFeedback] = useState<string>("");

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
    order_index: 0,
  });

  const [selectedLesson, setSelectedLesson] = useState<SelectedLesson | null>(
    null,
  );

  // --------------------------------------------------
  // Fetch course and modules
  // --------------------------------------------------

  const fetchModules = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [courseData, moduleList] = await Promise.all([
        courseService.getCourse(id),
        courseService.listCourseModules(id),
      ]);

      setCourseStatus(courseData.status);
      setReviewFeedback(courseData.review_feedback || "");
      setModules(moduleList);
    } catch (err) {
      setError((err as Error).message || "Failed to load course.");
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
  // Fetch lessons and their materials
  // --------------------------------------------------

  // --------------------------------------------------
  // Submit for Review / Resubmit
  // --------------------------------------------------

  const handleSubmitForReview = async () => {
    const isResubmission = courseStatus === "revision_required";
    const action = isResubmission ? "resubmit for review" : "submit for review";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this course?\n\n` +
      `The backend requires:\n` +
      `• Title and description must be filled in\n` +
      `• Category must be selected\n` +
      `• At least one module with at least one lesson`
    );

    if (!confirmed) return;

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const submittedCourse = await courseService.submitCourseForReview(id);

      setCourseStatus(submittedCourse.status);
      setReviewFeedback(submittedCourse.review_feedback || "");
      setSuccess(`Course ${isResubmission ? "resubmitted" : "submitted"} for review successfully.`);
    } catch (err) {
      setError((err as Error).message || `Failed to ${action} course.`);
    } finally {
      setSubmitting(false);
    }
  };

  // --------------------------------------------------
  // Fetch lessons and their materials
  // --------------------------------------------------

  useEffect(() => {
    if (!isAuthenticated || activeRole !== "educator") return;

    let cancelled = false;

    const loadLessonsAndMaterials = async () => {
      setMaterialsLoading(true);

      try {
        const moduleResults = await Promise.all(
          modules.map(async (module) => {
            const lessons = await courseService.listLessons(id, module.id);

            return {
              moduleId: module.id,
              lessons,
            };
          }),
        );

        if (cancelled) return;

        const lessonMap = new Map<string, Lesson[]>();

        moduleResults.forEach(({ moduleId, lessons }) => {
          lessonMap.set(moduleId, lessons);
        });

        setLessonsByModule(lessonMap);

        const allLessons = moduleResults.flatMap((result) =>
          result.lessons.map((lesson) => ({
            moduleId: result.moduleId,
            lesson,
          })),
        );

        const materialResults = await Promise.all(
          allLessons.map(async ({ moduleId, lesson }) => {
            const materials = await courseService.listLessonMaterials(
              id,
              moduleId,
              lesson.id,
            );

            return {
              lessonId: lesson.id,
              materials,
            };
          }),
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
            (err as Error).message ||
              "Failed to load lessons or lesson materials.",
          );
        }
      } finally {
        if (!cancelled) {
          setMaterialsLoading(false);
        }
      }
    };

    loadLessonsAndMaterials();

    return () => {
      cancelled = true;
    };
  }, [modules, id, isAuthenticated, activeRole]);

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

      setShowModuleForm(false);
      setEditingModuleId(null);

      await fetchModules();
    } catch (err) {
      setError((err as Error).message || "Failed to save module.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteModule = async (moduleId: string) => {
    const confirmed = window.confirm("Delete this module and all its lessons?");

    if (!confirmed) return;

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
  // Delete lesson material
  // --------------------------------------------------

  const handleRemoveMaterial = async (
    moduleId: string,
    lessonId: string,
    materialId: string,
  ) => {
    const confirmed = window.confirm(
      "Are you sure you want to remove this material?",
    );

    if (!confirmed) return;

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

        const updated = (next.get(lessonId) || []).filter(
          (material) => material.id !== materialId,
        );

        next.set(lessonId, updated);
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
  // Authentication and loading states
  // --------------------------------------------------

  if (!isAuthenticated || activeRole !== "educator") {
    return null;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse h-8 w-32 rounded-full bg-slate-200" />
      </div>
    );
  }

  // --------------------------------------------------
  // Page
  // --------------------------------------------------

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200/60 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <h1 className="text-2xl font-bold text-slate-900 font-heading">
            Manage Course
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage your course modules, lessons, and materials
          </p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="mb-6 p-3 rounded-xl bg-red-50 border border-red-100 text-sm text-red-600">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 p-3 rounded-xl bg-green-50 border border-green-100 text-sm text-green-600">
            {success}
          </div>
        )}

        {/* Course status */}

        <section className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm mb-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                Course Status
              </p>

              <StatusBadge status={courseStatus as CourseStatus} size="md" />
            </div>

            <div className="flex items-center gap-3">
              {/* Edit button - disabled for pending_review */}
              {courseStatus !== "pending_review" && (
                <Link
                  href={`/educator/courses/${id}/edit`}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Edit Course
                </Link>
              )}

              {/* Review feedback display */}
              {(courseStatus === "revision_required" || courseStatus === "rejected") && reviewFeedback && (
                <div className="flex-1 w-full sm:w-auto mt-4 sm:mt-0 sm:ml-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Review Feedback
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700 max-h-24 overflow-y-auto">
                    {reviewFeedback}
                  </p>
                </div>
              )}

              {/* Actions based on status */}
              <div className="flex items-center gap-3 mt-4 sm:mt-0 w-full sm:w-auto">
                {courseStatus === "draft" && (
                  <button
                    type="button"
                    onClick={handleSubmitForReview}
                    disabled={submitting}
                    className="px-4 py-2.5 rounded-xl bg-[#FF6000] hover:bg-[#E85500] text-white text-sm font-bold shadow-md shadow-orange-500/20 transition-all active:scale-[0.98] disabled:opacity-50"
                  >
                    {submitting ? "Submitting..." : "Submit for Review"}
                  </button>
                )}

                {courseStatus === "revision_required" && (
                  <button
                    type="button"
                    onClick={handleSubmitForReview}
                    disabled={submitting}
                    className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-md shadow-blue-500/20 transition-all active:scale-[0.98] disabled:opacity-50"
                  >
                    {submitting ? "Resubmitting..." : "Resubmit for Review"}
                  </button>
                )}

                {courseStatus === "pending_review" && (
                  <span className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-semibold text-slate-500 dark:text-slate-400">
                    Under Review
                  </span>
                )}

                {courseStatus === "rejected" && (
                  <span className="px-4 py-2.5 rounded-xl bg-red-100 dark:bg-red-900/30 text-sm font-semibold text-red-700 dark:text-red-400">
                    Rejected
                  </span>
                )}

                {courseStatus === "published" && (
                  <span className="px-4 py-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                    Published
                  </span>
                )}

                {courseStatus === "archived" && (
                  <span className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-semibold text-slate-500 dark:text-slate-400">
                    Archived
                  </span>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Modules */}

        <section className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Course Modules
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Organize your course into modules and lessons.
              </p>
            </div>

            {courseStatus !== "pending_review" && courseStatus !== "rejected" && (
              <button
                type="button"
                onClick={openCreateModuleForm}
                className="px-4 py-2.5 rounded-xl bg-[#FF6000] hover:bg-[#E85500] text-white text-sm font-bold shadow-md shadow-orange-500/20 transition-all active:scale-[0.98]"
              >
                + Add Module
              </button>
            )}

            {courseStatus === "pending_review" && (
              <span className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-semibold text-slate-500 dark:text-slate-400">
                Editing disabled during review
              </span>
            )}

            {courseStatus === "rejected" && (
              <span className="px-4 py-2.5 rounded-xl bg-red-100 dark:bg-red-900/30 text-sm font-semibold text-red-700 dark:text-red-400">
                Course rejected - editing disabled
              </span>
            )}
          </div>

          {/* Module create/edit form - only show if editing allowed */}
          {(courseStatus !== "pending_review" && courseStatus !== "rejected") && showModuleForm && (
            <form
              onSubmit={handleModuleSubmit}
              className="mb-8 p-5 rounded-2xl border border-orange-200 bg-orange-50/40 space-y-4"
            >
              <h3 className="font-bold text-slate-900">
                {editingModuleId ? "Edit Module" : "Create Module"}
              </h3>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Module Title <span className="text-red-500">*</span>
                </label>

                <input
                  type="text"
                  value={moduleForm.title}
                  onChange={(e) =>
                    setModuleForm((prev) => ({
                      ...prev,
                      title: e.target.value,
                    }))
                  }
                  required
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FF6000]/50 focus:border-[#FF6000] outline-none"
                  placeholder="e.g. Introduction to Programming"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Description
                </label>

                <textarea
                  value={moduleForm.description}
                  onChange={(e) =>
                    setModuleForm((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  rows={3}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FF6000]/50 focus:border-[#FF6000] outline-none"
                  placeholder="Describe what this module covers"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Order
                </label>

                <input
                  type="number"
                  min={0}
                  value={moduleForm.order_index}
                  onChange={(e) =>
                    setModuleForm((prev) => ({
                      ...prev,
                      order_index: Number(e.target.value),
                    }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FF6000]/50 focus:border-[#FF6000] outline-none"
                />
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowModuleForm(false);
                    setEditingModuleId(null);
                  }}
                  disabled={submitting}
                  className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-[#FF6000] hover:bg-[#E85500] text-white text-sm font-bold disabled:opacity-50"
                >
                  {submitting
                    ? "Saving..."
                    : editingModuleId
                      ? "Save Changes"
                      : "Create Module"}
                </button>
              </div>
            </form>
          )}

          {modules.length === 0 ? (
            <EmptyState
              title="No modules yet"
              description="Create your first module to start organizing your course."
            />
          ) : (
            <div className="space-y-6">
              {modules.map((module) => {
                const lessons = lessonsByModule.get(module.id) || [];
                const canEditModules = courseStatus !== "pending_review" && courseStatus !== "rejected";

                return (
                  <div
                    key={module.id}
                    className="rounded-2xl border border-slate-200/80 overflow-hidden"
                  >
                    {/* Module heading */}

                    <div className="flex flex-wrap items-center justify-between gap-3 p-5 bg-slate-50">
                      <div>
                        <h3 className="font-bold text-slate-900">
                          {module.order_index}. {module.title}
                        </h3>

                        {module.description && (
                          <p className="text-sm text-slate-500 mt-1">
                            {module.description}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        {canEditModules && (
                          <>
                            <Link
                              href={`/educator/courses/${id}/modules/${module.id}`}
                              className="text-sm font-semibold text-[#FF6000] hover:underline"
                            >
                              Manage Lessons
                            </Link>

                            <button
                              type="button"
                              onClick={() => openEditModuleForm(module)}
                              className="text-sm text-slate-600 hover:text-[#FF6000]"
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteModule(module.id)}
                              disabled={submitting}
                              className="text-sm text-red-600 hover:text-red-800 disabled:opacity-50"
                            >
                              Delete
                            </button>
                          </>
                        )}

                        {!canEditModules && (
                          <span className="text-sm text-slate-500 dark:text-slate-400">
                            {courseStatus === "pending_review" ? "Editing disabled during review" : "Course rejected - editing disabled"}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Lessons */}

                    <div className="p-5">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="text-sm font-bold text-slate-800">
                          Lessons ({lessons.length})
                        </h4>
                      </div>

                      {lessons.length === 0 ? (
                        canEditModules ? (
                          <p className="text-sm text-slate-500">
                            No lessons in this module yet.{" "}
                            <Link
                              href={`/educator/courses/${id}/modules/${module.id}`}
                              className="text-[#FF6000] hover:underline font-semibold"
                            >
                              Add a lesson
                            </Link>
                          </p>
                        ) : (
                          <p className="text-sm text-slate-500">
                            No lessons in this module yet.
                          </p>
                        )
                      ) : (
                        <div className="space-y-5">
                          {lessons.map((lesson) => {
                            const materials =
                              materialsByLesson.get(lesson.id) || [];
                            const canEditMaterials = courseStatus !== "pending_review" && courseStatus !== "rejected";

                            return (
                              <div
                                key={lesson.id}
                                className="p-4 rounded-xl border border-slate-200 bg-white"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                                  <div>
                                    <h5 className="text-sm font-bold text-slate-800">
                                      {lesson.title}
                                    </h5>
                                    <p className="text-xs text-slate-500 mt-1">
                                      {materials.length} material(s)
                                    </p>
                                  </div>

                                  {canEditMaterials && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSelectedLesson({
                                          courseId: id,
                                          moduleId: module.id,
                                          lessonId: lesson.id,
                                        })
                                      }
                                      className="px-3 py-2 rounded-xl border border-[#FF6000] text-xs font-bold text-[#FF6000] hover:bg-[#FF6000] hover:text-white transition-colors"
                                    >
                                      + Add Material
                                    </button>
                                  )}

                                  {!canEditMaterials && (
                                    <span className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400">
                                      Editing disabled
                                    </span>
                                  )}
                                </div>

                                <CourseMaterialList
                                  materials={materials}
                                  lessonTitle={lesson.title}
                                  onRemove={canEditMaterials ? (materialId) =>
                                    handleRemoveMaterial(
                                      module.id,
                                      lesson.id,
                                      materialId,
                                    )
                                  : undefined}
                                  showAddMaterial={canEditMaterials ? () =>
                                    setSelectedLesson({
                                      courseId: id,
                                      moduleId: module.id,
                                      lessonId: lesson.id,
                                    })
                                  : undefined}
                                />
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {materialsLoading && (
            <p className="text-xs text-slate-400 mt-5">
              Loading lesson materials...
            </p>
          )}
        </section>

        {/* Add material form */}

        {selectedLesson && (
          <div className="mt-8">
            <CourseMaterialForm
              lessonId={selectedLesson.lessonId}
              onCreate={handleCreateMaterial}
              onClose={() => setSelectedLesson(null)}
              initialData={null}
            />
          </div>
        )}
      </main>
    </div>
  );
}
