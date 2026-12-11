"use client";

import React from "react";
import Link from "next/link";
import {
  BookOpen,
  Plus,
  Pencil,
  Trash2,
  Layers,
  FileText,
  Loader2,
  Lock,
  X,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import { cn } from "@/utils/cn";
import { STITCH } from "../stitch";
import { CourseMaterialForm } from "../CourseMaterialForm";
import { CourseMaterialList } from "../CourseMaterialList";
import type { CourseModule, Lesson, LessonMaterial } from "@/types/course";

export interface ModuleFormData {
  title: string;
  description: string;
  order_index: number;
}

export interface SelectedLesson {
  courseId: string;
  moduleId: string;
  lessonId: string;
}

const inputClass = STITCH.input;
const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-[12px] px-4 py-2.5 text-sm font-semibold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.98]";

/**
 * Stitch screen 4 — Curriculum Builder & Lesson Editor Studio.
 * Presentational only: all state and API handlers live in the manage
 * page and are passed in as props, so behaviour is unchanged.
 */
export const CurriculumBuilder: React.FC<{
  courseId: string;
  modules: CourseModule[];
  lessonsByModule: Map<string, Lesson[]>;
  materialsByLesson: Map<string, LessonMaterial[]>;
  materialsLoading: boolean;
  canEdit: boolean;
  submitting: boolean;
  showModuleForm: boolean;
  editingModuleId: string | null;
  moduleForm: ModuleFormData;
  setModuleForm: React.Dispatch<React.SetStateAction<ModuleFormData>>;
  openCreateModuleForm: () => void;
  openEditModuleForm: (module: CourseModule) => void;
  closeModuleForm: () => void;
  handleModuleSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  handleDeleteModule: (moduleId: string) => void;
  onMoveModule: (moduleId: string, direction: "up" | "down") => void;
  onMoveLesson: (
    moduleId: string,
    lessonId: string,
    direction: "up" | "down",
  ) => void;
  selectedLesson: SelectedLesson | null;
  setSelectedLesson: (lesson: SelectedLesson | null) => void;
  handleCreateMaterial: (data: {
    title: string;
    file_url: string;
    file_type: string;
  }) => Promise<void>;
  handleUploadMaterial?: (file: File, title: string) => Promise<void>;
  handleRemoveMaterial: (
    moduleId: string,
    lessonId: string,
    materialId: string,
  ) => void;
}> = ({
  courseId,
  modules,
  lessonsByModule,
  materialsByLesson,
  materialsLoading,
  canEdit,
  submitting,
  showModuleForm,
  editingModuleId,
  moduleForm,
  setModuleForm,
  openCreateModuleForm,
  openEditModuleForm,
  closeModuleForm,
  handleModuleSubmit,
  handleDeleteModule,
  onMoveModule,
  onMoveLesson,
  selectedLesson,
  setSelectedLesson,
  handleUploadMaterial,
  handleCreateMaterial,
  handleRemoveMaterial,
}) => (
  <>
    <section className="overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-white shadow-sm">
      {/* Section header */}
      <div className="border-b border-[#E2E8F0] p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#FFF7ED] text-[#C2410C]">
                <Layers size={17} />
              </div>
              <h2 className="text-[18px] leading-[26px] font-bold tracking-tight text-[#1E293B]">
                Course Curriculum
              </h2>
            </div>

            <p className="mt-2 text-sm leading-6 text-[#475569]">
              Structure your content into modules, lessons, and materials.
            </p>
          </div>

          {canEdit ? (
            <button
              type="button"
              onClick={openCreateModuleForm}
              disabled={submitting}
              className={cn(buttonBase, STITCH.primary)}
            >
              <Plus size={17} />
              Add Module
            </button>
          ) : (
            <div className="inline-flex items-center gap-2 rounded-[8px] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#64748B] ring-1 ring-[#E2E8F0]">
              <Lock size={14} />
              Editing disabled
            </div>
          )}
        </div>
      </div>

      {/* Module form */}
      {canEdit && showModuleForm && (
        <div className="border-b border-[#E2E8F0] bg-[#FFF7ED]/50 p-5 sm:p-6">
          <form
            onSubmit={handleModuleSubmit}
            className="mx-auto max-w-3xl space-y-5"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#1E293B]">
                  {editingModuleId ? "Edit Module" : "Create a Module"}
                </h3>
                <p className="mt-1 text-sm text-[#475569]">
                  Define a section of your course curriculum.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModuleForm}
                disabled={submitting}
                className="rounded-[8px] p-2 text-[#64748B] transition hover:bg-white hover:text-[#1E293B]"
                aria-label="Close form"
              >
                <X size={18} />
              </button>
            </div>

            <div>
              <label
                htmlFor="module-title"
                className="mb-1.5 block text-sm font-semibold text-[#1E293B]"
              >
                Module title <span className="text-[#DC2626]">*</span>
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
                className="mb-1.5 block text-sm font-semibold text-[#1E293B]"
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
                className={cn(inputClass, "resize-y")}
              />
            </div>

            <div className="max-w-xs">
              <label
                htmlFor="module-order"
                className="mb-1.5 block text-sm font-semibold text-[#1E293B]"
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
                className={cn(buttonBase, STITCH.secondary)}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={submitting || !moduleForm.title.trim()}
                className={cn(buttonBase, STITCH.primary)}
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
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-[12px] bg-[#FFF7ED]">
                <Layers size={28} className="text-primary-hover" />
              </div>
              <h3 className="mb-2 text-lg font-bold text-[#1E293B]">
                No modules yet
              </h3>
              <p className="mb-6 text-sm leading-6 text-[#475569]">
                Modules are the top-level sections of your course curriculum.
                Create your first module to start organizing your lessons.
              </p>
              {canEdit && !showModuleForm && (
                <button
                  type="button"
                  onClick={openCreateModuleForm}
                  className={cn(buttonBase, STITCH.primary, "w-full sm:w-auto")}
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
                  className="overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#CBD5E1] hover:shadow-md"
                >
                  {/* Module header */}
                  <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] bg-[#FFF7ED] text-sm font-bold text-[#C2410C] ring-1 ring-[#FF7A00]/20">
                        {String(index + 1).padStart(2, "0")}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-[#1E293B]">
                            {module.title}
                          </h3>

                          <span className="rounded-full bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-semibold text-[#64748B] ring-1 ring-[#E2E8F0]">
                            Module {index + 1}
                          </span>
                        </div>

                        {module.description && (
                          <p className="mt-1.5 text-sm leading-5 text-[#475569]">
                            {module.description}
                          </p>
                        )}

                        <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
                          <span className="inline-flex items-center gap-1.5">
                            <BookOpen size={13} />
                            {lessons.length}{" "}
                            {lessons.length === 1 ? "lesson" : "lessons"}
                          </span>

                          <span className="h-1 w-1 rounded-full bg-[#CBD5E1]" />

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
                          <div
                            className="flex items-center rounded-[8px] border border-[#E2E8F0] bg-white"
                            role="group"
                            aria-label={`Reorder ${module.title}`}
                          >
                            <button
                              type="button"
                              onClick={() => onMoveModule(module.id, "up")}
                              disabled={submitting || index === 0}
                              className="flex h-10 w-8 items-center justify-center text-[#64748B] transition hover:text-[#C2410C] disabled:cursor-not-allowed disabled:opacity-30"
                              aria-label={`Move ${module.title} up`}
                              title="Move module up"
                            >
                              <ChevronUp size={16} />
                            </button>
                            <span className="h-5 w-px bg-[#E2E8F0]" aria-hidden="true" />
                            <button
                              type="button"
                              onClick={() => onMoveModule(module.id, "down")}
                              disabled={submitting || index === modules.length - 1}
                              className="flex h-10 w-8 items-center justify-center text-[#64748B] transition hover:text-[#C2410C] disabled:cursor-not-allowed disabled:opacity-30"
                              aria-label={`Move ${module.title} down`}
                              title="Move module down"
                            >
                              <ChevronDown size={16} />
                            </button>
                          </div>

                          <Link
                            href={`/educator/courses/${courseId}/modules/${module.id}`}
                            className="inline-flex items-center justify-center gap-2 rounded-[8px] border border-[#FF7A00]/30 bg-[#FFF7ED] px-3 py-2 text-sm font-semibold text-[#C2410C] transition hover:bg-[#FFEDD5]"
                          >
                            <BookOpen size={15} />
                            Manage Lessons
                          </Link>

                          <button
                            type="button"
                            onClick={() => openEditModuleForm(module)}
                            disabled={submitting}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#E2E8F0] bg-white text-[#64748B] transition hover:border-[#FF7A00]/40 hover:bg-[#FFF7ED] hover:text-[#C2410C] disabled:opacity-50"
                            aria-label={`Edit ${module.title}`}
                            title="Edit module"
                          >
                            <Pencil size={15} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteModule(module.id)}
                            disabled={submitting}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#E2E8F0] bg-white text-[#64748B] transition hover:border-[#DC2626]/40 hover:bg-[#DC2626]/5 hover:text-[#DC2626] disabled:opacity-50"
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
                  <div className="border-t border-[#E2E8F0] bg-[#F8FAFC]/70 p-4 sm:p-5">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                        Module Lessons
                      </h4>

                      {/* Lessons are created and edited on the module
                          page, not here — the "Manage Lessons" link
                          above opens it. Materials can be added here. */}
                      <p className="text-xs text-[#64748B]">
                        Lessons are created and edited on the module page
                        — use “Manage Lessons” above.
                      </p>

                      {materialsLoading && (
                        <span className="inline-flex items-center gap-1.5 text-xs text-[#64748B]">
                          <Loader2 size={13} className="animate-spin" />
                          Loading content
                        </span>
                      )}
                    </div>

                    {lessons.length === 0 ? (
                      <div className="rounded-[12px] border-2 border-dashed border-[#E2E8F0] bg-white px-4 py-8 text-center">
                        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[8px] bg-[#FFF7ED]">
                          <BookOpen size={22} className="text-primary-hover" />
                        </div>

                        <p className="mb-1 text-sm font-semibold text-[#1E293B]">
                          No lessons in this module yet
                        </p>

                        <p className="mb-4 text-sm leading-6 text-[#475569]">
                          Lessons contain the actual learning content. Add your first lesson to start building this module.
                        </p>

                        {canEdit && (
                          <Link
                            href={`/educator/courses/${courseId}/modules/${module.id}`}
                            className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#FF7A00] px-4 py-2 text-sm font-bold text-[#1E293B] shadow-sm transition-all hover:bg-[#FF8C1A]"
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
                              className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 transition-all duration-200 hover:border-[#CBD5E1] hover:shadow-sm"
                            >
                              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                <div className="flex min-w-0 items-start gap-3">
                                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#F8FAFC] text-xs font-bold text-[#64748B] ring-1 ring-[#E2E8F0]">
                                    {lessonIndex + 1}
                                  </div>

                                  <div className="min-w-0">
                                    <h5 className="font-semibold text-[#1E293B]">
                                      {lesson.title}
                                    </h5>

                                    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                                      <span>
                                        {materials.length}{" "}
                                        {materials.length === 1
                                          ? "resource"
                                          : "resources"}
                                      </span>
                                      {lesson.duration_min > 0 && (
                                        <span>
                                          · {lesson.duration_min} min
                                        </span>
                                      )}
                                      {lesson.is_preview && (
                                        <span className="rounded-full bg-[#FFF7ED] px-2 py-0.5 text-[10px] font-bold text-[#C2410C]">
                                          Preview
                                        </span>
                                      )}
                                    </p>
                                  </div>
                                </div>

                                {canEdit && (
                                  <div className="flex items-center gap-2">
                                    <div
                                      className="flex items-center rounded-[8px] border border-[#E2E8F0] bg-white"
                                      role="group"
                                      aria-label={`Reorder ${lesson.title}`}
                                    >
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onMoveLesson(module.id, lesson.id, "up")
                                        }
                                        disabled={submitting || lessonIndex === 0}
                                        className="flex h-8 w-7 items-center justify-center text-[#64748B] transition hover:text-[#C2410C] disabled:cursor-not-allowed disabled:opacity-30"
                                        aria-label={`Move ${lesson.title} up`}
                                        title="Move lesson up"
                                      >
                                        <ChevronUp size={14} />
                                      </button>
                                      <span className="h-4 w-px bg-[#E2E8F0]" aria-hidden="true" />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onMoveLesson(module.id, lesson.id, "down")
                                        }
                                        disabled={submitting || lessonIndex === lessons.length - 1}
                                        className="flex h-8 w-7 items-center justify-center text-[#64748B] transition hover:text-[#C2410C] disabled:cursor-not-allowed disabled:opacity-30"
                                        aria-label={`Move ${lesson.title} down`}
                                        title="Move lesson down"
                                      >
                                        <ChevronDown size={14} />
                                      </button>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSelectedLesson({
                                          courseId,
                                          moduleId: module.id,
                                          lessonId: lesson.id,
                                        })
                                      }
                                      className="inline-flex items-center justify-center gap-1.5 rounded-[8px] bg-[#FFF7ED] px-3 py-2 text-xs font-bold text-[#C2410C] transition hover:bg-[#FFEDD5]"
                                    >
                                      <Plus size={14} />
                                      Add Material
                                    </button>
                                  </div>
                                )}
                              </div>

                              {/* Materials */}
                              <div className="mt-4 border-t border-[#E2E8F0] pt-3">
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
                                            courseId,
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
      <section className="mt-6 overflow-hidden rounded-[12px] border border-[#FF7A00]/40 bg-white shadow-sm">
        <div className="border-b border-[#FF7A00]/20 bg-[#FFF7ED]/60 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#FFEDD5] text-[#C2410C]">
                  <FileText size={16} />
                </div>

                <h2 className="font-bold text-[#1E293B]">
                  Add Learning Material
                </h2>
              </div>

              <p className="mt-1.5 text-sm text-[#475569]">
                Attach a resource to the selected lesson.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSelectedLesson(null)}
              className="rounded-[8px] p-2 text-[#64748B] transition hover:bg-white hover:text-[#1E293B]"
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
            onUpload={handleUploadMaterial}
            onClose={() => setSelectedLesson(null)}
            initialData={null}
          />
        </div>
      </section>
    )}
  </>
);
