"use client";

import React, { useState, useEffect } from "react";
import { cn } from "@/utils/cn";
import type {
  CourseLevel,
  CreateCourseRequest,
  UpdateCourseRequest,
  CourseAccessType,
} from "@/types/course";

interface FormFieldProps {
  label: string;
  children: React.ReactNode;
  error?: string;
  required?: boolean;
  helperText?: string;
}

const FormField: React.FC<FormFieldProps> = ({
  label,
  children,
  error,
  required = false,
  helperText,
}) => (
  <div className="mb-4">
    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
      {label}{required && <span className="text-red-500 ml-1">*</span>}
    </label>
    <div className="relative">{children}</div>
    {helperText && (
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{helperText}</p>
    )}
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
  onSubmit: (data: CreateCourseRequest | UpdateCourseRequest) => void | Promise<void>;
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
  // Access type state: free or premium (paid)
  const [accessType, setAccessType] = useState<CourseAccessType>(
    initialData?.price && initialData.price > 0 ? "premium" : "free"
  );

  const [data, setData] = useState<CreateCourseRequest & UpdateCourseRequest>({
    title: initialData?.title || "",
    slug: initialData?.slug || "",
    description: initialData?.description || "",
    short_description: initialData?.short_description || "",
    category_id: initialData?.category_id || "",
    institution_id:
      initialData?.institution_id || (institutions[0]?.id || ""),
    price: initialData?.price ?? undefined,
    currency: initialData?.currency || "ETB",
    level: (initialData?.level as CourseLevel) || "beginner",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Sync accessType with price changes
  useEffect(() => {
    if (data.price !== undefined && data.price !== null && data.price > 0) {
      setAccessType("premium");
    } else if (data.price === 0 || data.price === undefined || data.price === null) {
      setAccessType("free");
    }
  }, [data.price]);

  // When access type changes, update price accordingly
  const handleAccessTypeChange = (newType: CourseAccessType) => {
    setAccessType(newType);
    if (newType === "free") {
      setData((prev) => ({ ...prev, price: 0 }));
    }
  };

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
    if (accessType === "premium" && (!data.price || data.price <= 0)) {
      newErrors.price = "Price must be greater than 0 for paid courses";
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    const payload: CreateCourseRequest & UpdateCourseRequest = {
      title: data.title.trim(),
      slug: data.slug.trim(),
      description: data.description.trim(),
      short_description: data.short_description?.trim() || undefined,
      category_id: data.category_id || undefined,
      institution_id: data.institution_id,
      ...(accessType === "premium" && data.price !== undefined && data.price !== null
        ? { price: data.price }
        : { price: 0 }),
      currency: data.currency || "ETB",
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

        {/* Pricing Section */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Course Pricing</span>
          </div>

          {/* Free / Paid Toggle */}
          <FormField label="Access Type" required helperText="Free courses have no price. Paid courses require a price greater than 0.">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleAccessTypeChange("free")}
                disabled={loading}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-2 px-4 py-4 rounded-2xl border-2 transition-all",
                  "focus:outline-none focus:ring-2 focus:ring-[#FF6000]/50 focus:ring-offset-2",
                  accessType === "free"
                    ? "border-[#FF6000] bg-orange-50 dark:bg-orange-950/30"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600 dark:hover:bg-slate-700",
                  "disabled:opacity-50 disabled:cursor-not-allowed"
                )}
              >
                <input
                  type="radio"
                  name="access-type"
                  value="free"
                  checked={accessType === "free"}
                  onChange={() => handleAccessTypeChange("free")}
                  disabled={loading}
                  className="sr-only"
                />
                <div className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center transition-all",
                  accessType === "free"
                    ? "bg-[#FF6000] text-white shadow-lg shadow-orange-500/25"
                    : "bg-slate-100 text-slate-400 dark:bg-slate-700 dark:text-slate-500"
                )}>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <span className="text-sm font-semibold">Free</span>
                <span className="text-xs text-slate-500">No charge</span>
              </button>

              <button
                type="button"
                onClick={() => handleAccessTypeChange("premium")}
                disabled={loading}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-2 px-4 py-4 rounded-2xl border-2 transition-all",
                  "focus:outline-none focus:ring-2 focus:ring-[#FF6000]/50 focus:ring-offset-2",
                  accessType === "premium"
                    ? "border-[#FF6000] bg-orange-50 dark:bg-orange-950/30"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600 dark:hover:bg-slate-700",
                  "disabled:opacity-50 disabled:cursor-not-allowed"
                )}
              >
                <input
                  type="radio"
                  name="access-type"
                  value="premium"
                  checked={accessType === "premium"}
                  onChange={() => handleAccessTypeChange("premium")}
                  disabled={loading}
                  className="sr-only"
                />
                <div className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center transition-all",
                  accessType === "premium"
                    ? "bg-[#FF6000] text-white shadow-lg shadow-orange-500/25"
                    : "bg-slate-100 text-slate-400 dark:bg-slate-700 dark:text-slate-500"
                )}>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.759 1.117l-.363 1.148A18.074 18.074 0 0112.068 7H11.43c-.271 0-.538.026-.798.077L11.132 8h.298a3.24 3.24 0 011.106 2.448l-1.903 3.527A22.177 22.177 0 0012 18.123a22.177 22.177 0 003.807-2.597l1.903 3.527a3.24 3.24 0 001.106-2.448h.298l-.363-1.147A12.315 12.315 0 0015 11c0-1.657-1.343-3-3-3z" />
                  </svg>
                </div>
                <span className="text-sm font-semibold">Paid</span>
                <span className="text-xs text-slate-500">Set a price</span>
              </button>
            </div>
          </FormField>

          {/* Price Input - Only shown for Paid courses */}
          {accessType === "premium" && (
            <FormField label="Price (ETB)" required helperText="Enter the course price in ETB. Minimum 0.01.">
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-medium">ETB</span>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={data.price ?? ""}
                  onChange={(e) => setField("price", e.target.value ? Number(e.target.value) : undefined)}
                  placeholder="0.00"
                  className="w-full pl-10 pr-3.5 py-3 text-base border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FF6000]/50 focus:border-[#FF6000] outline-none transition-all disabled:bg-slate-50"
                  disabled={loading}
                  autoComplete="off"
                />
              </div>
              {errors.price && <span className="text-xs text-red-600">{errors.price}</span>}
            </FormField>
          )}

          {/* Currency - Hidden when Free, shown for Paid */}
          {accessType === "premium" && (
            <FormField label="Currency">
              <select
                value={data.currency}
                onChange={(e) => setField("currency", e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FF6000]/50 focus:border-[#FF6000] outline-none transition-all disabled:bg-slate-50"
                disabled={loading}
              >
                <option value="ETB">ETB</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
              </select>
            </FormField>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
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