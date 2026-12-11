"use client";

import React from "react";
import type { LessonMaterial } from "@/types/course";
import { EmptyState } from "@/features/course/components";
import { STITCH } from "./stitch";
import { cn } from "@/utils/cn";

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
              className={cn(STITCH.primary, "px-4 py-2 text-sm")}
            >
              Add Material
            </button>
          )}

          {!canEdit && (
            <p className="text-sm text-[#64748B] text-center">
              Editing disabled for this course status
            </p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {renderedMaterials.map((material) => (
            <div
              key={material.id}
              className="flex items-center justify-between gap-3 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-3"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate text-sm text-[#1E293B]">
                  {material.title || "Untitled material"}
                </span>

                {material.file_type && (
                  <span className="flex-shrink-0 text-xs text-[#64748B]">
                    ({material.file_type})
                  </span>
                )}
              </div>

              {canEdit && onRemove && (
                <button
                  type="button"
                  onClick={() => onRemove(material.id)}
                  className="flex-shrink-0 text-xs font-semibold text-[#DC2626] transition-colors hover:text-[#991B1B]"
                  aria-label={`Remove ${material.title || "material"}`}
                >
                  Remove
                </button>
              )}

              {!canEdit && (
                <span className="flex-shrink-0 text-xs text-[#64748B]">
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
