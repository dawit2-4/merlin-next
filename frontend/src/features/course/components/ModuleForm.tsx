"use client";

import React, { useState } from "react";
import { cn } from "@/utils/cn";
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
    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
      {label}{required && <span className="text-red-500 ml-1">*</span>}
    </label>
    <div className="relative">{children}</div>
    {error && (
      <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
        <span className="text-slate-400">{error}</span>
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
    <div className={cn("bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8", className)}>
      <h2 className="text-lg font-bold text-slate-900 mb-6">
        {mode === "edit" ? "Edit Module" : "Add New Module"}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-5">
        <FormField label="Module Title" required>
          <input
            type="text"
            value={data.title}
            onChange={(e) => setField("title", e.target.value)}
            placeholder="e.g. Module 1: Getting Started"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-[8px] focus:ring-2 focus:ring-[#FF7A00]/25 focus:border-[#FF7A00] outline-none transition-all disabled:bg-slate-50"
            disabled={loading}
          />
          {errors.title && <span className="text-xs text-red-600">{errors.title}</span>}
        </FormField>

        <FormField label="Description">
          <textarea
            value={data.description}
            onChange={(e) => setField("description", e.target.value)}
            rows={3}
            placeholder="What will this module cover?"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-[8px] focus:ring-2 focus:ring-[#FF7A00]/25 focus:border-[#FF7A00] outline-none transition-all disabled:bg-slate-50"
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
            className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-[8px] focus:ring-2 focus:ring-[#FF7A00]/25 focus:border-[#FF7A00] outline-none transition-all disabled:bg-slate-50"
            disabled={loading}
          />
        </FormField>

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
            {loading ? "Saving..." : mode === "edit" ? "Update Module" : "Add Module"}
          </button>
        </div>
      </form>
    </div>
  );
};
