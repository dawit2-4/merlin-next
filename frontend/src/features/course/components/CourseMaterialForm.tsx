"use client";

import React, { useState } from "react";
import { cn } from "@/utils/cn";

interface CourseMaterialFormProps {
  lessonId: string;
  onCreate: (material: {
    title: string;
    file_url: string;
    file_type: string;
  }) => void | Promise<void>;
  onClose: () => void;
  initialData?: {
    title: string;
    file_url: string;
    file_type: string;
  } | null;
}

export const CourseMaterialForm: React.FC<CourseMaterialFormProps> = ({
  lessonId,
  onCreate,
  onClose,
  initialData,
}) => {
  void lessonId; // Used for API context, not directly in component
  const [data, setData] = useState({
    title: initialData?.title || "",
    file_url: initialData?.file_url || "",
    file_type: initialData?.file_type || "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const fileTypes = [
    { label: "PDF", value: "application/pdf" },
    { label: "JPEG Image", value: "image/jpeg" },
    { label: "PNG Image", value: "image/png" },
    { label: "GIF Image", value: "image/gif" },
    { label: "MP4 Video", value: "video/mp4" },
    { label: "QuickTime Video", value: "video/quicktime" },
    { label: "MP3 Audio", value: "audio/mpeg" },
    { label: "WAV Audio", value: "audio/wav" },
    { label: "Word Document (.doc)", value: "application/msword" },
    {
      label: "Word Document (.docx)",
      value:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    },
    { label: "ZIP Archive", value: "application/zip" },
  ];

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (submitting) return;

    const newErrors: Record<string, string> = {};

    if (!data.title.trim()) {
      newErrors.title = "Title is required";
    }

    if (!data.file_url.trim()) {
      newErrors.file_url = "File URL is required";
    }

    if (!data.file_type.trim()) {
      newErrors.file_type = "File type is required";
    } else if (!fileTypes.some((type) => type.value === data.file_type)) {
      newErrors.file_type = "Please select a valid file type";
    }

    setErrors(newErrors);
    setSubmitError("");

    if (Object.keys(newErrors).length > 0) return;

    setSubmitting(true);

    try {
      await onCreate({
        title: data.title.trim(),
        file_url: data.file_url.trim(),
        file_type: data.file_type.trim(),
      });

      onClose();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to save material. Please try again.";

      setSubmitError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className={cn(
        "bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8",
      )}
    >
      <h2 className="text-lg font-bold text-slate-900 mb-6">
        {initialData ? "Edit Material" : "Add Material"}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Title */}
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
            Title <span className="text-red-500 ml-1">*</span>
          </label>

          <input
            type="text"
            value={data.title}
            onChange={(e) =>
              setData((prev) => ({ ...prev, title: e.target.value }))
            }
            placeholder="e.g. Introduction Video Handout"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-[8px] focus:ring-2 focus:ring-[#FF7A00]/25 focus:border-[#FF7A00] outline-none transition-all disabled:bg-slate-50"
            disabled={submitting}
          />

          {errors.title && (
            <p className="mt-1 text-xs text-red-600">{errors.title}</p>
          )}
        </div>

        {/* File URL */}
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
            File URL <span className="text-red-500 ml-1">*</span>
          </label>

          <input
            type="text"
            value={data.file_url}
            onChange={(e) =>
              setData((prev) => ({ ...prev, file_url: e.target.value }))
            }
            placeholder="https://example.com/file.pdf or upload path"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-[8px] focus:ring-2 focus:ring-[#FF7A00]/25 focus:border-[#FF7A00] outline-none transition-all disabled:bg-slate-50"
            disabled={submitting}
          />

          {errors.file_url && (
            <p className="mt-1 text-xs text-red-600">{errors.file_url}</p>
          )}
        </div>

        {/* File Type */}
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
            File Type <span className="text-red-500 ml-1">*</span>
          </label>

          <select
            value={data.file_type}
            onChange={(e) =>
              setData((prev) => ({ ...prev, file_type: e.target.value }))
            }
            className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-[8px] focus:ring-2 focus:ring-[#FF7A00]/25 focus:border-[#FF7A00] outline-none transition-all disabled:bg-slate-50"
            disabled={submitting}
          >
            <option value="">Select file type</option>

            {fileTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>

          {errors.file_type && (
            <p className="mt-1 text-xs text-red-600">{errors.file_type}</p>
          )}
        </div>

        {/* API error */}
        {submitError && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
            {submitError}
          </div>
        )}

        {/* Actions */}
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
            className="ml-auto px-5 py-2.5 rounded-[12px] bg-[#FF7A00] hover:bg-[#FF8C1A] text-[#1E293B] text-sm font-bold shadow-md shadow-orange-500/20 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting
              ? "Saving..."
              : initialData
                ? "Update Material"
                : "Create Material"}
          </button>
        </div>
      </form>
    </div>
  );
};
