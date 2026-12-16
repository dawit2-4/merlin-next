/**
 * Course Management types
 * Mirrors the backend domain models in backend/internal/modules/course/domain/model.go
 * and the handler request/response shapes in backend/internal/modules/course/handler.go.
 */

/** ---------- Status / level constants ---------- */

export const COURSE_STATUS = {
  DRAFT: "draft",
  PUBLISHED: "published",
  ARCHIVED: "archived",
  PENDING_REVIEW: "pending_review",
  INSTITUTION_PENDING_REVIEW: "inst_pending_review",
  REVISION_REQUIRED: "revision_required",
  REJECTED: "rejected",
} as const;

export type CourseStatus = (typeof COURSE_STATUS)[keyof typeof COURSE_STATUS];

/**
 * The single source of truth for how a course status is displayed to the
 * user. Every status-dependent component (StatusBadge, dashboard stats,
 * My Courses tabs/filters, CourseStatsBar, CourseFilters, manage page,
 * review pipeline) must use these labels instead of its own copy, so the
 * two review stages can never collapse into one generic "Under Review" /
 * "Pending Review" bucket again: institution approval moves a course
 * from inst_pending_review to pending_review, and the label must change
 * with it — "Awaiting Institution Review" -> "Awaiting Platform Approval".
 */
export const COURSE_STATUS_LABELS: Record<CourseStatus, string> = {
  [COURSE_STATUS.DRAFT]: "Draft",
  [COURSE_STATUS.PUBLISHED]: "Published",
  [COURSE_STATUS.ARCHIVED]: "Archived",
  [COURSE_STATUS.PENDING_REVIEW]: "Awaiting Platform Approval",
  [COURSE_STATUS.INSTITUTION_PENDING_REVIEW]: "Awaiting Institution Review",
  [COURSE_STATUS.REVISION_REQUIRED]: "Revision Requested",
  [COURSE_STATUS.REJECTED]: "Rejected",
} as const;

export function getCourseStatusLabel(status?: string | null): string {
  if (!status) return COURSE_STATUS_LABELS[COURSE_STATUS.DRAFT];
  return (
    (COURSE_STATUS_LABELS as Record<string, string>)[status] ??
    COURSE_STATUS_LABELS[COURSE_STATUS.DRAFT]
  );
}

export const COURSE_LEVEL = {
  BEGINNER: "beginner",
  INTERMEDIATE: "intermediate",
  ADVANCED: "advanced",
} as const;

export type CourseLevel = (typeof COURSE_LEVEL)[keyof typeof COURSE_LEVEL];

export const ENROLLMENT_STATUS = {
  ACTIVE: "active",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
  REFUNDED: "refunded",
  WITHDRAWN: "withdrawn",
} as const;

export type EnrollmentStatus = (typeof ENROLLMENT_STATUS)[keyof typeof ENROLLMENT_STATUS];

/** ---------- Access type constants ---------- */

export const COURSE_ACCESS_TYPE = {
  FREE: "free",
  PREMIUM: "premium",
} as const;

export type CourseAccessType = (typeof COURSE_ACCESS_TYPE)[keyof typeof COURSE_ACCESS_TYPE];

/** ---------- Domain models ---------- */

export interface CourseCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  color?: string;
  created_at: string;
  updated_at: string;
}

export interface Course {
  id: string;
  title: string;
  slug: string;
  description: string;
  short_description?: string;
  category_id?: string;
  // Nullable since migration 000023: independent courses have no institution.
  institution_id?: string;
  educator_id: string;
  // P1: provider type, Skills stage, learning objectives, cover image.
  provider_type?: "institution" | "independent";
  skills_stage?: string;
  learning_objectives?: string[];
  // Cover image: thumbnail_url is the authorized cover endpoint path
  // (GET /api/v1/courses/:id/cover?v=...), present only when the
  // educator uploaded a cover. Storage keys are never exposed.
  thumbnail_url?: string;
  thumbnail_file_type?: string;
  thumbnail_file_size?: number;
  thumbnail_upload_status?: string;
  // P3: current (draft) and published version pointers.
  current_version_id?: string;
  published_version_id?: string;
  // Populated via joins on backend
  educator_name?: string;
  institution_name?: string;
  price?: number;
  currency: string;
  status: CourseStatus;
  level: CourseLevel;
  access_type: CourseAccessType;
  reviewed_by?: string;
  reviewed_at?: string;
  review_decision?: string;
  review_feedback?: string;
  created_at: string;
  updated_at: string;
  students_count?: number;
}

export interface CourseModule {
  id: string;
  course_id: string;
  title: string;
  description?: string;
  order_index: number;
  created_at: string;
  updated_at: string;
}

export interface Lesson {
  id: string;
  module_id: string;
  title: string;
  content?: string;
  video_url?: string;
  duration_min: number;
  order_index: number;
  is_preview: boolean;
  created_at: string;
  updated_at: string;
}

export interface Enrollment {
  id: string;
  course_id: string;
  learner_id: string;
  status: EnrollmentStatus;
  enrolled_at: string;
  completed_at?: string;
  progress: number;
  grade?: string;
  // P3: the version this enrollment is pinned to (never changes).
  course_version_id?: string;
  // P4: reason for a withdrawal (learner or migration cleanup).
  withdrawal_reason?: string;
  created_at: string;
  updated_at: string;
}

/** One version of a course (P3, migration 000025). Published versions are immutable. */
export interface CourseVersion {
  id: string;
  course_id: string;
  version_number: number;
  status: "draft" | "pending_review" | "revision_required" | "rejected" | "published" | "archived";
  created_by?: string;
  reviewed_by?: string;
  review_feedback?: string;
  created_at: string;
  updated_at: string;
}

/**
 * One enrolled learner of a course, from GET /courses/:id/students
 * (course owner / institution representative only). The API returns no
 * email or phone — display name and enrollment facts only. `progress`
 * is the persisted percentage (0–100).
 */
export interface CourseStudent {
  enrollment_id: string;
  learner_id: string;
  learner_name: string;
  status: EnrollmentStatus;
  enrolled_at: string;
  completed_at?: string;
  progress: number;
}

/**
 * One of the signed-in learner's enrollments with course title and
 * lesson counts, from GET /enrollments/progress (My Progress page).
 * Counts use the version-pinned denominator, so they agree with the
 * persisted `progress` percent.
 */
export interface EnrollmentProgressSummary {
  enrollment_id: string;
  course_id: string;
  course_title: string;
  status: EnrollmentStatus;
  enrolled_at: string;
  completed_at?: string;
  progress: number;
  completed_lessons: number;
  total_lessons: number;
}

/**
 * One of the signed-in learner's own reviews with the course title,
 * from GET /courses/my-reviews (My Reviews page).
 */
export interface UserCourseReview {
  id: string;
  course_id: string;
  course_title: string;
  rating: number;
  title?: string;
  comment?: string;
  created_at: string;
  updated_at: string;
}

export interface LessonProgress {
  id: string;
  enrollment_id: string;
  lesson_id: string;
  is_completed: boolean;
  completed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface CourseCertificate {
  id: string;
  enrollment_id: string;
  certificate_url: string;
  certificate_number: string;
  issued_at: string;
  created_at: string;
  updated_at: string;
}

export interface CourseReview {
  id: string;
  course_id: string;
  user_id: string;
  rating: number;
  title?: string;
  comment?: string;
  created_at: string;
  updated_at: string;
}

export interface CourseMaterial {
  id: string;
  course_id: string;
  title: string;
  file_url: string;
  file_type: string;
  file_size: number;
  // P2: object-storage metadata; file_url is the authorized proxy path.
  storage_key?: string;
  storage_driver?: string;
  checksum?: string;
  upload_status?: string;
  created_at: string;
  updated_at: string;
}

export interface LessonMaterial {
  id: string;
  lesson_id: string;
  title: string;
  file_url: string;
  file_type: string;
  file_size: number;
  // P2: object-storage metadata; file_url is the authorized proxy path.
  storage_key?: string;
  storage_driver?: string;
  checksum?: string;
  upload_status?: string;
  created_at: string;
  updated_at: string;
}

export interface CourseEntitlement {
  id: string;
  course_id: string;
  learner_id: string;
  granted_by: string;
  granted_at: string;
  revoked_at?: string;
  created_at: string;
  updated_at: string;
}

/**
 * One append-only review-history record (GET /courses/:id/review-history).
 * Mirrors backend domain.CourseReviewHistory. The backend records every
 * status transition (submit, institution/admin decisions, publish,
 * withdraw, archive). Note: the API returns the actor's id + role only —
 * no actor display name is available.
 */
export interface CourseReviewHistory {
  id: string;
  course_id: string;
  previous_status?: string;
  new_status: string;
  actor_id?: string;
  actor_role?: string;
  decision?: string;
  feedback?: string;
  // P3: the version this decision applies to.
  course_version_id?: string;
  created_at: string;
}

/**
 * Backend edit lock (service.requireEditableCourse): only draft or
 * revision_required courses can be edited — UpdateCourse, module/lesson/
 * material create/update/delete all reject every other status. REJECTED
 * courses have no outgoing transition and cannot be edited. Published
 * courses are locked too. Keep every canEdit check in the frontend
 * consistent with this.
 */
export const EDITABLE_COURSE_STATUSES: readonly string[] = [
  COURSE_STATUS.DRAFT,
  COURSE_STATUS.REVISION_REQUIRED,
] as const;

export function isCourseEditable(status?: string | null): boolean {
  return status === COURSE_STATUS.DRAFT || status === COURSE_STATUS.REVISION_REQUIRED;
}

/** Backend review statuses: the course is awaiting a review decision. */
export function isCourseUnderReview(status?: string | null): boolean {
  return (
    status === COURSE_STATUS.PENDING_REVIEW ||
    status === COURSE_STATUS.INSTITUTION_PENDING_REVIEW
  );
}

/** ---------- Request payloads (match backend handler structs) ---------- */

export interface CreateCourseRequest {
  title: string;
  slug: string;
  description: string;
  short_description?: string;
  category_id?: string;
  // Required for institution courses; omit for independent courses.
  institution_id?: string;
  provider_type?: "institution" | "independent";
  skills_stage?: string;
  learning_objectives?: string[];
  price?: number;
  currency?: string;
  level?: CourseLevel;
}

export interface UpdateCourseRequest {
  title?: string;
  slug?: string;
  description?: string;
  short_description?: string;
  category_id?: string;
  skills_stage?: string;
  learning_objectives?: string[];
  price?: number;
  currency?: string;
  level?: CourseLevel;
}

export interface CreateModuleRequest {
  title: string;
  description?: string;
  order_index?: number;
}

export interface UpdateModuleRequest {
  title?: string;
  description?: string;
  order_index?: number;
}

export interface CreateLessonRequest {
  title: string;
  content?: string;
  video_url?: string;
  duration_min?: number;
  order_index?: number;
  is_preview?: boolean;
}

export interface UpdateLessonRequest {
  title?: string;
  content?: string;
  video_url?: string;
  duration_min?: number;
  order_index?: number;
  is_preview?: boolean;
}

export interface CreateReviewRequest {
  rating: number;
  title?: string;
  comment?: string;
}

export interface UpdateReviewRequest {
  rating?: number;
  title?: string;
  comment?: string;
}

export interface CreateMaterialRequest {
  title: string;
  file_url: string;
  file_type: string;
  file_size?: number;
}

export interface UpdateProgressRequest {
  completed: boolean;
}

/** ---------- Response shapes (from handler gin.H envelopes) ---------- */

export interface CourseListResponse {
  courses: Course[];
  total: number;
  offset: number;
  limit: number;
}

export interface CourseFilters {
  status?: CourseStatus;
  institution_id?: string;
  category_id?: string;
  educator_id?: string;
  search?: string;
  page?: number;
  limit?: number;
  access_type?: CourseAccessType;
  /** Age range filter — the Skills stage id (stage-1..stage-4). */
  skills_stage?: string;
  provider_type?: "institution" | "independent";
}

/** ---------- Helper types ---------- */

export interface CourseWithModules extends Course {
  modules?: CourseModuleWithLessons[];
}

export interface CourseModuleWithLessons extends CourseModule {
  lessons?: Lesson[];
}

export interface EnrollmentWithCourse extends Enrollment {
  course?: Course;
}

export interface CertificateWithEnrollment extends CourseCertificate {
  enrollment?: EnrollmentWithCourse;
}
