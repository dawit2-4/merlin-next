"use client";

import React, { useState } from "react";
import { cn } from "@/utils/cn";
import { STITCH } from "./stitch";
import type { CreateModuleRequest, UpdateModuleRequest } from "@/types/course";

interface FormFieldProps {
  label: string;
  children: React.ReactNode;
  error?: string;
  required?: boolean;
}

const FormField: React.FC<FormFieldProps> = ({
  label,
  children,
  error,
  required = false,
}) => (
  <div className="mb-4">
    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#1E293B] mb-1.5">
      {label}{required && <span className="text-[#DC2626] ml-1">*</span>}
    </label>
    <div className="relative">{children}</div>
    {error && (
      <p className="mt-1 text-xs text-[#DC2626] flex items-center gap-1">
        {error}
      </p>
    )}
  </div>
);

interface ModuleFormProps {
  initialData?: Partial<CreateModuleRequest & UpdateModuleRequest>;
  onSubmit: (data: CreateModuleRequest | UpdateModuleRequest) => void | Promise<void>;
  onCancel?: () => void;
  loading?: boolean;
  mode?: "create" | "edit";
  className?: string;
}

export const ModuleForm: React.FC<ModuleFormProps> = ({
  initialData,
  onSubmit,
  onCancel,
  loading = false,
  mode = "create",
  className = "",
}) => {
  const [data, setData] = useState<CreateModuleRequest & UpdateModuleRequest>({
    title: initialData?.title || "",
    description: initialData?.description || "",
    order_index: initialData?.order_index ?? 0,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const setField = (key: string, value: string | number) => {
    setData((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: "" }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (!data.title.trim()) newErrors.title = "Title is required";

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    const payload: CreateModuleRequest & UpdateModuleRequest = {
      title: data.title.trim(),
      description: data.description?.trim() || undefined,
      order_index: data.order_index ?? 0,
    };

    onSubmit(payload);
  };

  return (
    <div className={cn("bg-white rounded-[12px] border border-[#E2E8F0] shadow-sm p-6 sm:p-8", className)}>
      <h2 className="text-lg font-bold text-[#1E293B] mb-6">
        {mode === "edit" ? "Edit Module" : "Add New Module"}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-5">
        <FormField label="Module Title" required>
          <input
            type="text"
            value={data.title}
            onChange={(e) => setField("title", e.target.value)}
            placeholder="e.g. Module 1: Getting Started"
            className={STITCH.input}
            disabled={loading}
          />
          {errors.title && <span className="text-xs text-[#DC2626]">{errors.title}</span>}
        </FormField>

        <FormField label="Description">
          <textarea
            value={data.description}
            onChange={(e) => setField("description", e.target.value)}
            rows={3}
            placeholder="What will this module cover?"
            className={STITCH.input}
            disabled={loading}
          />
        </FormField>

        <FormField label="Order Index">
          <input
            type="number"
            min="0"
            value={String(data.order_index ?? 0)}
            onChange={(e) => setField("order_index", Number(e.target.value) || 0)}
            placeholder="0"
            className={STITCH.input}
            disabled={loading}
          />
        </FormField>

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
            {loading ? "Saving..." : mode === "edit" ? "Update Module" : "Add Module"}
          </button>
        </div>
      </form>
    </div>
  );
};
