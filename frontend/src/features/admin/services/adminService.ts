import { apiRequest } from "@/lib/api";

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
  created_at: string;
}

export interface RoleItem {
  id: number;
  name: string;
  description: string;
  is_system: boolean;
  permissions: PermissionItem[];
  user_count: number;
  created_at: string;
}

export interface CreateRolePayload {
  name: string;
  description: string;
  permission_ids: number[];
}

export const adminService = {
  async getMe(): Promise<{ is_admin: boolean; user: AdminUserListItem }> {
    const res = await apiRequest<{ is_admin: boolean; user: AdminUserListItem }>("/admin/me");
    return res.data!;
  },

  async getStats(): Promise<AdminStats> {
    const res = await apiRequest<AdminStats>("/admin/stats");
    return res.data!;
  },

  async getUsers(
    filter: UserFilter = {}
  ): Promise<{ users: AdminUserListItem[]; total: number; page: number; limit: number }> {
    const params = new URLSearchParams();
    if (filter.search) params.set("search", filter.search);
    if (filter.role) params.set("role", filter.role);
    if (filter.profile_type && filter.profile_type !== "all") params.set("profile_type", filter.profile_type);
    if (filter.status && filter.status !== "all") params.set("status", filter.status);
    if (filter.page) params.set("page", String(filter.page));
    if (filter.limit) params.set("limit", String(filter.limit));

    const endpoint = `/admin/users${params.toString() ? `?${params.toString()}` : ""}`;
    const res = await apiRequest<{ users: AdminUserListItem[]; total: number; page: number; limit: number }>(endpoint);
    return res.data!;
  },

  async getUser(id: string): Promise<AdminUserListItem> {
    const res = await apiRequest<AdminUserListItem>(`/admin/users/${id}`);
    return res.data!;
  },

  async updateUserStatus(id: string, status: string, resetLocked = false): Promise<void> {
    await apiRequest(`/admin/users/${id}/status`, {
      method: "PUT",
      body: JSON.stringify({ status, reset_locked: resetLocked }),
    });
  },

  async assignUserRole(id: string, roleId: number, active = true): Promise<AdminUserListItem> {
    const res = await apiRequest<AdminUserListItem>(`/admin/users/${id}/role`, {
      method: "POST",
      body: JSON.stringify({ role_id: roleId, active }),
    });
    return res.data!;
  },

  async toggleUserRole(id: string, roleId: number, active: boolean): Promise<AdminUserListItem> {
    const res = await apiRequest<AdminUserListItem>(`/admin/users/${id}/role/toggle`, {
      method: "POST",
      body: JSON.stringify({ role_id: roleId, active }),
    });
    return res.data!;
  },

  async toggleUserPermission(id: string, permissionId: number, granted: boolean): Promise<void> {
    await apiRequest(`/admin/users/${id}/permissions`, {
      method: "POST",
      body: JSON.stringify({ permission_id: permissionId, granted }),
    });
  },

  async getStudentVerifications(status = "all"): Promise<StudentVerificationItem[]> {
    const res = await apiRequest<StudentVerificationItem[]>(`/admin/verifications/students?status=${status}`);
    return res.data!;
  },

  async approveStudentVerification(learnerProfileId: string): Promise<void> {
    await apiRequest(`/admin/verifications/students/${learnerProfileId}/approve`, {
      method: "POST",
    });
  },

  async rejectStudentVerification(learnerProfileId: string, reason?: string): Promise<void> {
    await apiRequest(`/admin/verifications/students/${learnerProfileId}/reject`, {
      method: "POST",
      body: JSON.stringify({ reason: reason || "" }),
    });
  },

  async getRoles(): Promise<RoleItem[]> {
    const res = await apiRequest<RoleItem[]>("/admin/roles");
    return res.data!;
  },

  async createRole(payload: CreateRolePayload): Promise<RoleItem> {
    const res = await apiRequest<RoleItem>("/admin/roles", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data!;
  },

  async updateRole(
    id: number,
    payload: { name?: string; description?: string; permission_ids: number[] }
  ): Promise<RoleItem> {
    const res = await apiRequest<RoleItem>(`/admin/roles/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    return res.data!;
  },

  async getPermissions(): Promise<PermissionItem[]> {
    const res = await apiRequest<PermissionItem[]>("/admin/permissions");
    return res.data!;
  },
};
