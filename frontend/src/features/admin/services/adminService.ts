import { apiRequest, apiBlobRequest, BlobResponse } from "@/lib/api";
import { ENV } from "@/config/env";

export interface AdminStats {
  total_users: number;
  active_students: number;
  verified_students: number;
  pending_student_verifications: number;
  pending_institution_verifications?: number;
  educator_profiles: number;
  verified_educators: number;
  parent_profiles: number;
  multi_profile_users: number;
  locked_accounts: number;
}

export interface InstitutionVerificationSummary {
  total: number;
  pending_review: number;
  pending: number;
  under_review: number;
  approved: number;
  rejected: number;
  requires_information: number;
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
  has_institution_representative_profile?: boolean;
  learner_profile?: LearnerSummary;
  educator_profile?: EducatorSummary;
  parent_profile?: ParentSummary;
  permissions: string[];
  institution_id?: string;
  institution_name?: string;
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

export interface AdminInstitutionRole {
  id: string;
  name: string;
  slug: string;
  description?: string;
  permissions?: PermissionItem[];
}

export interface AssignRoleToInstitutionPayload {
  platform_role_id?: number;
  name?: string;
  slug?: string;
  description?: string;
  permission_ids?: number[];
}

export interface InstitutionVerificationListItem {
  id: string;
  institution_id: string;
  institution_name: string;
  legal_name: string;
  registration_number: string;
  institution_type: string;
  submitted_by: string;
  submitted_at: string;
  status: "pending" | "under_review" | "approved" | "rejected" | "requires_information";
  total_documents: number;
  approved_documents: number;
  rejected_documents: number;
  pending_documents: number;
}

export interface InstitutionVerificationFilter {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
  sort_by?: string;
  sort_order?: "asc" | "desc";
  exclude_approved?: boolean;
}

export interface AdminInstitutionListItem {
  id: string;
  name: string;
  slug: string;
  institution_type: string;
  operational_status: "active" | "pending" | "suspended" | string;
  verification_status: "unverified" | "pending" | "under_review" | "verified" | "rejected" | "requires_information" | string;
  legal_name: string;
  registration_number: string;
  contact_email: string;
  contact_phone: string;
  city: string;
  region: string;
  created_at: string;
  updated_at: string;
  active_verification_request_id?: string;
}

export interface AdminInstitutionListFilter {
  page?: number;
  limit?: number;
  search?: string;
  operational_status?: string;
  verification_status?: string;
  institution_type?: string;
  sort_by?: string;
  sort_order?: "asc" | "desc";
}

export interface AdminInstitutionListResponse {
  institutions: AdminInstitutionListItem[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface AdminInstitutionDetail {
  institution: {
    id: string;
    name: string;
    slug: string;
    institution_type: string;
    status: string;
    representative_id?: string;
    created_at: string;
    updated_at: string;
  };
  profile?: {
    institution_id: string;
    legal_name?: string;
    registration_number?: string;
    registration_date?: string;
    contact_email?: string;
    contact_phone?: string;
    region?: string;
    city?: string;
    address?: string;
    verification_status: string;
    verified_at?: string;
    verified_by?: string;
    verifier?: {
      id: string;
      email: string;
    };
  };
  representative?: {
    id: string;
    user_id: string;
    position?: string;
    department?: string;
    phone_number?: string;
    user?: {
      id: string;
      email: string;
      first_name?: string;
      last_name?: string;
    };
  };
  verification_requests?: InstitutionVerificationDetail[];
}

export interface InstitutionVerificationRequestListResponse {
  requests: InstitutionVerificationListItem[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface InstitutionVerificationDetailDoc {
  id: string;
  verification_request_id: string;
  document_type: string;
  document_name: string;
  document_url: string;
  mime_type: string;
  file_size: number;
  document_number?: string;
  issuing_authority?: string;
  issue_date?: string;
  expiry_date?: string;
  review_status: "pending" | "approved" | "accepted" | "rejected";
  review_notes?: string;
  reviewed_by?: string;
  reviewed_at?: string;
  reviewer?: {
    id: string;
    email: string;
  };
}

export interface InstitutionVerificationDetail {
  id: string;
  institution_id: string;
  submitted_by?: string;
  submitted_by_email: string;
  status: "pending" | "under_review" | "approved" | "rejected" | "requires_information";
  submitted_at: string;
  reviewed_by?: string;
  reviewed_at?: string;
  review_notes?: string;
  rejection_reason?: string;
  created_at: string;
  updated_at: string;
  institution?: {
    id: string;
    name: string;
    slug: string;
    institution_type: string;
    status: string;
    profile?: {
      institution_id: string;
      legal_name?: string;
      registration_number?: string;
      registration_date?: string;
      contact_email?: string;
      contact_phone?: string;
      region?: string;
      city?: string;
      address?: string;
      verification_status: string;
    };
  };
  submitter?: {
    id: string;
    user_id: string;
    user?: {
      id: string;
      email: string;
    };
  };
  reviewer?: {
    id: string;
    email: string;
  };
  documents?: InstitutionVerificationDetailDoc[];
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

  async getInstitutionVerificationRequests(
    filter: InstitutionVerificationFilter = {}
  ): Promise<InstitutionVerificationRequestListResponse> {
    const params = new URLSearchParams();
    if (filter.search) params.set("search", filter.search);
    if (filter.status && filter.status !== "all") params.set("status", filter.status);
    if (filter.page) params.set("page", String(filter.page));
    if (filter.limit) params.set("limit", String(filter.limit));
    if (filter.sort_by) params.set("sort_by", filter.sort_by);
    if (filter.sort_order) params.set("sort_order", filter.sort_order);
    if (filter.exclude_approved !== undefined) {
      params.set("exclude_approved", String(filter.exclude_approved));
    } else {
      params.set("exclude_approved", "true");
    }

    const endpoint = `/admin/institution-verification-requests${params.toString() ? `?${params.toString()}` : ""}`;
    const res = await apiRequest<InstitutionVerificationRequestListResponse>(endpoint);
    return res.data!;
  },

  async getAdminInstitutions(
    filter: AdminInstitutionListFilter = {}
  ): Promise<AdminInstitutionListResponse> {
    const params = new URLSearchParams();
    if (filter.search) params.set("search", filter.search);
    if (filter.operational_status && filter.operational_status !== "all") {
      params.set("operational_status", filter.operational_status);
    }
    if (filter.verification_status && filter.verification_status !== "all") {
      params.set("verification_status", filter.verification_status);
    }
    if (filter.institution_type && filter.institution_type !== "all") {
      params.set("institution_type", filter.institution_type);
    }
    if (filter.page) params.set("page", String(filter.page));
    if (filter.limit) params.set("limit", String(filter.limit));
    if (filter.sort_by) params.set("sort_by", filter.sort_by);
    if (filter.sort_order) params.set("sort_order", filter.sort_order);

    const endpoint = `/admin/institutions${params.toString() ? `?${params.toString()}` : ""}`;
    const res = await apiRequest<AdminInstitutionListResponse>(endpoint);
    return res.data!;
  },

  async getAdminInstitutionDetail(id: string): Promise<AdminInstitutionDetail> {
    const res = await apiRequest<AdminInstitutionDetail>(`/admin/institutions/${id}`);
    return res.data!;
  },

  async getInstitutionVerificationDetail(id: string): Promise<InstitutionVerificationDetail> {
    const res = await apiRequest<InstitutionVerificationDetail>(
      `/admin/institution-verification-requests/${id}`
    );
    return res.data!;
  },

  async reviewInstitutionDocument(
    documentId: string,
    status: "approved" | "rejected",
    notes?: string
  ): Promise<InstitutionVerificationDetailDoc> {
    const res = await apiRequest<InstitutionVerificationDetailDoc>(
      `/admin/institution-verification-documents/${documentId}/review`,
      {
        method: "PATCH",
        body: JSON.stringify({ status, notes: notes || "" }),
      }
    );
    return res.data!;
  },

  async applyInstitutionVerificationDecision(
    requestId: string,
    decision: "approved" | "rejected" | "requires_information",
    notes?: string,
    reason?: string
  ): Promise<InstitutionVerificationDetail> {
    const res = await apiRequest<InstitutionVerificationDetail>(
      `/admin/institution-verification-requests/${requestId}/decision`,
      {
        method: "PATCH",
        body: JSON.stringify({ decision, notes: notes || "", reason: reason || "" }),
      }
    );
    return res.data!;
  },

  async getInstitutionVerificationSummary(): Promise<InstitutionVerificationSummary> {
    const res = await apiRequest<InstitutionVerificationSummary>(
      "/admin/institution-verification-requests/summary"
    );
    return res.data!;
  },

  getInstitutionDocumentDownloadUrl(documentId: string): string {
    return `${ENV.API_URL}/admin/institution-verification-documents/${documentId}/download`;
  },

  async downloadInstitutionDocument(documentId: string): Promise<BlobResponse> {
    return apiBlobRequest(`/admin/institution-verification-documents/${documentId}/download`);
  },

  async getInstitutionRoles(institutionId: string): Promise<AdminInstitutionRole[]> {
    const res = await apiRequest<AdminInstitutionRole[]>(
      `/admin/institutions/${encodeURIComponent(institutionId)}/roles`
    );
    return res.data || [];
  },

  async assignRoleToInstitution(
    institutionId: string,
    payload: AssignRoleToInstitutionPayload
  ): Promise<AdminInstitutionRole> {
    const res = await apiRequest<AdminInstitutionRole>(
      `/admin/institutions/${encodeURIComponent(institutionId)}/roles`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
    if (!res.data) throw new Error(res.error || "Failed to assign role to institution");
    return res.data;
  },

  async deleteInstitutionRole(
    institutionId: string,
    roleId: string
  ): Promise<void> {
    const res = await apiRequest(
      `/admin/institutions/${encodeURIComponent(institutionId)}/roles/${encodeURIComponent(roleId)}`,
      {
        method: "DELETE",
      }
    );
    if (res.error) throw new Error(res.error);
  },

  async assignPlatformRoleToInstitutions(
    platformRoleId: number,
    institutionIds: string[]
  ): Promise<{ assigned_count: number; roles: AdminInstitutionRole[] }> {
    const res = await apiRequest<{ assigned_count: number; roles: AdminInstitutionRole[] }>(
      `/admin/roles/${platformRoleId}/assign-institutions`,
      {
        method: "POST",
        body: JSON.stringify({ institution_ids: institutionIds }),
      }
    );
    if (!res.data) throw new Error(res.error || "Failed to assign platform role to institutions");
    return res.data;
  },
};
