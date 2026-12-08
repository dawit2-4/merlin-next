"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import { ModuleForm, LessonForm } from "@/features/course/components";
import { EmptyState } from "@/features/course/components";
import type { CourseModule, Lesson, CreateModuleRequest, UpdateModuleRequest, CreateLessonRequest, UpdateLessonRequest, Course } from "@/types/course";
import { isCourseEditable } from "@/types/course";
import { ROUTES } from "@/constants/routes";
import Link from "next/link";
import { ChevronRight, ArrowLeft, BookOpen, LayoutDashboard, Plus, FileText, Layers, Lock } from "lucide-react";

interface ModulePageProps {
  params: { id: string; moduleId: string };
}

export default function EducatorModulePage({ params }: ModulePageProps) {
  const { id, moduleId } = params;
  const router = useRouter();
  const { isAuthenticated, activeRole } = useAuth();
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"modules" | "lessons">("modules");
  const [openModuleForm, setOpenModuleForm] = useState(false);
  const [editingModuleId, setEditingModuleId] = useState<string | null>(null);
  const [openLessonModal, setOpenLessonModal] = useState(false);
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchCourse = useCallback(async () => {
    try {
      const res = await courseService.getCourse(id);
      setCourse(res);
    } catch (err) {
      // Course fetch failure is non-critical, continue without it
      console.warn("Failed to fetch course details:", err);
    }
  }, [id]);

  const fetchModules = useCallback(async () => {
    try {
      setLoading(true);
      const res = await courseService.listCourseModules(id);
      setModules(res);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load modules";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  const fetchLessons = useCallback(async () => {
    try {
      const res = await courseService.listLessons(id, moduleId);
      setLessons(res);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load lessons";
      setError(message);
    }
  }, [id, moduleId]);

  // Educator-role guard, matching the other educator pages (manage,
  // list, create, edit). Backend authorization remains the ultimate
  // security boundary — this only hides the editor UI from
  // non-educators / signed-out users.
  useEffect(() => {
    if (!isAuthenticated) return;

    if (activeRole !== "educator") {
      router.push("/");
      return;
    }

    fetchCourse();
    fetchModules();
    fetchLessons();
  }, [isAuthenticated, activeRole, router, fetchCourse, fetchModules, fetchLessons]);

  const handleModuleSubmit = async (data: CreateModuleRequest | UpdateModuleRequest) => {
    try {
      if (editingModuleId) {
        await courseService.updateModule(id, editingModuleId, {
          title: data.title,
          description: data.description,
          order_index: data.order_index,
        });
      } else {
        // For create, title is required
        await courseService.createModule(id, {
          title: data.title as string,
          description: data.description,
          order_index: data.order_index,
        });
      }
      setOpenModuleForm(false);
      setEditingModuleId(null);
      fetchModules();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to save module";
      setError(message);
    }
  };

  const handleLessonSubmit = async (data: CreateLessonRequest | UpdateLessonRequest) => {
    try {
      if (editingLessonId) {
        await courseService.updateLesson(id, moduleId, editingLessonId, {
          title: data.title,
          content: data.content,
          video_url: data.video_url,
          duration_min: data.duration_min,
          order_index: data.order_index,
          is_preview: data.is_preview,
        });
      } else {
        // For create, title is required
        await courseService.createLesson(id, moduleId, {
          title: data.title as string,
          content: data.content,
          video_url: data.video_url,
          duration_min: data.duration_min,
          order_index: data.order_index,
          is_preview: data.is_preview,
        });
      }
      setOpenLessonModal(false);
      setEditingLessonId(null);
      fetchLessons();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to save lesson";
      setError(message);
    }
  };

  const handleDeleteModule = async (moduleId: string) => {
    if (!window.confirm("Delete this module and all its lessons?")) return;
    try {
      await courseService.deleteModule(id, moduleId);
      fetchModules();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to delete module";
      setError(message);
    }
  };

  const handleDeleteLesson = async (lessonId: string) => {
    if (!window.confirm("Delete this lesson?")) return;
    try {
      await courseService.deleteLesson(id, moduleId, lessonId);
      fetchLessons();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to delete lesson";
      setError(message);
    }
  };

  if (!isAuthenticated || activeRole !== "educator") {
    return null;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="animate-pulse h-8 w-32 rounded-full bg-[#E2E8F0]" />
      </div>
    );
  }

  const currentModule = modules.find((m) => m.id === moduleId);

  // Backend edit lock: only draft or revision_required courses can be
  // edited. The backend rejects module/lesson writes in every other
  // status, so the editor UI is hidden with a clear message instead.
  const canEdit = isCourseEditable(course?.status);

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <header className="bg-white border-b border-[#E2E8F0] sticky top-0 z-20">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-4">
          {/* Breadcrumbs */}
          <nav className="mb-4 flex items-center gap-1.5 text-sm" aria-label="Breadcrumb">
            <Link
              href={ROUTES.DASHBOARD_EDUCATOR}
              className="flex items-center gap-1.5 text-[#64748B] hover:text-[#C2410C] transition-colors"
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>Dashboard</span>
            </Link>
            <ChevronRight className="h-4 w-4 text-[#CBD5E1] flex-shrink-0" />
            <Link
              href={ROUTES.EDUCATOR_COURSES}
              className="text-[#64748B] hover:text-[#C2410C] transition-colors truncate max-w-[150px]"
            >
              My Courses
            </Link>
            {course && (
              <>
                <ChevronRight className="h-4 w-4 text-[#CBD5E1] flex-shrink-0" />
                <Link
                  href={ROUTES.EDUCATOR_COURSE_MANAGE(id)}
                  className="text-[#64748B] hover:text-[#C2410C] transition-colors truncate max-w-[200px]"
                >
                  {course.title}
                </Link>
              </>
            )}
            {currentModule && (
              <>
                <ChevronRight className="h-4 w-4 text-[#CBD5E1] flex-shrink-0" />
                <span className="text-[#64748B] truncate max-w-[200px]">
                  {currentModule.title}
                </span>
              </>
            )}
            {(activeTab === "lessons" && currentModule) && (
              <>
                <ChevronRight className="h-4 w-4 text-[#CBD5E1] flex-shrink-0" />
                <span className="text-primary-hover font-medium truncate max-w-[150px]">
                  {editingLessonId ? "Edit Lesson" : "Add Lesson"}
                </span>
              </>
            )}
          </nav>

          <div className="flex items-center justify-between">
            <div>
              <Link
                href={ROUTES.EDUCATOR_COURSE_MANAGE(id)}
                className="inline-flex items-center gap-1.5 text-sm text-[#64748B] hover:text-[#C2410C] hover:underline mb-2"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back to course management</span>
              </Link>
              <h1 className="text-2xl font-bold text-[#1E293B] font-heading">
                {currentModule ? currentModule.title : "Module Management"}
              </h1>
              {course && (
                <p className="text-sm text-[#64748B] mt-1">
                  Course: <span className="font-medium text-slate-700 dark:text-slate-300">{course.title}</span>
                </p>
              )}
              {currentModule && (
                <p className="text-sm text-[#64748B] mt-0.5">
                  Module: <span className="font-medium text-slate-700 dark:text-slate-300">{currentModule.title}</span>
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTab("modules")}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                  activeTab === "modules"
                    ? "bg-[#FF7A00] text-[#1E293B] shadow-sm"
                    : "text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]"
                }`}
              >
                <BookOpen className="h-4 w-4" />
                Modules
              </button>
              <button
                onClick={() => setActiveTab("lessons")}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                  activeTab === "lessons"
                    ? "bg-[#FF7A00] text-[#1E293B] shadow-sm"
                    : "text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]"
                }`}
                disabled={!currentModule}
              >
                <FileText className="h-4 w-4" />
                Lessons
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="mb-6 p-3 rounded-[12px] bg-[#DC2626]/[0.03] border border-[#DC2626]/25 text-sm text-[#DC2626]">
            {error}
          </div>
        )}

        {course && !canEdit && (
          <div className="mb-6 flex items-start gap-3 rounded-[12px] border border-[#D97706]/30 bg-[#FEF3C7] p-4">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706]" />
            <div>
              <p className="text-sm font-bold text-[#1E293B]">
                Editing is locked
              </p>
              <p className="mt-1 text-sm leading-6 text-[#475569]">
                This course is {course.status.replace(/_/g, " ")}. Only draft
                or revision-required courses can be edited — published,
                rejected and under-review courses are locked by the backend.
              </p>
            </div>
          </div>
        )}

        {activeTab === "modules" ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#1E293B]">Modules</h2>
              {canEdit && (
                <button
                  onClick={() => {
                    setEditingModuleId(null);
                    setOpenModuleForm(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FF7A00] hover:bg-[#FF8C1A] text-[#1E293B] text-sm font-bold shadow-md shadow-orange-500/20 transition-all active:scale-[0.98]"
                >
                  <Plus className="h-4 w-4" />
                  Add Module
                </button>
              )}
            </div>

            {modules.length === 0 ? (
              <EmptyState
                icon={<Layers className="h-12 w-12 text-primary-hover" />}
                title="No modules yet"
                description="Add your first module to start building the course curriculum."
                action={
                  canEdit ? (
                    <button
                      onClick={() => {
                        setEditingModuleId(null);
                        setOpenModuleForm(true);
                      }}
                      className="px-4 py-2 rounded-xl bg-[#FF7A00] text-[#1E293B] text-xs font-bold hover:bg-[#FF8C1A] transition-colors"
                    >
                      Add Module
                    </button>
                  ) : undefined
                }
              />
            ) : (
              <div className="bg-white rounded-[12px] border border-[#E2E8F0] shadow-sm overflow-hidden">
                <div className="divide-y divide-[#E2E8F0]">
                  {modules.map((module) => (
                    <div
                      key={module.id}
                      className={`px-6 sm:px-8 py-4 flex items-center justify-between ${
                        module.id === moduleId
                          ? "bg-[#FFF7ED] border-r-4 border-[#FF7A00]"
                          : ""
                      }`}
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-[#F8FAFC] ring-1 ring-[#E2E8F0] flex items-center justify-center text-xs font-bold text-[#64748B]">
                          {module.order_index + 1}
                        </span>
                        <div>
                          <h3 className="text-base font-bold text-[#1E293B]">
                            {module.title}
                          </h3>
                          {module.description && (
                            <p className="text-xs text-[#64748B] mt-0.5">
                              {module.description}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Link
                          href={ROUTES.EDUCATOR_COURSE_MODULE(id, module.id)}
                          className="text-xs text-primary-hover font-medium hover:underline px-2 py-1"
                        >
                          Manage Lessons
                        </Link>
                        {canEdit && (
                          <>
                            <button
                              onClick={() => {
                                setEditingModuleId(module.id);
                                setOpenModuleForm(true);
                              }}
                              className="text-xs text-[#64748B] hover:text-[#1E293B] px-2 py-1"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteModule(module.id)}
                              className="text-xs text-[#DC2626] hover:text-[#991B1B] px-2 py-1"
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {!currentModule && (
              <EmptyState
                icon={<BookOpen className="h-12 w-12 text-primary-hover" />}
                title="No module selected"
                description="Please select a module from the Modules tab to manage its lessons."
              />
            )}
            {currentModule && (
              <>
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-[#1E293B]">
                      Lessons in &ldquo;{currentModule.title}&rdquo;
                    </h2>
                    <p className="text-sm text-[#64748B] mt-1">
                      Course: <span className="font-medium text-slate-700 dark:text-slate-300">{course?.title || "Loading..."}</span>
                    </p>
                  </div>
                  {canEdit && (
                    <button
                      onClick={() => {
                        setEditingLessonId(null);
                        setOpenLessonModal(true);
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FF7A00] hover:bg-[#FF8C1A] text-[#1E293B] text-sm font-bold shadow-md shadow-orange-500/20 transition-all active:scale-[0.98]"
                    >
                      <Plus className="h-4 w-4" />
                      Add Lesson
                    </button>
                  )}
                </div>

                {lessons.length === 0 ? (
                  <EmptyState
                    icon={<FileText className="h-12 w-12 text-primary-hover" />}
                    title="No lessons yet"
                    description="Add lessons to this module to build the course content."
                    action={
                      canEdit ? (
                        <button
                          onClick={() => {
                            setEditingLessonId(null);
                            setOpenLessonModal(true);
                          }}
                          className="px-4 py-2 rounded-xl bg-[#FF7A00] text-[#1E293B] text-xs font-bold hover:bg-[#FF8C1A] transition-colors"
                        >
                          Add Lesson
                        </button>
                      ) : undefined
                    }
                  />
                ) : (
                  <div className="bg-white rounded-[12px] border border-[#E2E8F0] shadow-sm overflow-hidden">
                    <div className="divide-y divide-[#E2E8F0]">
                      {lessons.map((lesson) => (
                        <div
                          key={lesson.id}
                          className="px-6 sm:px-8 py-4 flex items-center justify-between group"
                        >
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <span className="w-6 h-6 rounded-full bg-[#F8FAFC] ring-1 ring-[#E2E8F0] flex items-center justify-center text-xs font-bold text-[#64748B]">
                              {lesson.order_index + 1}
                            </span>
                            <div>
                              <h3 className="text-base font-bold text-[#1E293B]">
                                {lesson.title}
                              </h3>
                              <div className="flex items-center gap-2 mt-1">
                                {lesson.is_preview && (
                                  <span className="px-1.5 py-0.5 rounded bg-[#FFF7ED] text-[#C2410C] text-[10px] font-bold">
                                    Preview
                                  </span>
                                )}
                                <span className="text-xs text-[#64748B]">
                                  {lesson.duration_min} min
                                </span>
                              </div>
                            </div>
                          </div>
                          {canEdit && (
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => {
                                  setEditingLessonId(lesson.id);
                                  setOpenLessonModal(true);
                                }}
                                className="text-xs text-primary-hover font-medium hover:underline px-2 py-1"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleDeleteLesson(lesson.id)}
                                className="text-xs text-[#DC2626] hover:text-[#991B1B] px-2 py-1"
                              >
                                Delete
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Lesson Modal */}
        {openLessonModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
            <div className="bg-white rounded-[12px] shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              {/* Context header */}
              <div className="mb-4 p-4 bg-[#F8FAFC] rounded-t-[12px] border-b border-[#E2E8F0]">
                <div className="flex items-center gap-2 text-sm text-[#475569]">
                  <BookOpen className="h-4 w-4 text-primary-hover" />
                  <span className="font-medium">Course:</span>
                  <span className="text-[#1E293B]">{course?.title || "Loading..."}</span>
                  <ChevronRight className="h-4 w-4 text-[#CBD5E1]" />
                  <span className="font-medium">Module:</span>
                  <span className="text-[#1E293B]">{currentModule?.title}</span>
                  <ChevronRight className="h-4 w-4 text-[#CBD5E1]" />
                  <span className="font-medium text-primary-hover">
                    {editingLessonId ? "Edit Lesson" : "Add Lesson"}
                  </span>
                </div>
              </div>
              <div className="p-6 sm:p-8">
                <h3 className="text-base font-bold text-[#1E293B] mb-4">
                  {editingLessonId ? "Edit Lesson" : "Add Lesson"}
                </h3>
                <LessonForm
                  initialData={editingLessonId
                    ? {
                        title: lessons.find((l) => l.id === editingLessonId)?.title || "",
                        content: lessons.find((l) => l.id === editingLessonId)?.content || "",
                        video_url: lessons.find((l) => l.id === editingLessonId)?.video_url || "",
                        duration_min: lessons.find((l) => l.id === editingLessonId)?.duration_min || 0,
                        order_index: lessons.find((l) => l.id === editingLessonId)?.order_index || 0,
                        is_preview: lessons.find((l) => l.id === editingLessonId)?.is_preview || false,
                      }
                    : undefined}
                  onSubmit={handleLessonSubmit}
                  onCancel={() => setOpenLessonModal(false)}
                />
              </div>
            </div>
          </div>
        )}

        {/* Module Form Modal */}
        {openModuleForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
            <div className="bg-white rounded-[12px] shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="p-6 sm:p-8">
                <h3 className="text-base font-bold text-[#1E293B] mb-4">
                  {editingModuleId ? "Edit Module" : "Add Module"}
                </h3>
                <ModuleForm
                  initialData={editingModuleId
                    ? {
                        title: modules.find((m) => m.id === editingModuleId)?.title || "",
                        description: modules.find((m) => m.id === editingModuleId)?.description || "",
                        order_index: modules.find((m) => m.id === editingModuleId)?.order_index || 0,
                      }
                    : undefined}
                  onSubmit={handleModuleSubmit}
                  onCancel={() => {
                    setOpenModuleForm(false);
                    setEditingModuleId(null);
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
