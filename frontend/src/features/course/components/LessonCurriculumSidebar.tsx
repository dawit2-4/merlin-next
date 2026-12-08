"use client";

import React, { useState } from "react";
import { ChevronRight, ChevronDown, CheckCircle, Lock, Play } from "lucide-react";
import { cn } from "@/utils/cn";
import type { CourseModuleWithLessons, Lesson } from "@/types/course";

interface LessonCurriculumSidebarProps {
  modules: CourseModuleWithLessons[];
  currentLessonId: string;
  completedLessonIds: string[];
  prevLessonId: string | null;
  nextLessonId: string | null;
  onLessonClick: (lessonId: string) => void;
  onPrevClick: () => void;
  onNextClick: () => void;
  canAccessLesson: (lesson: Lesson) => boolean;
  isPreviewLesson: (lesson: Lesson) => boolean;
}

export function LessonCurriculumSidebar({
  modules,
  currentLessonId,
  completedLessonIds,
  prevLessonId,
  nextLessonId,
  onLessonClick,
  onPrevClick,
  onNextClick,
  canAccessLesson,
  isPreviewLesson,
}: LessonCurriculumSidebarProps) {
  const [expandedModules, setExpandedModules] = useState<Set<string>>(
    new Set(
      modules
        .filter((module) =>
          module.lessons?.some((lesson) => lesson.id === currentLessonId),
        )
        .map((module) => module.id),
    ),
  );

  const toggleModule = (moduleId: string) => {
    setExpandedModules((prev) => {
      const next = new Set(prev);
      if (next.has(moduleId)) {
        next.delete(moduleId);
      } else {
        next.add(moduleId);
      }
      return next;
    });
  };

  const isLessonCompleted = (lessonId: string) => completedLessonIds.includes(lessonId);
  const isCurrentLesson = (lessonId: string) => lessonId === currentLessonId;
  const canAccess = (lesson: Lesson) => canAccessLesson(lesson);
  const isPreview = (lesson: Lesson) => isPreviewLesson(lesson);

  return (
    <aside className="hidden lg:block w-80 flex-shrink-0 border-l border-[#E2E8F0] bg-slate-50 p-4 h-[calc(100vh-4rem)] sticky top-16 overflow-y-auto">
      <div className="mb-4">
        <h2 className="text-sm font-semibold text-slate-900 mb-2">Course Content</h2>
        {modules.length > 0 && (
          <div className="flex items-center gap-2 mb-3">
            <button
              onClick={onPrevClick}
              disabled={!prevLessonId}
              className="flex-1 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-1"
            >
              <ChevronRight className="w-3 h-3" />
              Previous
            </button>
            <button
              onClick={onNextClick}
              disabled={!nextLessonId}
              className="flex-1 px-3 py-2 text-xs font-medium text-primary-hover bg-white border border-[#FF7A00] rounded-lg hover:bg-[#FFF5F0] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-1"
            >
              Next
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      <nav className="space-y-3" aria-label="Course curriculum">
        {modules.map((module) => {
          const isExpanded = expandedModules.has(module.id);
          const moduleLessons = module.lessons || [];
          const hasCurrentLesson = moduleLessons.some(
            (lesson) => lesson.id === currentLessonId,
          );

          return (
            <div
              key={module.id}
              className={cn(
                "rounded-xl border border-[#E2E8F0] bg-white overflow-hidden transition-all",
                hasCurrentLesson && "ring-2 ring-[#FF7A00]/30",
              )}
            >
              <button
                type="button"
                onClick={() => toggleModule(module.id)}
                className="w-full px-4 py-3 flex items-center justify-between text-left"
                aria-expanded={isExpanded}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <ChevronDown
                    className={cn(
                      "w-4 h-4 text-slate-500 flex-shrink-0 transition-transform",
                      isExpanded && "rotate-180",
                    )}
                  />
                  <span className="text-sm font-medium text-slate-900 truncate">
                    {module.title}
                  </span>
                  {module.lessons?.length && (
                    <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                      {module.lessons.length} lessons
                    </span>
                  )}
                </div>
              </button>

              {isExpanded && moduleLessons.length > 0 && (
                <div className="border-t border-[#E2E8F0] divide-y divide-slate-100">
                  {moduleLessons.map((lesson) => {
                    const completed = isLessonCompleted(lesson.id);
                    const current = isCurrentLesson(lesson.id);
                    const accessible = canAccess(lesson);
                    const preview = isPreview(lesson);

                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => accessible && onLessonClick(lesson.id)}
                        disabled={!accessible}
                        className={cn(
                          "w-full px-4 py-3 flex items-center gap-3 text-left min-w-0 transition-colors",
                          current &&
                            "bg-[#FFF5F0] border-l-2 border-[#FF7A00] pl-3",
                          completed && !current && "bg-slate-50",
                          !accessible && "opacity-50 cursor-not-allowed",
                        )}
                        aria-current={current ? "step" : undefined}
                      >
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {completed ? (
                            <CheckCircle className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                          ) : current ? (
                            <div className="w-5 h-5 bg-[#FF7A00] rounded-full flex-shrink-0" />
                          ) : accessible ? (
                            <Play className="w-5 h-5 text-slate-400 flex-shrink-0" />
                          ) : (
                            <Lock className="w-5 h-5 text-slate-300 flex-shrink-0" />
                          )}

                          {preview && accessible && !completed && !current && (
                            <span className="text-[10px] font-medium text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">
                              Preview
                            </span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p
                            className={cn(
                              "text-sm truncate font-medium",
                              current ? "text-primary-hover" : "text-slate-900",
                              completed && !current && "text-slate-500 line-through",
                              !accessible && "text-slate-400",
                            )}
                          >
                            {lesson.title}
                          </p>
                          {lesson.duration_min && (
                            <p className="text-xs text-slate-400 mt-0.5">
                              {lesson.duration_min} min
                            </p>
                          )}
                        </div>

                        {current && (
                          <span className="text-xs font-medium text-primary-hover bg-[#FFF5F0] px-2 py-0.5 rounded-full">
                            Current
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {modules.length === 0 && (
          <div className="text-center py-8 text-slate-500">
            <p className="text-sm">No modules in this course yet.</p>
          </div>
        )}
      </nav>

      {/* Mobile Prev/Next */}
      <div className="lg:hidden mt-4 border-t border-slate-200 pt-4">
        <div className="flex items-center gap-2">
          <button
            onClick={onPrevClick}
            disabled={!prevLessonId}
            className="flex-1 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-1"
          >
            <ChevronRight className="w-4 h-4" />
            Previous
          </button>
          <button
            onClick={onNextClick}
            disabled={!nextLessonId}
            className="flex-1 px-4 py-2 text-sm font-medium text-primary-hover bg-white border border-[#FF7A00] rounded-lg hover:bg-[#FFF5F0] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-1"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}