"use client";

import React from "react";
import type { LessonMaterial } from "@/types/course";
import { EmptyState } from "@/features/course/components";

interface CourseMaterialListProps {
  materials: LessonMaterial[] | null;
  lessonTitle: string;
  onRemove?: (materialId: string) => void;
  showAddMaterial?: () => void;
}

export const CourseMaterialList: React.FC<CourseMaterialListProps> = ({
  materials,
  lessonTitle,
  onRemove,
  showAddMaterial,
}) => {
  const renderedMaterials = materials ?? [];
  const canEdit = !!onRemove && !!showAddMaterial;

  return (
    <div className="space-y-4">
      {renderedMaterials.length === 0 ? (
        <div className="space-y-3">
          <EmptyState
            title={`No materials for ${lessonTitle}`}
            description={canEdit
              ? "Add your first material to provide additional resources for this lesson."
              : "Materials cannot be added while the course is under review or rejected."}
          />

          {canEdit && (
            <button
              type="button"
              onClick={showAddMaterial}
              className="rounded-xl bg-[#FF7A00] px-4 py-2 text-sm font-bold text-[#1E293B] transition-colors hover:bg-[#FF8C1A] focus:outline-none focus:ring-2 focus:ring-[#FF7A00] focus:ring-offset-2"
            >
              Add Material
            </button>
          )}

          {!canEdit && (
            <p className="text-sm text-slate-500 dark:text-slate-400 text-center">
              Editing disabled for this course status
            </p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {renderedMaterials.map((material) => (
            <div
              key={material.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/60 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate text-sm text-slate-700 dark:text-slate-200">
                  {material.title || "Untitled material"}
                </span>

                {material.file_type && (
                  <span className="flex-shrink-0 text-xs text-slate-500 dark:text-slate-400">
                    ({material.file_type})
                  </span>
                )}
              </div>

              {canEdit && onRemove && (
                <button
                  type="button"
                  onClick={() => onRemove(material.id)}
                  className="flex-shrink-0 text-xs text-red-600 transition-colors hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                  aria-label={`Remove ${material.title || "material"}`}
                >
                  Remove
                </button>
              )}

              {!canEdit && (
                <span className="flex-shrink-0 text-xs text-slate-500 dark:text-slate-400">
                  Locked
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
