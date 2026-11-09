/**
 * User roles and verification statuses
 */
export const USER_ROLES = {
  STUDENT: "student",
  EDUCATOR: "educator",
  PARENT: "parent",
  INSTITUTION: "institution",
  ADMIN: "admin",
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const VERIFICATION_STATUSES = {
  PENDING: "pending",
  VERIFIED: "verified",
  APPROVED: "approved",
  REJECTED: "rejected",
} as const;

export type VerificationStatus = (typeof VERIFICATION_STATUSES)[keyof typeof VERIFICATION_STATUSES];
