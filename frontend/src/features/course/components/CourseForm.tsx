"use client";

import React, { useState, useEffect } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/utils/cn";
import { STITCH } from "./stitch";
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

const inputClass = STITCH.input;

const FormField: React.FC<FormFieldProps> = ({
  label,
  children,
  error,
  required = false,
  helperText,
}) => (
  <div className="mb-4">
    <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#1E293B]">
      {label}
      {required && <span className="ml-1 text-[#DC2626]">*</span>}
    </label>
    <div className="relative">{children}</div>
    {helperText && (
      <p className="mt-1 text-xs text-[#64748B]">{helperText}</p>
    )}
    {error && (
      <p className="mt-1 flex items-center gap-1 text-xs text-[#DC2626]">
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
  /**
   * Stitch screen 2: the create flow is presented as a 3-step wizard.
   * Step 1 Basic Information, Step 2 Access & Pricing, Step 3 Review.
   * Every step uses only real fields that the backend accepts; there is
   * no learning-objectives field in the API, so none is collected.
   * Edit mode always uses the single form.
   */
  wizard?: boolean;
}

const WIZARD_STEPS = [
  { id: 1, label: "Basic Information" },
  { id: 2, label: "Access & Pricing" },
  { id: 3, label: "Review & Create" },
] as const;

export const CourseForm: React.FC<CourseFormProps> = ({
  initialData,
  institutions,
  categories,
  onSubmit,
  loading = false,
  mode = "create",
  className = "",
  wizard = false,
}) => {
  const useWizard = wizard && mode === "create";
  const [step, setStep] = useState(1);

  // Access type state: free or premium (paid)
  const [accessType, setAccessType] = useState<CourseAccessType>(
    initialData?.price && initialData.price > 0 ? "premium" : "free",
  );

  const [data, setData] = useState<CreateCourseRequest & UpdateCourseRequest>({
    title: initialData?.title || "",
    slug: initialData?.slug || "",
    description: initialData?.description || "",
    short_description: initialData?.short_description || "",
    category_id: initialData?.category_id || "",
    institution_id:
      initialData?.institution_id || institutions[0]?.id || "",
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

  const validateStep = (stepNumber: number): boolean => {
    const newErrors: Record<string, string> = {};
    if (stepNumber === 1) {
      if (!data.title.trim()) newErrors.title = "Title is required";
      if (!data.slug.trim()) newErrors.slug = "Slug is required";
      if (!data.description.trim())
        newErrors.description = "Description is required";
      if (!data.institution_id)
        newErrors.institution_id = "Institution is required";
    }
    if (stepNumber === 2) {
      if (accessType === "premium" && (!data.price || data.price <= 0)) {
        newErrors.price = "Price must be greater than 0 for paid courses";
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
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

    submitPayload();
  };

  const submitPayload = () => {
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

  const goNext = () => {
    if (validateStep(step)) setStep((s) => Math.min(s + 1, 3));
  };

  const institutionName =
    institutions.find((i) => i.id === data.institution_id)?.name || "—";
  const categoryName =
    categories.find((c) => c.id === data.category_id)?.name || "No category";

  const basicFields = (
    <>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <FormField label="Course Title" required error={errors.title}>
          <input
            type="text"
            value={data.title}
            onChange={(e) => setField("title", e.target.value)}
            placeholder="e.g. Introduction to Web Development"
            className={inputClass}
            disabled={loading}
          />
        </FormField>

        <FormField label="Slug" required error={errors.slug}>
          <input
            type="text"
            value={data.slug}
            onChange={(e) => setField("slug", e.target.value)}
            placeholder="e.g. intro-web-dev"
            className={inputClass}
            disabled={loading}
          />
        </FormField>
      </div>

      <FormField label="Description" required error={errors.description}>
        <textarea
          value={data.description}
          onChange={(e) => setField("description", e.target.value)}
          rows={4}
          placeholder="Describe what students will learn in this course..."
          className={inputClass}
          disabled={loading}
        />
      </FormField>

      <FormField label="Short Description">
        <textarea
          value={data.short_description}
          onChange={(e) => setField("short_description", e.target.value)}
          rows={3}
          placeholder="A brief summary for course cards..."
          className={inputClass}
          disabled={loading}
        />
      </FormField>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <FormField label="Institution" required error={errors.institution_id}>
          <select
            value={data.institution_id}
            onChange={(e) => setField("institution_id", e.target.value)}
            className={inputClass}
            disabled={loading}
          >
            <option value="">Select an institution</option>
            {institutions.map((inst) => (
              <option key={inst.id} value={inst.id}>
                {inst.name}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Category">
          <select
            value={data.category_id}
            onChange={(e) => setField("category_id", e.target.value)}
            className={inputClass}
            disabled={loading}
          >
            <option value="">No category</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <FormField label="Level">
          <select
            value={data.level}
            onChange={(e) => setField("level", e.target.value)}
            className={inputClass}
            disabled={loading}
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </FormField>
      </div>
    </>
  );

  const pricingFields = (
    <div className="space-y-4">
      <p className="text-sm leading-6 text-[#475569]">
        Choose whether learners can access this course for free or for a
        price. You can change this later from the course editor.
      </p>
      <FormField
        label="Access Type"
        required
        helperText="Free courses have no price. Paid courses require a price greater than 0."
      >
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleAccessTypeChange("free")}
            disabled={loading}
            className={cn(
              "flex flex-col items-center justify-center gap-2 rounded-[12px] border-2 px-4 py-4 transition-all focus:outline-none focus:ring-2 focus:ring-[#FF7A00]/25",
              accessType === "free"
                ? "border-[#FF7A00] bg-[#FFF7ED]"
                : "border-[#E2E8F0] bg-white hover:border-[#CBD5E1] hover:bg-[#F8FAFC]",
              "disabled:cursor-not-allowed disabled:opacity-50",
            )}
            aria-pressed={accessType === "free"}
          >
            <span className="text-sm font-bold text-[#1E293B]">Free</span>
            <span className="text-xs text-[#64748B]">No charge</span>
          </button>

          <button
            type="button"
            onClick={() => handleAccessTypeChange("premium")}
            disabled={loading}
            className={cn(
              "flex flex-col items-center justify-center gap-2 rounded-[12px] border-2 px-4 py-4 transition-all focus:outline-none focus:ring-2 focus:ring-[#FF7A00]/25",
              accessType === "premium"
                ? "border-[#FF7A00] bg-[#FFF7ED]"
                : "border-[#E2E8F0] bg-white hover:border-[#CBD5E1] hover:bg-[#F8FAFC]",
              "disabled:cursor-not-allowed disabled:opacity-50",
            )}
            aria-pressed={accessType === "premium"}
          >
            <span className="text-sm font-bold text-[#1E293B]">Paid</span>
            <span className="text-xs text-[#64748B]">Set a price</span>
          </button>
        </div>
      </FormField>

      {accessType === "premium" && (
        <>
          <FormField
            label="Price (ETB)"
            required
            error={errors.price}
            helperText="Enter the course price in ETB. Minimum 0.01."
          >
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#64748B]">
                ETB
              </span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={data.price ?? ""}
                onChange={(e) =>
                  setField(
                    "price",
                    e.target.value ? Number(e.target.value) : undefined,
                  )
                }
                placeholder="0.00"
                className={cn(inputClass, "pl-12 text-base")}
                disabled={loading}
                autoComplete="off"
              />
            </div>
          </FormField>

          <FormField label="Currency">
            <select
              value={data.currency}
              onChange={(e) => setField("currency", e.target.value)}
              className={inputClass}
              disabled={loading}
            >
              <option value="ETB">ETB</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
            </select>
          </FormField>
        </>
      )}
    </div>
  );

  const reviewFields = (
    <div className="space-y-4">
      <p className="text-sm leading-6 text-[#475569]">
        Check the details below. After creating the course you can add
        modules, lessons, and learning materials from Course Management.
      </p>
      <dl className="divide-y divide-[#E2E8F0] overflow-hidden rounded-[12px] border border-[#E2E8F0]">
        {[
          ["Title", data.title || "—"],
          ["Slug", data.slug || "—"],
          ["Description", data.description || "—"],
          ["Institution", institutionName],
          ["Category", categoryName],
          ["Level", data.level],
          [
            "Access",
            accessType === "premium"
              ? `Paid — ${data.price ?? 0} ${data.currency || "ETB"}`
              : "Free",
          ],
        ].map(([label, value]) => (
          <div
            key={label}
            className="flex items-start justify-between gap-4 bg-white px-4 py-3"
          >
            <dt className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
              {label}
            </dt>
            <dd className="min-w-0 text-right text-sm font-semibold text-[#1E293B]">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );

  return (
    <div
      className={cn(
        "rounded-[12px] border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-8",
        className,
      )}
    >
      <h2 className="text-[22px] leading-[30px] font-bold text-[#1E293B]">
        {mode === "edit" ? "Edit Course" : "Create New Course"}
      </h2>

      {useWizard && (
        <ol className="mt-6 flex items-center gap-2" aria-label="Creation steps">
          {WIZARD_STEPS.map((wizardStep, index) => {
            const isCurrent = step === wizardStep.id;
            const isDone = step > wizardStep.id;
            return (
              <li key={wizardStep.id} className="flex flex-1 items-center gap-2 last:flex-none">
                <button
                  type="button"
                  onClick={() => {
                    if (wizardStep.id < step) setStep(wizardStep.id);
                  }}
                  disabled={wizardStep.id > step}
                  className="flex items-center gap-2 disabled:cursor-default"
                >
                  <span
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                      isDone
                        ? "bg-success-solid text-white"
                        : isCurrent
                          ? "bg-[#FF7A00] text-[#1E293B]"
                          : "bg-[#F8FAFC] text-[#64748B] ring-1 ring-[#E2E8F0]",
                    )}
                  >
                    {isDone ? <Check className="h-4 w-4" /> : wizardStep.id}
                  </span>
                  <span
                    className={cn(
                      "hidden text-left text-xs font-bold leading-tight sm:block",
                      isCurrent ? "text-[#1E293B]" : "text-[#64748B]",
                    )}
                  >
                    Step {wizardStep.id} of 3
                    <span className="block font-semibold">
                      {wizardStep.label}
                    </span>
                  </span>
                </button>
                {index < WIZARD_STEPS.length - 1 && (
                  <span
                    className={cn(
                      "h-0.5 flex-1 rounded-full",
                      isDone ? "bg-[#059669]" : "bg-[#E2E8F0]",
                    )}
                    aria-hidden="true"
                  />
                )}
              </li>
            );
          })}
        </ol>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        {!useWizard && (
          <>
            {basicFields}
            {pricingFields}
          </>
        )}
        {useWizard && step === 1 && basicFields}
        {useWizard && step === 2 && pricingFields}
        {useWizard && step === 3 && reviewFields}

        <div className="flex items-center gap-3 pt-4">
          {useWizard && step > 1 && (
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(s - 1, 1))}
              disabled={loading}
              className={STITCH.secondary}
            >
              <ChevronLeft className="h-4 w-4" />
              Back
            </button>
          )}
          {useWizard && step < 3 && (
            <button
              type="button"
              onClick={goNext}
              disabled={loading}
              className={cn(STITCH.primary, "ml-auto")}
            >
              Continue
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
          {(!useWizard || step === 3) && (
            <button
              type="submit"
              disabled={loading}
              className={cn(STITCH.primary, useWizard && "ml-auto")}
            >
              {loading
                ? "Saving..."
                : mode === "edit"
                  ? "Update Course"
                  : "Create Course"}
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
