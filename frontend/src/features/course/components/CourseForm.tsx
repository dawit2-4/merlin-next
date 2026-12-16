"use client";

import React, { useState, useEffect } from "react";
import { Check, ChevronLeft, ChevronRight, Plus, X, XCircle, ImagePlus, Building2, User, Save, AlertCircle, BookOpen } from "lucide-react";
import { cn } from "@/utils/cn";
import { STITCH } from "./stitch";
import {
  SKILLS_STAGES,
  getSkillsStageLabel,
  validateCoverFile,
  validateLearningObjectives,
  type ProviderType,
  type SkillsStageId,
} from "@/features/course/educatorCourse";
import type {
  CourseLevel,
  CreateCourseRequest,
  UpdateCourseRequest,
  CourseAccessType,
} from "@/types/course";
import { useCourseCover } from "@/features/course/useCourseCover";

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

/**
 * A module (with lesson titles) planned in the create wizard's
 * Curriculum Tree step. Planned modules are created by the create page
 * after the course exists, in plan order; lessons are created with
 * titles only — content, video links and durations are added later on
 * the module page.
 */
export interface PlannedLesson {
  id: string;
  title: string;
}

export interface PlannedModule {
  id: string;
  title: string;
  description: string;
  lessons: PlannedLesson[];
}

export interface CourseFormSubmitOptions {
  /** True when the educator chose "Create & Submit for Review". */
  submitForReview?: boolean;
  /** Modules planned in the wizard's Curriculum Tree step (create only). */
  plannedModules?: PlannedModule[];
  /**
   * Wizard extras captured alongside the form. provider_type,
   * skills_stage and learning_objectives are sent in the create
   * payload; the cover file is uploaded after the course exists.
   */
  extras?: CourseDraftExtras;
}

/**
 * Wizard-only data kept separate from CreateCourseRequest so the
 * cover File (not JSON-serialisable) never enters the create payload.
 */
export interface CourseDraftExtras {
  providerType: ProviderType;
  skillsStageId: SkillsStageId | "";
  learningObjectives: string[];
  coverFileName: string | null;
  /** The picked cover file itself, uploaded after the course is created. */
  coverFile: File | null;
}

interface CourseFormProps {
  initialData?: Partial<CreateCourseRequest & UpdateCourseRequest>;
  institutions: { id: string; name: string }[];
  categories: { id: string; name: string }[];
  onSubmit: (
    data: CreateCourseRequest | UpdateCourseRequest,
    options?: CourseFormSubmitOptions,
  ) => void | Promise<void>;
  loading?: boolean;
  mode?: "create" | "edit";
  /**
   * The course's already-uploaded cover (edit mode), shown in the cover
   * slot until the educator picks a replacement file. There is no
   * cover-delete endpoint, so it can be replaced but not removed.
   */
  existingCover?: {
    thumbnail_url?: string | null;
    status?: string | null;
    title?: string | null;
  } | null;
  className?: string;
  /**
   * Stitch View 2: the create flow is a 3-step wizard — Course Info,
   * Curriculum Tree, Readiness Review. Edit mode always uses the
   * single form. The Curriculum Tree step plans modules and lesson
   * titles locally (no course exists yet to attach them to); the
   * create page creates them after the course is created.
   */
  wizard?: boolean;
}

const WIZARD_STEPS = [
  { id: 1, label: "Course Info" },
  { id: 2, label: "Curriculum Tree" },
  { id: 3, label: "Readiness Review" },
] as const;

/** Human-readable labels for the validation error summary banner. */
const FIELD_LABELS: Record<string, string> = {
  title: "Course title",
  slug: "Slug",
  description: "Description",
  institution_id: "Institution",
  skills_stage: "Age range",
  objectives: "Learning objectives",
  price: "Price",
};

const newLocalId = () =>
  `planned-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const CourseForm: React.FC<CourseFormProps> = ({
  initialData,
  institutions,
  categories,
  onSubmit,
  loading = false,
  mode = "create",
  existingCover,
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

  // Curriculum Tree step (wizard only): modules + lesson titles planned
  // locally, created by the page after the course exists.
  const [plannedModules, setPlannedModules] = useState<PlannedModule[]>([]);
  const [moduleDraftTitle, setModuleDraftTitle] = useState("");
  const [moduleDraftDescription, setModuleDraftDescription] = useState("");
  const [lessonDrafts, setLessonDrafts] = useState<Record<string, string>>({});

  const plannedLessonCount = plannedModules.reduce(
    (total, module) => total + module.lessons.length,
    0,
  );

  // Wizard-only draft extras (create only — no backend fields exist
  // for these yet; see CourseDraftExtras). Provider defaults to the
  // educator's institution when they have one, otherwise independent.
  const [providerType, setProviderType] = useState<ProviderType>(
    (initialData?.provider_type as ProviderType | undefined) ??
      (useWizard && institutions.length === 0 ? "independent" : "institution"),
  );
  const [skillsStageId, setSkillsStageId] = useState<SkillsStageId | "">(
    (initialData?.skills_stage as SkillsStageId | undefined) ?? "",
  );
  const [objectives, setObjectives] = useState<string[]>(
    initialData?.learning_objectives ?? [],
  );
  const [objectiveDraft, setObjectiveDraft] = useState("");
  const [coverFileName, setCoverFileName] = useState<string | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null);
  const [coverError, setCoverError] = useState<string | null>(null);

  // Already-uploaded cover (edit mode): real cover only, no AI art.
  // Unpublished covers are fetched with auth inside the hook.
  const { coverSrc: existingCoverSrc, onCoverError: onExistingCoverError } =
    useCourseCover(
      {
        title: existingCover?.title,
        thumbnail_url: existingCover?.thumbnail_url,
        status: existingCover?.status,
      },
      { fallbackToAiCover: false },
    );

  const addObjective = () => {
    const value = objectiveDraft.trim();
    if (!value) return;
    setObjectives((prev) => [...prev, value]);
    setObjectiveDraft("");
    if (errors.objectives) {
      setErrors((prev) => ({ ...prev, objectives: "" }));
    }
  };

  const handleCoverChange = (file: File | undefined) => {
    setCoverError(null);
    if (!file) return;
    const error = validateCoverFile(file);
    if (error) {
      setCoverError(error);
      return;
    }
    if (coverPreviewUrl) URL.revokeObjectURL(coverPreviewUrl);
    setCoverFileName(file.name);
    setCoverFile(file);
    setCoverPreviewUrl(URL.createObjectURL(file));
  };

  const clearCover = () => {
    if (coverPreviewUrl) URL.revokeObjectURL(coverPreviewUrl);
    setCoverFileName(null);
    setCoverFile(null);
    setCoverPreviewUrl(null);
    setCoverError(null);
  };

  const draftExtras: CourseDraftExtras = {
    providerType,
    skillsStageId,
    learningObjectives: objectives.map((o) => o.trim()).filter(Boolean),
    coverFileName,
    coverFile,
  };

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

  const addPlannedModule = () => {
    const title = moduleDraftTitle.trim();
    if (!title) return;
    setPlannedModules((prev) => [
      ...prev,
      {
        id: newLocalId(),
        title,
        description: moduleDraftDescription.trim(),
        lessons: [],
      },
    ]);
    setModuleDraftTitle("");
    setModuleDraftDescription("");
  };

  const removePlannedModule = (moduleId: string) => {
    setPlannedModules((prev) => prev.filter((m) => m.id !== moduleId));
  };

  const addPlannedLesson = (moduleId: string) => {
    const title = (lessonDrafts[moduleId] || "").trim();
    if (!title) return;
    setPlannedModules((prev) =>
      prev.map((m) =>
        m.id === moduleId
          ? { ...m, lessons: [...m.lessons, { id: newLocalId(), title }] }
          : m,
      ),
    );
    setLessonDrafts((prev) => ({ ...prev, [moduleId]: "" }));
  };

  const removePlannedLesson = (moduleId: string, lessonId: string) => {
    setPlannedModules((prev) =>
      prev.map((m) =>
        m.id === moduleId
          ? { ...m, lessons: m.lessons.filter((l) => l.id !== lessonId) }
          : m,
      ),
    );
  };

  const validateStep = (stepNumber: number): boolean => {
    const newErrors: Record<string, string> = {};
    if (stepNumber === 1) {
      if (!data.title.trim()) newErrors.title = "Title is required";
      if (!data.slug.trim()) newErrors.slug = "Slug is required";
      if (!data.description.trim())
        newErrors.description = "Description is required";
      // Provider: an institution course needs an institution.
      // Independent courses are supported by the backend (migration
      // 000023) and skip institution review.
      if (providerType === "institution" && !data.institution_id) {
        newErrors.institution_id = "Institution is required";
      }
      // An age range (Skills stage) is required when creating a course:
      // the backend rejects an empty stage at the database check
      // constraint, and without this check the wizard submitted it and
      // the API answered with a 500. Edit mode is exempt — older courses
      // may legitimately have no stage stored yet.
      if (useWizard && !skillsStageId) {
        newErrors.skills_stage = "Please choose an age range for this course";
      }
      const objectivesError = validateLearningObjectives(objectives);
      if (objectivesError) newErrors.objectives = objectivesError;
      if (accessType === "premium" && (!data.price || data.price <= 0)) {
        newErrors.price = "Price must be greater than 0 for paid courses";
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (useWizard) {
      // Enter key: advance through the wizard, or create as a draft on
      // the final step. The two explicit final-step buttons choose the
      // intent; Enter defaults to the draft.
      if (step < 3) {
        goNext();
      } else if (validateStep(1)) {
        submitPayload(false);
      }
      return;
    }
    if (!validateStep(1)) return;
    submitPayload(false);
  };

  const submitPayload = (submitForReview: boolean) => {
    const payload: CreateCourseRequest & UpdateCourseRequest = {
      title: data.title.trim(),
      slug: data.slug.trim(),
      description: data.description.trim(),
      short_description: data.short_description?.trim() || undefined,
      category_id: data.category_id || undefined,
      institution_id:
        providerType === "institution" ? data.institution_id : undefined,
      provider_type: providerType,
      skills_stage: skillsStageId || undefined,
      learning_objectives:
        draftExtras.learningObjectives.length > 0
          ? draftExtras.learningObjectives
          : undefined,
      ...(accessType === "premium" && data.price !== undefined && data.price !== null
        ? { price: data.price }
        : { price: 0 }),
      currency: data.currency || "ETB",
      level: data.level || "beginner",
    };

    if (useWizard) {
      void onSubmit(payload, { submitForReview, plannedModules, extras: draftExtras });
    } else {
      void onSubmit(payload);
    }
  };

  const goNext = () => {
    if (validateStep(step)) setStep((s) => Math.min(s + 1, 3));
  };

  const institutionName =
    institutions.find((i) => i.id === data.institution_id)?.name || "—";
  const categoryName =
    categories.find((c) => c.id === data.category_id)?.name || "No category";

  // Same five readiness checks the manage page gates submission on,
  // computed from the wizard state. A course can be created as a draft
  // with checks unmet, but "Create & Submit for Review" stays disabled
  // until all five pass.
  const readinessChecks = [
    {
      label: "Course title",
      met: data.title.trim().length > 0,
      detail: data.title.trim() ? "Title is set" : "Title is required",
    },
    {
      label: "Course description",
      met: data.description.trim().length > 0,
      detail: data.description.trim()
        ? "Description is set"
        : "Description is required",
    },
    {
      label: "Course category",
      met: Boolean(data.category_id),
      detail: data.category_id
        ? "Category is selected"
        : "A category must be selected",
    },
    {
      label: "At least one module",
      met: plannedModules.length > 0,
      detail:
        plannedModules.length === 0
          ? "Plan at least one module in the Curriculum step"
          : `${plannedModules.length} module${plannedModules.length !== 1 ? "s" : ""} planned`,
    },
    {
      label: "At least one lesson in a module",
      met: plannedLessonCount > 0,
      detail:
        plannedLessonCount === 0
          ? "Add lessons to a planned module in the Curriculum step"
          : `${plannedLessonCount} lesson${plannedLessonCount !== 1 ? "s" : ""} planned`,
    },
  ];
  const readinessMet = readinessChecks.every((check) => check.met);

  const basicFields = (
    <>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <FormField
          label="Course Title"
          required
          error={errors.title}
          helperText="Learners see this first — keep it clear and specific."
        >
          <input
            type="text"
            value={data.title}
            onChange={(e) => setField("title", e.target.value)}
            placeholder="e.g. Introduction to Web Development"
            className={cn(inputClass, "py-3 text-base font-semibold")}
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

      <FormField
        label="Description"
        required
        error={errors.description}
        helperText="What will learners be able to do after this course? One or two sentences is enough."
      >
        <textarea
          value={data.description}
          onChange={(e) => setField("description", e.target.value)}
          rows={4}
          placeholder="Describe what learners will learn in this course..."
          className={inputClass}
          disabled={loading}
        />
      </FormField>

      <FormField
        label="Short Description"
        helperText="One line shown on course cards. Leave empty to use the first line of the description."
      >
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
        {providerType === "institution" && (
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
        )}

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

  const providerFields = (
    <div className="space-y-5">
      {/* Provider type — institutions and independent educators are
          separate provider types (handoff §5.2). */}
      <div>
        <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1E293B]">
          Who provides this course <span className="ml-1 text-[#DC2626]">*</span>
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Course provider">
          <button
            type="button"
            onClick={() => setProviderType("institution")}
            disabled={loading}
            className={cn(
              "flex items-start gap-3 rounded-[12px] border-2 p-4 text-left transition-all focus:outline-none focus:ring-2 focus:ring-[#FF7A00]/25",
              providerType === "institution"
                ? "border-[#FF7A00] bg-[#FFF7ED]"
                : "border-[#E2E8F0] bg-white hover:border-[#CBD5E1]",
              "disabled:cursor-not-allowed disabled:opacity-50",
            )}
            aria-pressed={providerType === "institution"}
          >
            <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-[#C2410C]" />
            <span>
              <span className="block text-sm font-bold text-[#1E293B]">Institution</span>
              <span className="mt-0.5 block text-xs leading-5 text-[#64748B]">
                Provided by one of your institutions, through its review workflow.
              </span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => setProviderType("independent")}
            disabled={loading}
            className={cn(
              "flex items-start gap-3 rounded-[12px] border-2 p-4 text-left transition-all focus:outline-none focus:ring-2 focus:ring-[#FF7A00]/25",
              providerType === "independent"
                ? "border-[#FF7A00] bg-[#FFF7ED]"
                : "border-[#E2E8F0] bg-white hover:border-[#CBD5E1]",
              "disabled:cursor-not-allowed disabled:opacity-50",
            )}
            aria-pressed={providerType === "independent"}
          >
            <User className="mt-0.5 h-5 w-5 shrink-0 text-[#C2410C]" />
            <span>
              <span className="block text-sm font-bold text-[#1E293B]">Independent educator</span>
              <span className="mt-0.5 block text-xs leading-5 text-[#64748B]">
                You own and provide this course yourself, without an institution.
              </span>
            </span>
          </button>
        </div>
        {providerType === "independent" && (
          <div className="mt-3 flex items-start gap-3 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <span className="mt-0.5 text-sm font-bold text-[#1E293B]">i</span>
            <p className="text-sm leading-6 text-[#475569]">
              Independent courses skip institution review — they go
              straight to AdadiNext platform review before publishing.
            </p>
          </div>
        )}
        {errors.provider && (
          <p className="mt-2 text-xs text-[#DC2626]">{errors.provider}</p>
        )}
      </div>

      {/* Age range — the Skills stage (age-based, handoff §4.2). */}
      <FormField
        label="Age range (Skills stage)"
        required={useWizard}
        error={errors.skills_stage}
        helperText="Skills & Interests placement is by age, not grade. Choose the age range this course is for."
      >
        <select
          value={skillsStageId}
          onChange={(e) => setSkillsStageId(e.target.value as SkillsStageId | "")}
          className={inputClass}
          disabled={loading}
        >
          <option value="">No age range selected</option>
          {SKILLS_STAGES.map((stage) => (
            <option key={stage.id} value={stage.id}>
              {stage.ageRange} — {stage.label}
            </option>
          ))}
        </select>
      </FormField>

      {/* Learning objectives — shown to learners in the preview; no
          backend field exists yet, so they are kept as draft extras
          and listed honestly in the review step. */}
      <div>
        <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1E293B]">
          Learning objectives
        </p>
        <p className="mb-3 text-xs leading-5 text-[#64748B]">
          What will learners be able to do after this course? Up to 8
          objectives, shown in the course preview.
        </p>
        {objectives.length > 0 && (
          <ul className="mb-3 space-y-2">
            {objectives.map((objective, index) => (
              <li
                key={`${objective}-${index}`}
                className="flex items-center justify-between gap-3 rounded-[8px] bg-[#F8FAFC] px-3 py-2 text-sm text-[#1E293B] ring-1 ring-[#E2E8F0]"
              >
                <span className="min-w-0">
                  <span className="mr-2 font-bold text-[#64748B]">{index + 1}.</span>
                  {objective}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setObjectives((prev) => prev.filter((_, i) => i !== index))
                  }
                  disabled={loading}
                  className="shrink-0 rounded-[8px] p-1 text-[#64748B] transition hover:text-[#DC2626] disabled:opacity-50"
                  aria-label={`Remove objective ${objective}`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex gap-2">
          <input
            type="text"
            value={objectiveDraft}
            onChange={(e) => setObjectiveDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addObjective();
              }
            }}
            placeholder="e.g. Build a REST API with Go"
            className={inputClass}
            disabled={loading || objectives.length >= 8}
            aria-label="New learning objective"
            maxLength={200}
          />
          <button
            type="button"
            onClick={addObjective}
            disabled={loading || !objectiveDraft.trim() || objectives.length >= 8}
            className={cn(STITCH.secondary, "shrink-0")}
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
        </div>
        {errors.objectives && (
          <p className="mt-1 text-xs text-[#DC2626]">{errors.objectives}</p>
        )}
      </div>

      {/* Cover image — validated and previewed here, uploaded to the
          object store (POST /courses/:id/cover) after the course is
          created. JPEG/PNG/WebP, up to 5 MB. */}
      <div>
        <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1E293B]">
          Cover image
        </p>
        {coverPreviewUrl ? (
          <div className="overflow-hidden rounded-[12px] border border-[#E2E8F0]">
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={coverPreviewUrl}
                alt="Course cover preview"
                className="h-48 w-full object-cover"
              />
              <span className="absolute left-3 top-3 rounded-full bg-[#1E293B]/80 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                Cover preview
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 bg-white px-4 py-2.5">
              <p className="min-w-0 truncate text-sm text-[#475569]">{coverFileName}</p>
              <div className="flex shrink-0 items-center gap-3">
                <label className="cursor-pointer text-sm font-bold text-[#C2410C] hover:underline">
                  Replace
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    disabled={loading}
                    onChange={(e) => handleCoverChange(e.target.files?.[0])}
                  />
                </label>
                <button
                  type="button"
                  onClick={clearCover}
                  disabled={loading}
                  className="shrink-0 text-sm font-bold text-[#DC2626] hover:underline disabled:opacity-50"
                >
                  Remove
                </button>
              </div>
            </div>
          </div>
        ) : existingCoverSrc ? (
          <div className="overflow-hidden rounded-[12px] border border-[#E2E8F0]">
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={existingCoverSrc}
                alt="Current course cover"
                onError={onExistingCoverError}
                className="h-48 w-full object-cover"
              />
              <span className="absolute left-3 top-3 rounded-full bg-[#1E293B]/80 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                Current cover
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 bg-white px-4 py-2.5">
              <p className="min-w-0 truncate text-sm text-[#475569]">
                This cover is shown on the course card and detail page.
              </p>
              <label className="shrink-0 cursor-pointer text-sm font-bold text-[#C2410C] hover:underline">
                Replace
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  disabled={loading}
                  onChange={(e) => handleCoverChange(e.target.files?.[0])}
                />
              </label>
            </div>
          </div>
        ) : (
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[12px] border-2 border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 py-8 text-center transition hover:border-[#FF7A00]/50 hover:bg-[#FFF7ED]/50">
            <ImagePlus className="h-6 w-6 text-[#C2410C]" />
            <span className="text-sm font-semibold text-[#1E293B]">
              Choose a cover image
            </span>
            <span className="text-xs text-[#64748B]">
              JPEG, PNG or WebP, up to 5 MB
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              disabled={loading}
              onChange={(e) => handleCoverChange(e.target.files?.[0])}
            />
          </label>
        )}
        {coverError && (
          <p className="mt-1 text-xs text-[#DC2626]">{coverError}</p>
        )}
        <p className="mt-2 text-xs leading-5 text-[#64748B]">
          The cover is uploaded after the course is created and replaces
          any previous cover image.
        </p>
      </div>
    </div>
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
          {/* Price label and prefix follow the selected currency
              (Issue 1): they were hardcoded to "ETB" even when USD or
              EUR was selected, so the chosen currency never showed. */}
          <FormField
            label={`Price (${data.currency || "ETB"})`}
            required
            error={errors.price}
            helperText="A price above 0 makes the course premium. Payment is not available yet, so premium courses cannot be enrolled in."
          >
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#64748B]">
                {data.currency || "ETB"}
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

  const curriculumFields = (
    <div className="space-y-5">
      <p className="text-sm leading-6 text-[#475569]">
        Plan the structure of your course. Modules and their lessons are
        created together with the course — you can add lesson content,
        video links and learning materials afterwards from the course
        management page.
      </p>

      {plannedModules.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm">
          <BookOpen className="h-4 w-4 text-[#C2410C]" />
          <span className="font-bold text-[#1E293B]">
            {plannedModules.length} module{plannedModules.length !== 1 ? "s" : ""} · {plannedLessonCount} lesson{plannedLessonCount !== 1 ? "s" : ""} planned
          </span>
          <span className="text-[#64748B]">
            Lesson content is added on the module page after the course is created.
          </span>
        </div>
      )}

      {plannedModules.length === 0 ? (
        <div className="rounded-[12px] border-2 border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 py-8 text-center">
          <p className="text-sm font-semibold text-[#1E293B]">
            No modules planned yet
          </p>
          <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-[#475569]">
            Modules are the top-level sections of your course. Add your
            first module below — you can still create the course as a draft
            without one.
          </p>
        </div>
      ) : (
        <ol className="space-y-4">
          {plannedModules.map((module, moduleIndex) => (
            <li
              key={module.id}
              className="overflow-hidden rounded-[12px] border border-[#E2E8F0] border-l-4 border-l-[#FF7A00]/70 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] bg-[#F8FAFC]/70 p-4">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#FFF7ED] text-xs font-bold text-[#C2410C] ring-1 ring-[#FF7A00]/20">
                    {String(moduleIndex + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <p className="font-bold text-[#1E293B]">{module.title}</p>
                    {module.description && (
                      <p className="mt-0.5 text-sm text-[#475569]">
                        {module.description}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-[#64748B]">
                      {module.lessons.length}{" "}
                      {module.lessons.length === 1 ? "lesson" : "lessons"}{" "}
                      planned
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removePlannedModule(module.id)}
                  disabled={loading}
                  className="rounded-[8px] p-2 text-[#64748B] transition hover:bg-white hover:text-[#DC2626] disabled:opacity-50"
                  aria-label={`Remove module ${module.title}`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-2 p-4">
                {module.lessons.map((lesson, lessonIndex) => (
                  <div
                    key={lesson.id}
                    className="flex items-center justify-between gap-3 rounded-[8px] bg-[#F8FAFC] px-3 py-2 ring-1 ring-[#E2E8F0]"
                  >
                    <p className="min-w-0 truncate text-sm text-[#1E293B]">
                      <span className="mr-2 font-bold text-[#64748B]">
                        {lessonIndex + 1}.
                      </span>
                      {lesson.title}
                    </p>
                    <button
                      type="button"
                      onClick={() => removePlannedLesson(module.id, lesson.id)}
                      disabled={loading}
                      className="shrink-0 rounded-[8px] p-1 text-[#64748B] transition hover:text-[#DC2626] disabled:opacity-50"
                      aria-label={`Remove lesson ${lesson.title}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}

                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={lessonDrafts[module.id] || ""}
                    onChange={(e) =>
                      setLessonDrafts((prev) => ({
                        ...prev,
                        [module.id]: e.target.value,
                      }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addPlannedLesson(module.id);
                      }
                    }}
                    placeholder="Lesson title, e.g. Introduction to Variables"
                    className={inputClass}
                    disabled={loading}
                    aria-label={`Add a lesson to ${module.title}`}
                  />
                  <button
                    type="button"
                    onClick={() => addPlannedLesson(module.id)}
                    disabled={loading || !(lessonDrafts[module.id] || "").trim()}
                    className={cn(STITCH.secondary, "shrink-0")}
                  >
                    <Plus className="h-4 w-4" />
                    Add lesson
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}

      <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4">
        <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-[#1E293B]">
          Add a module
        </p>
        <div className="space-y-3">
          <input
            type="text"
            value={moduleDraftTitle}
            onChange={(e) => setModuleDraftTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addPlannedModule();
              }
            }}
            placeholder="Module title, e.g. Getting Started"
            className={inputClass}
            disabled={loading}
            aria-label="New module title"
          />
          <input
            type="text"
            value={moduleDraftDescription}
            onChange={(e) => setModuleDraftDescription(e.target.value)}
            placeholder="Module description (optional)"
            className={inputClass}
            disabled={loading}
            aria-label="New module description"
          />
          <div>
            <button
              type="button"
              onClick={addPlannedModule}
              disabled={loading || !moduleDraftTitle.trim()}
              className={cn(STITCH.secondary, "w-full sm:w-auto")}
            >
              <Plus className="h-4 w-4" />
              Add module
            </button>
          </div>
        </div>
        <p className="mt-3 text-xs leading-5 text-[#64748B]">
          {plannedModules.length} module
          {plannedModules.length !== 1 ? "s" : ""} · {plannedLessonCount}{" "}
          lesson{plannedLessonCount !== 1 ? "s" : ""} planned. Lesson
          content, video links and durations are added on the module page
          after the course is created.
        </p>
      </div>
    </div>
  );

  const reviewFields = (
    <div className="space-y-5">
      <p className="text-sm leading-6 text-[#475569]">
        Check the details below. After creating the course you can add
        modules, lessons, and learning materials from Course Management.
        Educators cannot self-publish — submitting sends the course to
        {providerType === "independent"
          ? " AdadiNext platform review."
          : " your institution for review."}{" "}
        <button
          type="button"
          onClick={() => setStep(1)}
          className="font-bold text-[#C2410C] hover:underline"
        >
          Edit course details
        </button>
      </p>
      <dl className="divide-y divide-[#E2E8F0] overflow-hidden rounded-[12px] border border-[#E2E8F0]">
        {[
          ["Title", data.title || "—"],
          ["Slug", data.slug || "—"],
          ["Description", data.description || "—"],
          ["Provider", providerType === "independent" ? "Independent educator" : `Institution — ${institutionName}`],
          ["Institution", providerType === "institution" ? institutionName : "—"],
          ["Category", categoryName],
          ["Age range", getSkillsStageLabel(skillsStageId || null)],
          [
            "Learning objectives",
            draftExtras.learningObjectives.length === 0
              ? "None added"
              : `${draftExtras.learningObjectives.length} objective${draftExtras.learningObjectives.length !== 1 ? "s" : ""}`,
          ],
          ["Cover image", coverFileName ?? "None"],
          ["Level", data.level],
          [
            "Access",
            accessType === "premium"
              ? `Paid — ${data.price ?? 0} ${data.currency || "ETB"}`
              : "Free",
          ],
          [
            "Curriculum",
            plannedModules.length === 0
              ? "No modules planned yet"
              : `${plannedModules.length} module${plannedModules.length !== 1 ? "s" : ""} · ${plannedLessonCount} lesson${plannedLessonCount !== 1 ? "s" : ""} planned`,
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

      {draftExtras.learningObjectives.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-bold text-[#1E293B]">
            What learners will learn
          </h3>
          <ul className="space-y-1.5">
            {draftExtras.learningObjectives.map((objective, index) => (
              <li key={`${objective}-${index}`} className="flex items-start gap-2 text-sm text-[#475569]">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
                {objective}
              </li>
            ))}
          </ul>
        </div>
      )}

      {(draftExtras.learningObjectives.length > 0 ||
        skillsStageId ||
        coverFileName) && (
        <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-4">
          <p className="text-sm font-bold text-[#1E293B]">
            Saved with the course
          </p>
          <p className="mt-1 text-sm leading-6 text-[#475569]">
            Age range, learning objectives and the cover image are
            saved with the course — the cover uploads right after the
            course is created.
          </p>
        </div>
      )}

      <div>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <h3 className="text-[18px] leading-[26px] font-bold text-[#1E293B]">
            Publishing Readiness
          </h3>
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-[#FFF7ED] px-2.5 py-1 text-xs font-bold text-[#C2410C] ring-1 ring-[#FF7A00]/30">
            {readinessChecks.filter((c) => c.met).length} /{" "}
            {readinessChecks.length} ready
          </span>
        </div>
        <ul className="space-y-3" aria-label="Publishing requirements">
          {readinessChecks.map((check) => (
            <li
              key={check.label}
              className={cn(
                "flex items-start gap-3 rounded-[12px] border p-3",
                check.met
                  ? "border-[#059669]/30 bg-[#059669]/[0.04]"
                  : "border-[#DC2626]/25 bg-[#DC2626]/[0.03]",
              )}
            >
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full",
                  check.met
                    ? "bg-[#059669] text-white"
                    : "bg-white text-[#DC2626] ring-2 ring-[#DC2626]/40",
                )}
              >
                {check.met ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <XCircle className="h-3.5 w-3.5" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#1E293B]">
                  {check.label}
                </p>
                <p className="mt-0.5 text-sm text-[#475569]">{check.detail}</p>
              </div>
            </li>
          ))}
        </ul>
        {!readinessMet && (
          <p className="mt-3 text-sm leading-6 text-[#DC2626]">
            “Create &amp; Submit for Review” stays disabled until all five
            checks pass. You can still create the course as a draft and
            finish it from the course management page.
          </p>
        )}
      </div>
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
        <>
        <p className="mt-6 text-sm font-bold text-[#1E293B] sm:hidden" aria-live="polite">
          Step {step} of 3 — {WIZARD_STEPS[step - 1].label}
        </p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#F1F5F9] sm:mt-6" aria-hidden="true">
          <div
            className="h-full rounded-full bg-[#FF7A00] transition-all duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>
        <ol className="mt-4 flex items-center gap-2" aria-label="Creation steps">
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
                  aria-current={isCurrent ? "step" : undefined}
                  title={
                    isDone
                      ? `Go back to ${wizardStep.label}`
                      : isCurrent
                        ? `Current step: ${wizardStep.label}`
                        : `${wizardStep.label} (complete the current step first)`
                  }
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
        </>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        {Object.values(errors).some(Boolean) && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-[12px] border border-[#DC2626]/25 bg-[#DC2626]/[0.03] p-4"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626]" />
            <div>
              <p className="text-sm font-bold text-[#1E293B]">
                Please fix {Object.values(errors).filter(Boolean).length} field
                {Object.values(errors).filter(Boolean).length !== 1 ? "s" : ""} below
              </p>
              <p className="mt-1 text-sm leading-6 text-[#475569]">
                {Object.entries(errors)
                  .filter(([, value]) => value)
                  .map(([key]) => FIELD_LABELS[key] ?? key)
                  .join(" · ")}
              </p>
            </div>
          </div>
        )}
        {!useWizard && (
          <>
            <div>
              <h3 className="mb-4 text-[18px] leading-[26px] font-bold text-[#1E293B]">
                Course details
              </h3>
              {basicFields}
            </div>
            <div className="border-t border-[#E2E8F0] pt-5">
              <h3 className="mb-4 text-[18px] leading-[26px] font-bold text-[#1E293B]">
                Access &amp; Pricing
              </h3>
              {pricingFields}
            </div>
          </>
        )}
        {useWizard && step === 1 && (
          <>
            {basicFields}
            <div className="border-t border-[#E2E8F0] pt-5">
              <h3 className="mb-4 text-[18px] leading-[26px] font-bold text-[#1E293B]">
                Provider &amp; Audience
              </h3>
              {providerFields}
            </div>
            <div className="border-t border-[#E2E8F0] pt-5">
              <h3 className="mb-4 text-[18px] leading-[26px] font-bold text-[#1E293B]">
                Access &amp; Pricing
              </h3>
              {pricingFields}
            </div>
          </>
        )}
        {useWizard && step === 2 && curriculumFields}
        {useWizard && step === 3 && reviewFields}

        {/* Persistent navigation — sticky to the bottom of the card so
            Back / Continue / Save stay reachable on long steps instead
            of only existing at the very end of the form. */}
        <div className="sticky bottom-0 -mx-6 -mb-6 rounded-b-[12px] border-t border-[#E2E8F0] bg-white/95 px-6 py-4 backdrop-blur sm:-mx-8 sm:-mb-8 sm:px-8">
          <div className="flex flex-wrap items-center gap-3">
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
              onClick={() => {
                if (validateStep(1)) submitPayload(false);
              }}
              disabled={loading}
              title="Save what you have entered so far as a draft — you can finish it from My Courses"
              className={STITCH.secondary}
            >
              <Save className="h-4 w-4" />
              Save draft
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
          {useWizard && step === 3 && (
            <>
              <button
                type="button"
                onClick={() => {
                  if (validateStep(1)) submitPayload(false);
                }}
                disabled={loading}
                className={cn(STITCH.secondary, "ml-auto")}
              >
                {loading ? "Saving..." : "Create as Draft"}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (validateStep(1)) submitPayload(true);
                }}
                disabled={loading || !readinessMet}
                title={
                  !readinessMet
                    ? "Complete all five readiness checks before submitting for review"
                    : undefined
                }
                className={STITCH.primary}
              >
                {loading ? "Saving..." : "Create & Submit for Review"}
              </button>
            </>
          )}
          {!useWizard && (
            <button
              type="submit"
              disabled={loading}
              className={cn(STITCH.primary, "ml-auto")}
            >
              {loading
                ? "Saving..."
                : mode === "edit"
                  ? "Update Course"
                  : "Create Course"}
            </button>
          )}
          </div>
        </div>
      </form>
    </div>
  );
};
