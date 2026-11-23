"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import { ModuleForm, LessonForm } from "@/features/course/components";
import { EmptyState, ProgressBar } from "@/features/course/components";
import { RequireEducator } from "@/features/course/components/RequireRole";
import type { CourseModule, Lesson } from "@/types/course";
import { ROUTES } from "@/constants/routes";
import Link from "next/link";

interface ModulePageProps {
  params: { id: string; moduleId: string };
}

export default function EducatorModulePage({ params }: ModulePageProps) {
  const { id, moduleId } = params;
  const router = useRouter();
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"modules" | "lessons">("modules");
  const [openForm, setOpenForm] = useState<"module" | "lesson" | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchModules = useCallback(async () => {
    try {
      setLoading(true);
      const res = await courseService.listCourseModules(id);
      setModules(res);
    } catch (err: any) {
      setError(err.message || "Failed to load modules");
    } finally {
      setLoading(false);
    }
  }, [id]);

  const fetchLessons = useCallback(async () => {
    try {
      const res = await courseService.listLessons(id, moduleId);
      setLessons(res);
    } catch (err: any) {
      setError(err.message || "Failed to load lessons");
    }
  }, [id, moduleId]);

  useEffect(() => {
    fetchModules();
    fetchLessons();
  }, [fetchModules, fetchLessons]);

  const handleModuleSubmit = async (data: any) => {
    try {
      if (editingId) {
        await courseService.updateModule(id, editingId, {
          title: data.title,
          description: data.description,
          order_index: data.order_index,
        });
      } else {
        await courseService.createModule(id, {
          title: data.title,
          description: data.description,
          order_index: data.order_index,
        });
      }
      setOpenForm(null);
      setEditingId(null);
      fetchModules();
    } catch (err: any) {
      setError(err.message || "Failed to save module");
    }
  };

  const handleLessonSubmit = async (data: any) => {
    try {
      if (editingId) {
        await courseService.updateLesson(id, moduleId, editingId, {
          title: data.title,
          content: data.content,
          video_url: data.video_url,
          duration_min: data.duration_min,
          order_index: data.order_index,
          is_preview: data.is_preview,
        });
      } else {
        await courseService.createLesson(id, moduleId, {
          title: data.title,
          content: data.content,
          video_url: data.video_url,
          duration_min: data.duration_min,
          order_index: data.order_index,
          is_preview: data.is_preview,
        });
      }
      setOpenForm(null);
      setEditingId(null);
      fetchLessons();
    } catch (err: any) {
      setError(err.message || "Failed to save lesson");
    }
  };

  const handleDeleteModule = async (id: string) => {
    if (!window.confirm("Delete this module and all its lessons?")) return;
    try {
      await courseService.deleteModule(id, id);
      fetchModules();
    } catch (err: any) {
      setError(err.message || "Failed to delete module");
    }
  };

  const handleDeleteLesson = async (id: string) => {
    if (!window.confirm("Delete this lesson?")) return;
    try {
      await courseService.deleteLesson(id, moduleId, id);
      fetchLessons();
    } catch (err: any) {
      setError(err.message || "Failed to delete lesson");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse h-8 w-32 rounded-full bg-slate-200" />
      </div>
    );
  }

  const currentModule = modules.find((m) => m.id === moduleId);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200/60 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <Link
                href={ROUTES.EDUCATOR_COURSES}
                className="text-sm text-slate-500 hover:text-[#FF6000] hover:underline"
              >
                ← My Courses
              </Link>
              <h1 className="text-2xl font-bold text-slate-900 font-heading mt-1">
                {currentModule ? currentModule.title : "Module Management"}
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Manage modules and lessons for this course
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setActiveTab("modules")}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  activeTab === "modules"
                    ? "bg-[#FF6000] text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Modules
              </button>
              <button
                onClick={() => setActiveTab("lessons")}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  activeTab === "lessons"
                    ? "bg-[#FF6000] text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
                disabled={!currentModule}
              >
                Lessons
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="mb-6 p-3 rounded-xl bg-red-50 border border-red-100 text-sm text-red-600">
            {error}
          </div>
        )}

        {activeTab === "modules" ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Modules</h2>
              <button
                onClick={() => {
                  setOpenForm("module");
                  setEditingId(null);
                }}
                className="px-4 py-2 rounded-xl bg-[#FF6000] hover:bg-[#E85500] text-white text-sm font-bold shadow-md shadow-orange-500/20 transition-all active:scale-[0.98]"
              >
                + Add Module
              </button>
            </div>

            {modules.length === 0 ? (
              <EmptyState
                icon={<span className="w-12 h-12 text-slate-300">📦</span>}
                title="No modules yet"
                description="Add your first module to start building the course curriculum."
                action={
                  <button
                    onClick={() => {
                      setOpenForm("module");
                      setEditingId(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-[#FF6000] text-white text-xs font-bold hover:bg-[#E85500] transition-colors"
                  >
                    Add Module
                  </button>
                }
              />
            ) : (
              <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="divide-y divide-slate-50">
                  {modules.map((module) => (
                    <div
                      key={module.id}
                      className={`px-6 sm:px-8 py-4 flex items-center justify-between ${
                        module.id === moduleId
                          ? "bg-orange-50 border-r-4 border-[#FF6000]"
                          : ""
                      }`}
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-500">
                          {module.order_index + 1}
                        </span>
                        <div>
                          <h3 className="text-base font-bold text-slate-900">
                            {module.title}
                          </h3>
                          {module.description && (
                            <p className="text-xs text-slate-500 mt-0.5">
                              {module.description}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Link
                          href={ROUTES.EDUCATOR_COURSE_MODULE(id, module.id)}
                          className="text-xs text-[#FF6000] font-medium hover:underline px-2 py-1"
                        >
                          Manage Lessons
                        </Link>
                        <button
                          onClick={() => {
                            setOpenForm("module");
                            setEditingId(module.id);
                          }}
                          className="text-xs text-slate-500 hover:text-slate-900 px-2 py-1"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteModule(module.id)}
                          className="text-xs text-red-500 hover:text-red-700 px-2 py-1"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {openForm === "module" && (
              <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8 mt-6">
                <h3 className="text-base font-bold text-slate-900 mb-4">
                  {editingId ? "Edit Module" : "Add Module"}
                </h3>
                <ModuleForm
                  initialData={editingId
                    ? {
                        title: currentModule?.title || "",
                        description: currentModule?.description || "",
                        order_index: currentModule?.order_index || 0,
                      }
                    : undefined}
                  onSubmit={handleModuleSubmit}
                  onCancel={() => setOpenForm(null)}
                />
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {!currentModule && (
              <EmptyState
                icon={<span className="w-12 h-12 text-slate-300">📖</span>}
                title="No module selected"
                description="Please select a module from the Modules tab to manage its lessons."
              />
            )}
            {currentModule && (
              <>
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-900">
                    Lessons in "{currentModule.title}"
                  </h2>
                  <button
                    onClick={() => {
                      setOpenForm("lesson");
                      setEditingId(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-[#FF6000] hover:bg-[#E85500] text-white text-sm font-bold shadow-md shadow-orange-500/20 transition-all active:scale-[0.98]"
                  >
                    + Add Lesson
                  </button>
                </div>

                {lessons.length === 0 ? (
                  <EmptyState
                    icon={<span className="w-12 h-12 text-slate-300">📄</span>}
                    title="No lessons yet"
                    description="Add lessons to this module to build the course content."
                    action={
                      <button
                        onClick={() => {
                          setOpenForm("lesson");
                          setEditingId(null);
                        }}
                        className="px-4 py-2 rounded-xl bg-[#FF6000] text-white text-xs font-bold hover:bg-[#E85500] transition-colors"
                      >
                        Add Lesson
                      </button>
                    }
                  />
                ) : (
                  <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
                    <div className="divide-y divide-slate-50">
                      {lessons.map((lesson) => (
                        <div
                          key={lesson.id}
                          className={`px-6 sm:px-8 py-4 flex items-center justify-between group ${
                            editingId === lesson.id ? "bg-orange-50" : ""
                          }`}
                        >
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <span className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-500">
                              {lesson.order_index + 1}
                            </span>
                            <div>
                              <h3 className="text-base font-bold text-slate-900">
                                {lesson.title}
                              </h3>
                              <div className="flex items-center gap-2 mt-1">
                                {lesson.is_preview && (
                                  <span className="px-1.5 py-0.5 rounded bg-orange-50 text-[#FF6000] text-[10px] font-bold">
                                    Preview
                                  </span>
                                )}
                                <span className="text-xs text-slate-400">
                                  {lesson.duration_min} min
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => {
                                setOpenForm("lesson");
                                setEditingId(lesson.id);
                              }}
                              className="text-xs text-[#FF6000] font-medium hover:underline px-2 py-1"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteLesson(lesson.id)}
                              className="text-xs text-red-500 hover:text-red-700 px-2 py-1"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {openForm === "lesson" && (
                  <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8 mt-6">
                    <h3 className="text-base font-bold text-slate-900 mb-4">
                      {editingId ? "Edit Lesson" : "Add Lesson"}
                    </h3>
                    <LessonForm
                      initialData={editingId
                        ? {
                            title: lessons.find((l) => l.id === editingId)?.title ||
                              "",
                            content: lessons.find((l) => l.id === editingId)
                              ?.content || "",
                            video_url:
                              lessons.find((l) => l.id === editingId)
                                ?.video_url || "",
                            duration_min:
                              lessons.find((l) => l.id === editingId)
                                ?.duration_min || 0,
                            order_index:
                              lessons.find((l) => l.id === editingId)
                                ?.order_index || 0,
                            is_preview:
                              lessons.find((l) => l.id === editingId)
                                ?.is_preview || false,
                          }
                        : undefined}
                      onSubmit={handleLessonSubmit}
                      onCancel={() => setOpenForm(null)}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
