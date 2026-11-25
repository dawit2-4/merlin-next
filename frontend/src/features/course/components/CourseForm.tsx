"use client";

import React, { useState } from "react";
import { cn } from "@/utils/cn";
import {
  Plus,
  Minus,
  Trash2,
  Calendar,
  Tag,
  Briefcase,
  Percent,
} from "lucide-react";
import type {
  CourseStatus,
  CourseLevel,
  CreateCourseRequest,
  UpdateCourseRequest,
} from "@/types/course";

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
        {error}
      </p>
    )}
  </div>
);

interface CourseFormProps {
  initialData?: Partial<CreateCourseRequest & UpdateCourseRequest>;
  institutions: { id: string; name: string }[];
  categories: { id: string; name: string }[];
  onSubmit: (data: CreateCourseRequest | UpdateCourseRequest) => void;
  loading?: boolean;
  mode?: "create" | "edit";
  className?: string;
}

export const CourseForm: React.FC<CourseFormProps> = ({
  initialData,
  institutions,
  categories,
  onSubmit,
  loading = false,
  mode = "create",
  className = "",
}) => {
  const [data, setData] = useState<CreateCourseRequest & UpdateCourseRequest>({
    title: initialData?.title || "",
    slug: initialData?.slug || "",
    description: initialData?.description || "",
    short_description: initialData?.short_description || "",
    category_id: initialData?.category_id || "",
    institution_id:
      initialData?.institution_id || (institutions[0]?.id || ""),
    price: initialData?.price ?? undefined,
    currency: initialData?.currency || "USD",
    level: (initialData?.level as CourseLevel) || "beginner",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const setField = (key: string, value: string | number | undefined) => {
    setData((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: "" }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (!data.title.trim()) newErrors.title = "Title is required";
    if (!data.slug.trim()) newErrors.slug = "Slug is required";
    if (!data.description.trim()) newErrors.description = "Description is required";
    if (!data.institution_id) newErrors.institution_id = "Institution is required";

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    const payload: CreateCourseRequest & UpdateCourseRequest = {
      title: data.title.trim(),
      slug: data.slug.trim(),
      description: data.description.trim(),
      short_description: data.short_description?.trim() || undefined,
      category_id: data.category_id || undefined,
      institution_id: data.institution_id,
      ...(data.price !== undefined && data.price !== null
        ? { price: data.price }
        : {}),
      currency: data.currency || "USD",
      level: data.level || "beginner",
    };

    onSubmit(payload);
  };

  return (
    <div className={cn("bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8", className)}>
      <h2 className="text-lg font-bold text-slate-900 mb-6">
        {mode === "edit" ? "Edit Course" : "Create New Course"}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormField label="Course Title" required>
            <input
              type="text"
              value={data.title}
              onChange={(e) => setField("title", e.target.value)}
              placeholder="e.g. Introduction to Web Development"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FF6000]/50 focus:border-[#FF6000] outline-none transition-all disabled:bg-slate-50"
              disabled={loading}
            />
            {errors.title && <span className="text-xs text-red-600">{errors.title}</span>}
          </FormField>

          <FormField label="Slug">
            <input
              type="text"
              value={data.slug}
              onChange={(e) => setField("slug", e.target.value)}
              placeholder="e.g. intro-web-dev"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FF6000]/50 focus:border-[#FF6000] outline-none transition-all disabled:bg-slate-50"
              disabled={loading}
            />
            {errors.slug && <span className="text-xs text-red-600">{errors.slug}</span>}
          </FormField>
        </div>

        <FormField label="Description" required>
          <textarea
            value={data.description}
            onChange={(e) => setField("description", e.target.value)}
            rows={4}
            placeholder="Describe what students will learn in this course..."
            className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FF6000]/50 focus:border-[#FF6000] outline-none transition-all disabled:bg-slate-50"
            disabled={loading}
          />
          {errors.description && <span className="text-xs text-red-600">{errors.description}</span>}
        </FormField>

        <FormField label="Short Description">
          <textarea
            value={data.short_description}
            onChange={(e) => setField("short_description", e.target.value)}
            rows={3}
            placeholder="A brief summary for course cards..."
            className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FF6000]/50 focus:border-[#FF6000] outline-none transition-all disabled:bg-slate-50"
            disabled={loading}
          />
        </FormField>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormField label="Institution" required>
            <select
              value={data.institution_id}
              onChange={(e) => setField("institution_id", e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FF6000]/50 focus:border-[#FF6000] outline-none transition-all disabled:bg-slate-50"
              disabled={loading}
            >
              <option value="">Select an institution</option>
              {institutions.map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {inst.name}
                </option>
              ))}
            </select>
            {errors.institution_id && (
              <span className="text-xs text-red-600">{errors.institution_id}</span>
            )}
          </FormField>

          <FormField label="Category">
            <select
              value={data.category_id}
              onChange={(e) => setField("category_id", e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FF6000]/50 focus:border-[#FF6000] outline-none transition-all disabled:bg-slate-50"
              disabled={loading}
            >
              <option value="">No category</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </FormField>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <FormField label="Price (ETB)">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">ETB</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={data.price ?? ""}
                onChange={(e) => setField("price", e.target.value ? Number(e.target.value) : undefined)}
                placeholder="0.00"
                className="w-full pl-8 pr-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FF6000]/50 focus:border-[#FF6000] outline-none transition-all disabled:bg-slate-50"
                disabled={loading}
              />
            </div>
          </FormField>

          <FormField label="Currency">
            <select
              value={data.currency}
              onChange={(e) => setField("currency", e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FF6000]/50 focus:border-[#FF6000] outline-none transition-all disabled:bg-slate-50"
              disabled={loading}
            >
              <option value="USD">USD</option>
              <option value="ETB">ETB</option>
              <option value="EUR">EUR</option>
            </select>
          </FormField>

          <FormField label="Level">
            <select
              value={data.level}
              onChange={(e) => setField("level", e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FF6000]/50 focus:border-[#FF6000] outline-none transition-all disabled:bg-slate-50"
              disabled={loading}
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </FormField>
        </div>

        <div className="pt-4 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setData((prev) => ({ ...prev, price: 0 }))}
            disabled={loading}
            className="px-3 py-2 text-xs text-slate-500 hover:text-slate-700 transition-colors disabled:opacity-50"
          >
            Set Free
          </button>
          <button
            type="submit"
            disabled={loading}
            className="ml-auto px-5 py-2.5 rounded-xl bg-[#FF6000] hover:bg-[#E85500] text-white text-sm font-bold shadow-md shadow-orange-500/20 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Saving..." : mode === "edit" ? "Update Course" : "Create Course"}
          </button>
        </div>
      </form>
    </div>
  );
};
