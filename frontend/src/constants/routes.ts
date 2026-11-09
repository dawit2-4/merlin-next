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
  ADMIN: "/admin",
  ADMIN_LOGIN: "/admin/login",
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];
