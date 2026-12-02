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
  institution_id: string;
  educator_id: string;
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

/** ---------- Request payloads (match backend handler structs) ---------- */

export interface CreateCourseRequest {
  title: string;
  slug: string;
  description: string;
  short_description?: string;
  category_id?: string;
  institution_id: string;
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
