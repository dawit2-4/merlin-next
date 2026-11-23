"use client";

import React, { useState } from "react";
import { cn } from "@/utils/cn";
import type { CourseModule } from "@/types/course";

interface CourseModuleFormProps {
  courseId: string;
  onCreate: (data: any) => void;
  onUpdate: (data: any) => void;
  onClose: () => void;
  initialData?: CourseModule | null;
  isEditing?: boolean;
  setShowCreate?: (value: boolean) => void;
  setEditingModuleId?: (value: string | null) => void;
  setModuleFormData?: (value: {
    title: string;
    description: string;
    order_index: number;
  }) => void;
}

export const CourseModuleForm: React.FC<CourseModuleFormProps> = ({
  courseId,
  onCreate,
  onUpdate,
  onClose,
  initialData,
  isEditing = false,
  setShowCreate,
  setEditingModuleId,
  setModuleFormData,
}) => {
  const [data, setData] = useState({
    title: initialData?.title || "",
    description: initialData?.description || "",
    order_index: initialData?.order_index ?? 0,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (!data.title.trim()) newErrors.title = "Title is required";
    if (!data.description.trim()) newErrors.description = "Description is required";

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    if (isEditing) {
      onUpdate({
        title: data.title.trim(),
        description: data.description.trim(),
        order_index: data.order_index,
      });
    } else {
      onCreate({
        title: data.title.trim(),
        description: data.description.trim(),
        order_index: data.order_index,
      });
    }
  };

  return (
    <div className={cn("bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8")}>
      <h2 className="text-lg font-bold text-slate-900 mb-6">
        {isEditing ? "Edit Module" : "Create New Module"}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Module Title <span className="text-red-500 ml-1">*</span>
            </label>
            <input
              type="text"
              value={data.title}
              onChange={(e) =>
                setData((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder="e.g. Introduction to Web Development"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FF6000]/50 focus:border-[#FF6000] outline-none transition-all disabled:bg-slate-50"
              disabled={submitting}
            />
            {errors.title && (
              <p className="mt-1 text-xs text-red-600">
                <span className="w-3 h-3 flex-shrink-0">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="12"
                    height="12"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </span>
                {errors.title}
              </p>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Order Index
            </label>
            <input
              type="number"
              value={data.order_index}
              onChange={(e) =>
                setData((prev) => ({ ...prev, order_index: Number(e.target.value) }))
              }
              min="0"
              step="1"
              placeholder="0"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FF6000]/50 focus:border-[#FF6000] outline-none transition-all disabled:bg-slate-50"
              disabled={submitting}
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
            Description
          </label>
          <textarea
            value={data.description}
            onChange={(e) =>
              setData((prev) => ({ ...prev, description: e.target.value }))
            }
            rows={3}
            placeholder="Describe what students will learn in this module..."
            className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FF6000]/50 focus:border-[#FF6000] outline-none transition-all disabled:bg-slate-50"
            disabled={submitting}
          />
          {errors.description && (
            <p className="mt-1 text-xs text-red-600">
              <span className="w-3 h-3 flex-shrink-0">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="12"
                  height="12"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </span>
              {errors.description}
            </p>
          )}
        </div>

        <div className="pt-4 flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-3 py-2 text-xs text-slate-500 hover:text-slate-700 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="ml-auto px-5 py-2.5 rounded-xl bg-[#FF6000] hover:bg-[#E85500] text-white text-sm font-bold shadow-md shadow-orange-500/20 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? "Saving..." : isEditing ? "Update Module" : "Create Module"}
          </button>
        </div>
      </form>
    </div>
  );
};