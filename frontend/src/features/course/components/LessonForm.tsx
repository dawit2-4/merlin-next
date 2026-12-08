"use client";

import React, { useState } from "react";
import { cn } from "@/utils/cn";
import type { CreateLessonRequest, UpdateLessonRequest } from "@/types/course";

interface FormFieldProps {
  label: string;
  children: React.ReactNode;
  error?: string;
  required?: boolean;
  helper?: string;
}

const FormField: React.FC<FormFieldProps> = ({
  label,
  children,
  error,
  required = false,
  helper,
}) => (
  <div className="mb-4">
    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
      {label}{required && <span className="text-red-500 ml-1">*</span>}
    </label>
    <div className="relative">{children}</div>
    {helper && (
      <p className="mt-1 text-xs text-slate-500">{helper}</p>
    )}
    {error && (
      <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
        <span className="text-slate-400">{error}</span>
      </p>
    )}
  </div>
);

interface LessonFormProps {
  initialData?: Partial<CreateLessonRequest & UpdateLessonRequest>;
  onSubmit: (data: CreateLessonRequest | UpdateLessonRequest) => void | Promise<void>;
  onCancel?: () => void;
  loading?: boolean;
  mode?: "create" | "edit";
  className?: string;
}

export const LessonForm: React.FC<LessonFormProps> = ({
  initialData,
  onSubmit,
  onCancel,
  loading = false,
  mode = "create",
  className = "",
}) => {
  const [data, setData] = useState<CreateLessonRequest & UpdateLessonRequest>({
    title: initialData?.title || "",
    content: initialData?.content || "",
    video_url: initialData?.video_url || "",
    duration_min: initialData?.duration_min ?? 0,
    order_index: initialData?.order_index ?? 0,
    is_preview: initialData?.is_preview ?? false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const setField = (key: string, value: string | number | boolean) => {
    setData((prev) => ({ ...prev, [key]: value }));
    if (errors[key as keyof typeof errors]) {
      setErrors((prev) => ({ ...prev, [key]: "" }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (!data.title.trim()) newErrors.title = "Title is required";

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    const payload: CreateLessonRequest & UpdateLessonRequest = {
      title: data.title.trim(),
      content: data.content?.trim() || undefined,
      video_url: data.video_url?.trim() || undefined,
      duration_min: data.duration_min ?? 0,
      order_index: data.order_index ?? 0,
      is_preview: data.is_preview ?? false,
    };

    onSubmit(payload);
  };

  return (
    <div className={cn("bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8", className)}>
      <h2 className="text-lg font-bold text-slate-900 mb-6">
        {mode === "edit" ? "Edit Lesson" : "Add New Lesson"}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-5">
        <FormField label="Lesson Title" required>
          <input
            type="text"
            value={data.title}
            onChange={(e) => setField("title", e.target.value)}
            placeholder="e.g. Introduction to Variables"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-[8px] focus:ring-2 focus:ring-[#FF7A00]/25 focus:border-[#FF7A00] outline-none transition-all disabled:bg-slate-50"
            disabled={loading}
          />
          {errors.title && <span className="text-xs text-red-600">{errors.title}</span>}
        </FormField>

        <FormField label="Content (HTML/Text)">
          <textarea
            value={data.content}
            onChange={(e) => setField("content", e.target.value)}
            rows={6}
            placeholder="Full lesson content..."
            className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-[8px] focus:ring-2 focus:ring-[#FF7A00]/25 focus:border-[#FF7A00] outline-none transition-all disabled:bg-slate-50"
            disabled={loading}
          />
        </FormField>

        <FormField label="Video URL">
          <input
            type="url"
            value={data.video_url}
            onChange={(e) => setField("video_url", e.target.value)}
            placeholder="https://example.com/video.mp4"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-[8px] focus:ring-2 focus:ring-[#FF7A00]/25 focus:border-[#FF7A00] outline-none transition-all disabled:bg-slate-50"
            disabled={loading}
          />
        </FormField>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormField label="Duration (minutes)" helper="Estimated time to complete">
            <input
              type="number"
              min="0"
              value={String(data.duration_min ?? 0)}
              onChange={(e) => setField("duration_min", Number(e.target.value) || 0)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-[8px] focus:ring-2 focus:ring-[#FF7A00]/25 focus:border-[#FF7A00] outline-none transition-all disabled:bg-slate-50"
              disabled={loading}
            />
          </FormField>

          <FormField label="Order Index" helper="Position within the module">
            <input
              type="number"
              min="0"
              value={String(data.order_index ?? 0)}
              onChange={(e) => setField("order_index", Number(e.target.value) || 0)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-[8px] focus:ring-2 focus:ring-[#FF7A00]/25 focus:border-[#FF7A00] outline-none transition-all disabled:bg-slate-50"
              disabled={loading}
            />
          </FormField>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <input
            type="checkbox"
            checked={data.is_preview ?? false}
            onChange={(e) => setField("is_preview", e.target.checked)}
            className="w-4 h-4 text-primary-hover border-slate-200 rounded focus:ring-[#FF7A00] disabled:bg-slate-50"
            disabled={loading}
          />
          <label className="text-sm text-slate-700 cursor-pointer disabled:opacity-50">
            Preview lesson (visible to non-enrolled users)
          </label>
        </div>

        <div className="pt-4 flex items-center gap-3">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition-colors"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={loading}
            className="flex-1 px-5 py-2.5 rounded-[12px] bg-[#FF7A00] hover:bg-[#FF8C1A] text-[#1E293B] text-sm font-bold shadow-md shadow-orange-500/20 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Saving..." : mode === "edit" ? "Update Lesson" : "Add Lesson"}
          </button>
        </div>
      </form>
    </div>
  );
};
