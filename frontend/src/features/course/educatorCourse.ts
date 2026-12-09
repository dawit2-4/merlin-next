/**
 * Pure helpers for the individual-educator course creation flow.
 * Kept free of React so they can be unit-tested with `node --test`.
 *
 * Backend facts these helpers encode (verified against
 * backend/internal/modules/course/service/service.go and
 * domain/model.go — do not change them here; change the backend):
 *
 * - `courses.institution_id` is NULLABLE (migration 000023):
 *   independent educators create courses with provider_type
 *   "independent" and no institution; institution courses still
 *   require an active membership (ErrEducatorNotInInstitution).
 *   Independent courses skip institution review (draft ->
 *   pending_review -> published, platform review only).
 * - Course materials accept only the MIME types in
 *   AllowedMaterialFileTypes, max 50 MB (MaxMaterialFileSize), and are
 *   uploaded to the object store (POST /courses/:id/materials/upload).
 * - Cover images: JPEG/PNG/WebP only, max 5 MB (POST /courses/:id/cover).
 * - Course versioning exists (migration 000025): a published or
 *   rejected course gets a new draft version cloned from it; published
 *   versions are immutable. Only draft / revision_required courses
 *   (and their current draft version) are editable.
 * - Enrollments: at most one ACTIVE enrollment per (course, learner);
 *   completed and withdrawn enrollments free the slot.
 */

export type ProviderType = "independent" | "institution";

/**
 * Currencies a course price can be stored in. The backend stores the
 * currency code verbatim (courses.currency) and never converts amounts,
 * so the form must always show the code the educator actually picked —
 * and an existing course keeps displaying its stored currency.
 */
export const SUPPORTED_CURRENCIES = [
  { code: "ETB", label: "ETB — Ethiopian Birr", symbol: "Br" },
  { code: "USD", label: "USD — US Dollar", symbol: "$" },
  { code: "EUR", label: "EUR — Euro", symbol: "€" },
] as const;

export type SupportedCurrencyCode =
  (typeof SUPPORTED_CURRENCIES)[number]["code"];

export function getCurrencySymbol(code?: string | null): string {
  const match = SUPPORTED_CURRENCIES.find((c) => c.code === code);
  return match?.symbol ?? code ?? "";
}

/** Skills & Interests age stages (handoff document §4.2). */
export const SKILLS_STAGES = [
  { id: "stage-1", label: "Stage I", ageRange: "Ages 0–8" },
  { id: "stage-2", label: "Stage II", ageRange: "Ages 9–16" },
  { id: "stage-3", label: "Stage III", ageRange: "Ages 17–24" },
  { id: "stage-4", label: "Stage IV", ageRange: "Ages 25+" },
] as const;

export type SkillsStageId = (typeof SKILLS_STAGES)[number]["id"];

export function getSkillsStageLabel(id: string | null | undefined): string {
  const stage = SKILLS_STAGES.find((s) => s.id === id);
  return stage ? `${stage.label} (${stage.ageRange})` : "Not set";
}

/**
 * Why an independent educator cannot submit yet. Since migration
 * 000023 the backend supports independent courses, so there is no
 * blocker for either provider type. Kept (returning null) so existing
 * callers keep compiling; the wizard no longer shows a blocker.
 */
export function getIndependentCreationBlocker(
  providerType: ProviderType,
): string | null {
  void providerType; // both provider types are supported since 000023
  return null;
}

/** Learning objectives: 1–8 items, each 3–200 characters. */
export function validateLearningObjectives(
  objectives: string[],
): string | null {
  const items = objectives.map((o) => o.trim()).filter(Boolean);
  if (items.length === 0) return null; // optional at draft time
  if (items.length > 8) return "Add at most 8 learning objectives.";
  const tooLong = items.find((o) => o.length > 200);
  if (tooLong) return "Each learning objective must be 200 characters or fewer.";
  const tooShort = items.find((o) => o.length < 3);
  if (tooShort) return "Each learning objective must be at least 3 characters.";
  if (new Set(items.map((o) => o.toLowerCase())).size !== items.length) {
    return "Learning objectives must not repeat.";
  }
  return null;
}

/** MIME types the backend accepts for course/lesson materials. */
export const ALLOWED_MATERIAL_MIME_TYPES: readonly string[] = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/gif",
  "video/mp4",
  "video/quicktime",
  "audio/mpeg",
  "audio/wav",
  "application/zip",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

/** 50 MB — mirrors backend MaxMaterialFileSize. */
export const MAX_MATERIAL_FILE_SIZE = 50 * 1024 * 1024;

/** Cover images: stored via POST /courses/:id/cover (JPEG/PNG/WebP, 5 MB). */
export const MAX_COVER_FILE_SIZE = 5 * 1024 * 1024;
export const ALLOWED_COVER_MIME_TYPES: readonly string[] = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

export interface UploadCandidate {
  type: string;
  size: number;
  name?: string;
}

/**
 * Client-side validation for a file a user picked for upload.
 * Mirrors the backend's material rules so a bad file is rejected
 * before any (future) upload attempt. Returns an error message or
 * null when the file is acceptable.
 */
export function validateMaterialFile(file: UploadCandidate): string | null {
  if (!ALLOWED_MATERIAL_MIME_TYPES.includes(file.type)) {
    return `“${file.name ?? "This file"}” is not an accepted type. Accepted: PDF, images (JPEG/PNG/GIF), video (MP4/MOV), audio (MP3/WAV), Word documents, ZIP.`;
  }
  if (file.size > MAX_MATERIAL_FILE_SIZE) {
    return `“${file.name ?? "This file"}” is larger than 50 MB.`;
  }
  if (file.size === 0) {
    return `“${file.name ?? "This file"}” is empty.`;
  }
  return null;
}

export function validateCoverFile(file: UploadCandidate): string | null {
  if (!ALLOWED_COVER_MIME_TYPES.includes(file.type)) {
    return "Cover images must be JPEG, PNG or WebP.";
  }
  if (file.size > MAX_COVER_FILE_SIZE) {
    return "Cover images must be 5 MB or smaller.";
  }
  if (file.size === 0) return "That file is empty.";
  return null;
}

/** A valid video URL for a lesson: http(s), or a YouTube/Vimeo link. */
export function validateVideoUrl(url: string): string | null {
  const value = url.trim();
  if (!value) return null; // optional
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return "Video links must start with http:// or https://.";
    }
    return null;
  } catch {
    return "Enter a valid video URL, e.g. https://example.com/video.mp4.";
  }
}
