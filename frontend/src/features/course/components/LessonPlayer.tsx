"use client";

import React, { useState } from "react";
import {
  Play,
  Pause,
  CheckCircle2,
  Check,
  ClipboardList,
  FileText,
  Video,
  Download,
  ExternalLink,
  BookOpen,
} from "lucide-react";
import { cn } from "@/utils/cn";
import type { Lesson, LessonMaterial, CourseMaterial } from "@/types/course";

interface LessonPlayerProps {
  lesson: Lesson;
  isCompleted: boolean;
  onToggleComplete: (completed: boolean) => void;
  isPreview?: boolean;
  className?: string;
  materials?: LessonMaterial[];
  courseMaterials?: CourseMaterial[];
  prevLessonId?: string | null;
  nextLessonId?: string | null;
  onPrevClick?: () => void;
  onNextClick?: () => void;
}

export const LessonPlayer: React.FC<LessonPlayerProps> = ({
  lesson,
  isCompleted,
  onToggleComplete,
  isPreview = false,
  className = "",
  materials = [],
  courseMaterials = [],
  prevLessonId,
  nextLessonId,
  onPrevClick,
  onNextClick,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [showMaterials, setShowMaterials] = useState(false);

  const handleToggleComplete = () => {
    onToggleComplete(!isCompleted);
  };

  return (
    <div
      className={cn(
        "bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden",
        className
      )}
    >
      {/* Header */}
      <div className="px-6 sm:px-8 py-5 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500">
            <Video className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">{lesson.title}</h3>
            <p className="text-xs text-slate-500">
              {lesson.duration_min} min • {lesson.is_preview ? "Preview" : "Lesson"}
            </p>
          </div>
        </div>

        {isPreview && (
          <span className="px-2.5 py-1 rounded-full bg-orange-50 text-primary-hover text-[10px] font-bold">
            Preview
          </span>
        )}
      </div>

      {/* Content area */}
      <div className="p-6 sm:p-8">
        {/* Video / Content */}
        <div className="aspect-video bg-slate-100 rounded-2xl mb-6 relative overflow-hidden">
          {lesson.video_url ? (
            <>
              <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="w-12 h-12 rounded-full bg-black/50 flex items-center justify-center text-white hover:bg-black/70 transition-colors backdrop-blur-sm"
                >
                  {isPlaying ? (
                    <Pause className="w-5 h-5" />
                  ) : (
                    <Play className="w-5 h-5 ml-0.5" />
                  )}
                </button>
              </div>
            </>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-400">
              <FileText className="w-12 h-12 mb-2" />
              <p className="text-sm">No video content available</p>
            </div>
          )}
        </div>

        {/* Lesson content text */}
        {lesson.content && (
          <div className="prose prose-slate max-w-none text-slate-600 leading-relaxed mb-6">
            <div
              dangerouslySetInnerHTML={{ __html: lesson.content }}
            />
          </div>
        )}

        {/* Learning Materials */}
        {(materials.length > 0 || courseMaterials.length > 0) && (
          <div className="mb-6">
            <button
              type="button"
              onClick={() => setShowMaterials(!showMaterials)}
              className="flex items-center gap-2 text-sm font-medium text-slate-700 hover:text-primary-hover transition-colors"
              aria-expanded={showMaterials}
            >
              <BookOpen className="w-4 h-4" />
              Learning Materials
              <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                {materials.length + courseMaterials.length}
              </span>
            </button>

            {showMaterials && (
              <div className="mt-4 space-y-3 animate-in slide-in-from-top-2 fade-in duration-200">
                {/* Lesson-specific materials */}
                {materials.length > 0 && (
                  <div>
                    <h5 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                      This Lesson
                    </h5>
                    <div className="space-y-2">
                      {materials.map((material) => (
                        <a
                          key={material.id}
                          href={material.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100 hover:border-[#FF6000]/50 hover:bg-white transition-all"
                        >
                          <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-slate-400">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-900 truncate">
                              {material.title}
                            </p>
                            <p className="text-xs text-slate-500">
                              {material.file_type} • {formatFileSize(material.file_size)}
                            </p>
                          </div>
                          <Download className="w-4 h-4 text-slate-400 hover:text-primary-hover transition-colors" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Course-level materials */}
                {courseMaterials.length > 0 && (
                  <div>
                    <h5 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                      Course Resources
                    </h5>
                    <div className="space-y-2">
                      {courseMaterials.map((material) => (
                        <a
                          key={material.id}
                          href={material.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100 hover:border-[#FF6000]/50 hover:bg-white transition-all"
                        >
                          <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-slate-400">
                            <BookOpen className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-900 truncate">
                              {material.title}
                            </p>
                            <p className="text-xs text-slate-500">
                              {material.file_type} • {formatFileSize(material.file_size)}
                            </p>
                          </div>
                          <ExternalLink className="w-4 h-4 text-slate-400 hover:text-primary-hover transition-colors" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Completion control & Navigation */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-4 border-t border-slate-100">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleToggleComplete}
              className={
                isCompleted
                  ? "w-10 h-10 rounded-xl border-2 border-[#FF6000] bg-primary text-on-primary transition-all flex items-center justify-center"
                  : "w-10 h-10 rounded-xl border-2 border-slate-200 text-slate-400 hover:border-[#FF6000] hover:text-primary-hover hover:bg-orange-50 transition-all flex items-center justify-center"
              }
              aria-label={isCompleted ? "Mark as incomplete" : "Mark as complete"}
            >
              {isCompleted ? (
                <Check className="w-4 h-4" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
            </button>
            <span className="text-sm font-medium text-slate-700 self-center">
              {isCompleted ? "Completed" : "Mark as complete"}
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
            <ClipboardList className="w-3 h-3" />
            <span>{lesson.order_index + 1}</span>

            {/* Prev/Next Navigation */}
            {(prevLessonId || nextLessonId) && (
              <div className="flex items-center gap-2 ml-2 sm:ml-4 border-l border-slate-200 pl-2 sm:pl-4">
                <button
                  onClick={onPrevClick}
                  disabled={!prevLessonId}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-1"
                  aria-label="Previous lesson"
                >
                  Previous
                </button>
                <button
                  onClick={onNextClick}
                  disabled={!nextLessonId}
                  className="px-3 py-1.5 text-xs font-medium text-primary-hover bg-white border border-[#FF6000] rounded-lg hover:bg-[#FFF5F0] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-1"
                  aria-label="Next lesson"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}
