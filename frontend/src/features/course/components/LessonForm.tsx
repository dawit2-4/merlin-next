"use client";

import React, { useState } from "react";
import { cn } from "@/utils/cn";
import { STITCH } from "./stitch";
import { RichTextEditor } from "./RichTextEditor";
import { validateVideoUrl } from "@/features/course/educatorCourse";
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
    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#1E293B] mb-1.5">
      {label}{required && <span className="text-[#DC2626] ml-1">*</span>}
    </label>
    <div className="relative">{children}</div>
    {helper && (
      <p className="mt-1 text-xs text-[#64748B]">{helper}</p>
    )}
    {error && (
      <p className="mt-1 text-xs text-[#DC2626] flex items-center gap-1">
        {error}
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

    const videoError = validateVideoUrl(data.video_url || "");
    if (videoError) newErrors.video_url = videoError;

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
    <div className={cn("bg-white rounded-[12px] border border-[#E2E8F0] shadow-sm p-6 sm:p-8", className)}>
      <h2 className="text-lg font-bold text-[#1E293B] mb-6">
        {mode === "edit" ? "Edit Lesson" : "Add New Lesson"}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-5">
        <FormField label="Lesson Title" required>
          <input
            type="text"
            value={data.title}
            onChange={(e) => setField("title", e.target.value)}
            placeholder="e.g. Introduction to Variables"
            className={STITCH.input}
            disabled={loading}
          />
          {errors.title && <span className="text-xs text-[#DC2626]">{errors.title}</span>}
        </FormField>

        {/* Lesson content — rich text (TipTap). The backend stores the
            resulting HTML in Lesson.content; LessonPlayer sanitizes it
            before rendering to learners. */}
        <FormField
          label="Lesson Content"
          helper="Headings, bold/italic/underline, lists, links, images and embedded videos. Content is saved as structured text."
        >
          <RichTextEditor
            value={data.content || ""}
            onChange={(html) => setField("content", html)}
            disabled={loading}
            label="Lesson content"
          />
        </FormField>

        {/* Video is a URL only — no video upload or streaming exists. */}
        <FormField
          label="Video URL"
          helper="Paste a link to a video — file upload is not available yet."
          error={errors.video_url}
        >
          <input
            type="url"
            value={data.video_url}
            onChange={(e) => setField("video_url", e.target.value)}
            placeholder="https://example.com/video.mp4"
            className={STITCH.input}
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
              className={STITCH.input}
              disabled={loading}
            />
          </FormField>

          <FormField label="Order Index" helper="Position within the module">
            <input
              type="number"
              min="0"
              value={String(data.order_index ?? 0)}
              onChange={(e) => setField("order_index", Number(e.target.value) || 0)}
              className={STITCH.input}
              disabled={loading}
            />
          </FormField>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <input
            type="checkbox"
            checked={data.is_preview ?? false}
            onChange={(e) => setField("is_preview", e.target.checked)}
            className="w-4 h-4 accent-[#FF7A00] rounded focus:ring-[#FF7A00] disabled:bg-[#F8FAFC]"
            disabled={loading}
          />
          <label className="text-sm text-[#475569] cursor-pointer disabled:opacity-50">
            Preview lesson (visible to non-enrolled users)
          </label>
        </div>

        <div className="pt-4 flex items-center gap-3">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              className={cn(STITCH.secondary, "px-5")}
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={loading}
            className={cn(STITCH.primary, "flex-1 px-5")}
          >
            {loading ? "Saving..." : mode === "edit" ? "Update Lesson" : "Add Lesson"}
          </button>
        </div>
      </form>
    </div>
  );
};
