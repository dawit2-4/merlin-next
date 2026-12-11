"use client";

import React, { useState } from "react";
import { Upload, X } from "lucide-react";
import { cn } from "@/utils/cn";
import { STITCH } from "./stitch";
import {
  ALLOWED_MATERIAL_MIME_TYPES,
  MAX_MATERIAL_FILE_SIZE,
  validateMaterialFile,
} from "@/features/course/educatorCourse";

interface CourseMaterialFormProps {
  lessonId: string;
  onCreate: (material: {
    title: string;
    file_url: string;
    file_type: string;
  }) => void | Promise<void>;
  /** Real file upload (P2): uploads the picked file to the object store. */
  onUpload?: (file: File, title: string) => void | Promise<void>;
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
  onUpload,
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

  // Real file upload (P2): the picked file is uploaded to the object
  // store on submit (POST .../materials/upload); the URL path below
  // remains for link-only materials when no file is picked.
  const [pickedFile, setPickedFile] = useState<File | null>(null);
  const [pickedFileError, setPickedFileError] = useState<string | null>(null);

  const handlePickFile = (file: File | undefined) => {
    setPickedFileError(null);
    if (!file) return;
    const error = validateMaterialFile(file);
    if (error) {
      setPickedFile(null);
      setPickedFileError(error);
      return;
    }
    setPickedFile(file);
    // Pre-fill the title from the validated file.
    setData((prev) => ({
      ...prev,
      title: prev.title || file.name,
      file_type: prev.file_type || file.type,
    }));
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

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

    // A picked file is uploaded instead of a link; otherwise a URL is required.
    if (!pickedFile && !data.file_url.trim()) {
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
      if (pickedFile && onUpload) {
        await onUpload(pickedFile, data.title.trim());
      } else {
        await onCreate({
          title: data.title.trim(),
          file_url: data.file_url.trim(),
          file_type: data.file_type.trim(),
        });
      }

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
        "bg-white rounded-[12px] border border-[#E2E8F0] shadow-sm p-6 sm:p-8",
      )}
    >
      <h2 className="text-lg font-bold text-[#1E293B] mb-6">
        {initialData ? "Edit Material" : "Add Material"}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Upload a file — validated, then uploaded to the object store. */}
        <div>
          <p className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#1E293B]">
            Upload a file
          </p>
          {pickedFile ? (
            <div className="flex items-center justify-between gap-3 rounded-[12px] border border-[#059669]/30 bg-[#059669]/[0.04] px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#1E293B]">
                  {pickedFile.name}
                </p>
                <p className="text-xs text-[#64748B]">
                  {pickedFile.type} · {formatFileSize(pickedFile.size)} — checked against the backend rules
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPickedFile(null);
                  setPickedFileError(null);
                }}
                disabled={submitting}
                className="shrink-0 rounded-[8px] p-1.5 text-[#64748B] transition hover:text-[#DC2626] disabled:opacity-50"
                aria-label="Remove picked file"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[12px] border-2 border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 py-6 text-center transition hover:border-[#FF7A00]/50 hover:bg-[#FFF7ED]/50">
              <Upload className="h-5 w-5 text-[#C2410C]" />
              <span className="text-sm font-semibold text-[#1E293B]">
                Choose a file to upload
              </span>
              <span className="text-xs text-[#64748B]">
                PDF, images, video, audio, Word, ZIP — up to{" "}
                {MAX_MATERIAL_FILE_SIZE / (1024 * 1024)} MB
              </span>
              <input
                type="file"
                accept={ALLOWED_MATERIAL_MIME_TYPES.join(",")}
                className="hidden"
                onChange={(e) => handlePickFile(e.target.files?.[0])}
              />
            </label>
          )}
          {pickedFileError && (
            <p className="mt-1 text-xs text-[#DC2626]">{pickedFileError}</p>
          )}
          <p className="mt-2 text-xs leading-5 text-[#64748B]">
            The file is uploaded to secure storage when you save — up to
            50 MB. Or leave it empty and add the material by link below.
          </p>
        </div>

        {/* Title */}
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[#1E293B] mb-1.5">
            Title <span className="text-[#DC2626] ml-1">*</span>
          </label>

          <input
            type="text"
            value={data.title}
            onChange={(e) =>
              setData((prev) => ({ ...prev, title: e.target.value }))
            }
            placeholder="e.g. Introduction Video Handout"
            className={STITCH.input}
            disabled={submitting}
          />

          {errors.title && (
            <p className="mt-1 text-xs text-[#DC2626]">{errors.title}</p>
          )}
        </div>

        {/* File URL — only needed when no file is uploaded. */}
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[#1E293B] mb-1.5">
            File URL <span className="text-[#DC2626] ml-1">*</span>
          </label>

          <input
            type="text"
            value={data.file_url}
            onChange={(e) =>
              setData((prev) => ({ ...prev, file_url: e.target.value }))
            }
            placeholder="https://example.com/file.pdf"
            className={STITCH.input}
            disabled={submitting}
          />

          <p className="mt-1 text-xs text-[#64748B]">
            Paste a link to a file or video, or upload a file above instead.
          </p>

          {errors.file_url && (
            <p className="mt-1 text-xs text-[#DC2626]">{errors.file_url}</p>
          )}
        </div>

        {/* File Type */}
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[#1E293B] mb-1.5">
            File Type <span className="text-[#DC2626] ml-1">*</span>
          </label>

          <select
            value={data.file_type}
            onChange={(e) =>
              setData((prev) => ({ ...prev, file_type: e.target.value }))
            }
            className={STITCH.input}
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
            <p className="mt-1 text-xs text-[#DC2626]">{errors.file_type}</p>
          )}
        </div>

        {/* API error */}
        {submitError && (
          <div className="rounded-[12px] border border-[#DC2626]/25 bg-[#DC2626]/[0.03] p-3 text-sm text-[#DC2626]">
            {submitError}
          </div>
        )}

        {/* Actions */}
        <div className="pt-4 flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-3 py-2 text-xs font-semibold text-[#475569] hover:text-[#1E293B] transition-colors disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={submitting}
            className={cn(STITCH.primary, "ml-auto px-5")}
          >
            {submitting
              ? "Saving..."
              : initialData
                ? "Update Material"
                : "Create Material"}
          </button>
        </div>

        {/* Upload feedback: the upload goes through fetch, which
            exposes no byte progress, so this is an honest indeterminate
            state — never a fake percentage. */}
        {submitting && pickedFile && (
          <div role="status" aria-live="polite">
            <p className="text-xs font-semibold text-[#1E293B]">
              Uploading {pickedFile.name}…
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#F1F5F9]">
              <div className="h-full w-1/3 animate-pulse rounded-full bg-[#FF7A00]" />
            </div>
            <p className="mt-1.5 text-xs text-[#64748B]">
              Keep this window open until the upload finishes.
            </p>
          </div>
        )}
      </form>
    </div>
  );
};
