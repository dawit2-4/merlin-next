/**
 * Admin domain and RBAC types
 */
export interface AdminStats {
  total_users: number;
  active_students: number;
  verified_students: number;
  pending_student_verifications: number;
  educator_profiles: number;
  verified_educators: number;
  parent_profiles: number;
  multi_profile_users: number;
  locked_accounts: number;
}

export interface LearnerSummary {
  id: string;
  first_name: string;
  last_name: string;
  grade_level: string;
  grade_level_verified: boolean;
  grade_level_verified_at?: string;
  date_of_birth: string;
  status: string;
  verification_document_url?: string;
  verification_document_name?: string;
  verification_document_type?: string;
  verification_status?: string;
  verification_notes?: string;
}

export interface EducatorSummary {
  id: string;
  display_name: string;
  headline?: string;
  specialty?: string;
  years_of_experience: number;
  account_status: string;
  verification_status: string;
}

export interface ParentSummary {
  id: string;
  status: string;
  learner_count: number;
}

export interface AdminUserListItem {
  id: string;
  email: string;
  phone_number?: string;
  status: string;
  email_verified: boolean;
  phone_verified: boolean;
  failed_login_attempts: number;
  locked_until?: string | null;
  created_at: string;
  updated_at: string;
  roles: string[];
  has_learner_profile: boolean;
  has_educator_profile: boolean;
  has_parent_profile: boolean;
  learner_profile?: LearnerSummary;
  educator_profile?: EducatorSummary;
  parent_profile?: ParentSummary;
  permissions: string[];
}

export interface UserFilter {
  search?: string;
  role?: string;
  profile_type?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export interface StudentVerificationItem {
  learner_profile_id: string;
  user_id: string;
  user_email: string;
  first_name: string;
  last_name: string;
  grade_level: string;
  date_of_birth: string;
  grade_level_verified: boolean;
  grade_level_verified_at?: string;
  status: string;
  verification_document_url?: string;
  verification_document_name?: string;
  verification_document_type?: string;
  verification_status?: string;
  verification_notes?: string;
  created_at: string;
}

export interface PermissionItem {
  id: number;
  code: string;
  module: string;
  description: string;
}

export interface RoleItem {
  id: number;
  name: string;
  code: string;
  description: string;
  is_system: boolean;
  user_count: number;
  permission_count: number;
  created_at: string;
}

export interface RoleDetail {
  id: number;
  name: string;
  code: string;
  description: string;
  is_system: boolean;
  permissions: PermissionItem[];
  created_at: string;
  updated_at: string;
}

export interface CreateRolePayload {
  name: string;
  code: string;
  description: string;
  permission_ids: number[];
}

export interface UpdateRolePayload {
  name?: string;
  description?: string;
  permission_ids?: number[];
}
