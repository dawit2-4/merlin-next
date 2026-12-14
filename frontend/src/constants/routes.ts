/**
 * Application route paths
 */
export const ROUTES = {
  HOME: "/",
  MARKETING_HOME: "/home",
  WELCOME: "/welcome",
  LOGIN: "/login",
  REGISTER: "/register",
  VERIFY_EMAIL: "/verify-email",
  SELECT_PROFILE: "/select-profile",
  ACCOUNT_SETUP: "/account-setup",
  ONBOARDING: "/onboarding",
  ONBOARDING_SELECT_PROFILE: "/onboarding/select-profile",
  ONBOARDING_PROFILE_DETAILS: "/onboarding/profile-details",
  DASHBOARD: "/dashboard",
  DASHBOARD_STUDENT: "/dashboard/student",
  DASHBOARD_EDUCATOR: "/dashboard/educator",
  DASHBOARD_PARENT: "/dashboard/parent",
  DASHBOARD_INSTITUTION: "/dashboard/institution",
  INSTITUTION_COURSE_REVIEW: "/dashboard/institution/course-review",
  INSTITUTION_COURSE_REVIEW_DETAIL: (id: string) =>
    `/dashboard/institution/course-review/${id}`,
  ADMIN: "/admin",
  ADMIN_LOGIN: "/admin/login",

  // Course Management
  COURSES: "/courses",
  COURSE_DETAIL: (id: string) => `/courses/${id}`,
  COURSE_ENROLL: (id: string) => `/courses/${id}/enroll`,
  EDUCATOR_COURSES: "/educator/courses",
  EDUCATOR_COURSE_CREATE: "/educator/courses/create",
  EDUCATOR_COURSE_MANAGE: (courseId: string) =>
    `/educator/courses/${courseId}/manage`,
  EDUCATOR_COURSE_EDIT: (id: string) => `/educator/courses/${id}/edit`,
  EDUCATOR_COURSE_MODULE: (courseId: string, moduleId: string) =>
    `/educator/courses/${courseId}/modules/${moduleId}`,
  // Honest unavailable-state shell: no earnings/analytics backend exists
  // yet, so this route renders an empty state, never fake figures.
  EDUCATOR_ANALYTICS: "/dashboard/educator/analytics",
  STUDENT_ENROLLMENTS: "/student/enrollments",
  STUDENT_CONTINUE_LEARNING: "/student/continue-learning",
  STUDENT_PROFILE: "/dashboard/student/profile",
  STUDENT_ACADEMIC_PROGRAMME: "/dashboard/student/academic/programme",
  STUDENT_ACADEMIC_COURSES: "/dashboard/student/academic/courses",
  STUDENT_ACADEMIC_PROGRESS: "/dashboard/student/academic/progress",
  STUDENT_LESSON: (enrollmentId: string, lessonId: string) =>
    `/student/enrollments/${enrollmentId}/lessons/${lessonId}`,
  STUDENT_CERTIFICATES: "/student/certificates",
  STUDENT_CERTIFICATE: (enrollmentId: string) =>
    `/student/certificates/${enrollmentId}`,
  STUDENT_PROGRESS: "/student/progress",
  STUDENT_ACHIEVEMENTS: "/student/achievements",
  STUDENT_REVIEWS: "/student/reviews",
  // Cross-role notifications inbox (the bell links here for every role).
  NOTIFICATIONS: "/notifications",

  // Public course learning
  COURSE_LEARN: (courseId: string, lessonId: string) =>
    `/courses/${courseId}/learn/${lessonId}`,
  // Authorized preview of an unpublished course (owner, institution
  // reviewer, platform admin). The public detail route is server-rendered
  // without an auth token, so it 404s unpublished courses; the preview
  // route is a client component that fetches with the viewer's token.
  COURSE_PREVIEW: (id: string) => `/courses/${id}/preview`,
// Admin Course Entitlements
  ADMIN_COURSE_ENTITLEMENTS: "/admin/courses/entitlements",
  ADMIN_COURSE_ENTITLEMENTS_COURSE: (courseId: string) =>
    `/admin/courses/${courseId}/entitlements`,
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];
