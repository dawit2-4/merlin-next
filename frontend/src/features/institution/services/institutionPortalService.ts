import { apiRequest, ApiError } from "@/lib/api";

/**
 * Institution Portal Service
 * Connects the institution dashboard to real backend APIs
 * Only implements endpoints that exist in the backend
 */

// ============================================
// Types matching backend API responses
// ============================================

export interface InstitutionProfileResponse {
  id: string;
  name: string;
  slug: string;
  institution_type: string;
  status: string;
  profile: {
    institution_id: string;
    legal_name?: string;
    registration_number?: string;
    description?: string;
    logo_key?: string;
    website_url?: string;
    contact_email?: string;
    contact_phone?: string;
    country_code?: string;
    region?: string;
    city?: string;
    address?: string;
    verified_at?: string;
    verified_by?: string;
    verification_status: string;
    registration_date?: string;
    created_at: string;
    updated_at: string;
  } | null;
  representative?: {
    id: string;
    user_id: string;
    created_at?: string;
    updated_at?: string;
    user?: {
      id: string;
      email: string;
      first_name?: string;
      last_name?: string;
    } | null;
  } | null;
  verification_requests?: Array<{
    id: string;
    institution_id: string;
    submitted_by?: string;
    submitted_by_email: string;
    status: string;
    submitted_at: string;
    reviewed_by?: string;
    reviewed_at?: string;
    review_notes?: string;
    rejection_reason?: string;
    created_at: string;
    updated_at: string;
    documents?: Array<{
      id: string;
      document_type: string;
      document_name: string;
      document_url: string;
      mime_type: string;
      file_size: number;
      review_status: string;
    }>;
  }>;
  created_at: string;
  updated_at: string;
}

export interface InstitutionMemberResponse {
  id: string;
  institution_id: string;
  user_id?: string;
  email: string;
  name: string;
  avatar_url?: string;
  status: "active" | "pending" | "suspended" | "revoked";
  membership_type: "employee" | "contractor" | "guest";
  roles: Array<{
    id: string;
    name: string;
    slug: string;
    description?: string;
    permissions?: Array<{
      id: number;
      code: string;
      module: string;
      description?: string;
    }>;
  }>;
  primary_role: string;
  department?: string;
  phone?: string;
  bio?: string;
  headline?: string;
  years_of_experience?: number;
  qualification_summary?: string;
  reason?: string | null;
  joined_at?: string | null;
  ended_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ListMembersResponse {
  items: InstitutionMemberResponse[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface InstitutionRoleResponse {
  id: string;
  name: string;
  slug: string;
  description?: string;
  permissions?: Array<{
    id: number;
    code: string;
    module: string;
    description?: string;
  }>;
}

export interface InstitutionPermissionResponse {
  id: number;
  code: string;
  module: string;
  description?: string;
}

export interface InstitutionInvitationResponse {
  id: string;
  institution_id: string;
  email: string;
  membership_type: "employee" | "contractor" | "guest";
  role_id: string;
  role_name: string;
  status: "pending" | "accepted" | "expired" | "revoked";
  expires_at: string;
  accepted_at?: string | null;
  revoked_at?: string | null;
  created_at: string;
  invited_by_email?: string;
}

export interface ListInvitationsResponse {
  items: InstitutionInvitationResponse[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface ListMembersParams {
  page?: number;
  limit?: number;
  status?: string;
  membership_type?: string;
  role?: string;
  type?: "employee" | "educator" | "learner" | "all";
  search?: string;
}

export interface ListInvitationsParams {
  page?: number;
  limit?: number;
  status?: string;
  membership_type?: string;
  role_id?: string;
  search?: string;
}

// ============================================
// Service Implementation
// ============================================

export const institutionPortalService = {
  /**
   * Get the institution profile for the authenticated representative
   * GET /api/v1/institutions/me
   */
  async getMyInstitution(): Promise<InstitutionProfileResponse | null> {
    try {
      const res = await apiRequest<InstitutionProfileResponse>(
        "/institutions/me",
        {
          method: "GET",
        },
      );
      return res.data || null;
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 404) {
        return null;
      }
      throw err;
    }
  },

  /**
   * Get all members for the institution with filtering
   * GET /api/v1/institutions/{institutionId}/members
   */
  async listMembers(
    institutionId: string,
    params?: ListMembersParams,
  ): Promise<ListMembersResponse> {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set("page", String(params.page));
    if (params?.limit) searchParams.set("limit", String(params.limit));
    if (params?.status) searchParams.set("status", params.status);
    if (params?.membership_type)
      searchParams.set("membership_type", params.membership_type);
    if (params?.role) searchParams.set("role", params.role);
    if (params?.type) searchParams.set("type", params.type);
    if (params?.search) searchParams.set("search", params.search);

    const query = searchParams.toString();
    const url = `/institutions/${encodeURIComponent(institutionId)}/members${query ? `?${query}` : ""}`;

    const res = await apiRequest<ListMembersResponse>(url);
    if (!res.data) throw new Error(res.error || "Failed to list members");
    return res.data;
  },

  /**
   * Get all educators (type=educator)
   */
  async listEducators(
    institutionId: string,
    params?: Omit<ListMembersParams, "type">,
  ): Promise<ListMembersResponse> {
    return this.listMembers(institutionId, { ...params, type: "educator" });
  },

  /**
   * Get all learners (type=learner)
   */
  async listLearners(
    institutionId: string,
    params?: Omit<ListMembersParams, "type">,
  ): Promise<ListMembersResponse> {
    return this.listMembers(institutionId, { ...params, type: "learner" });
  },

  /**
   * Get all staff/employees (type=employee)
   */
  async listEmployees(
    institutionId: string,
    params?: Omit<ListMembersParams, "type">,
  ): Promise<ListMembersResponse> {
    return this.listMembers(institutionId, { ...params, type: "employee" });
  },

  /**
   * Get a single member by ID
   * GET /api/v1/institutions/{institutionId}/members/{memberId}
   */
  async getMember(
    institutionId: string,
    memberId: string,
  ): Promise<InstitutionMemberResponse> {
    const url = `/institutions/${encodeURIComponent(institutionId)}/members/${encodeURIComponent(memberId)}`;
    const res = await apiRequest<InstitutionMemberResponse>(url);
    if (!res.data)
      throw new Error(res.error || "Failed to retrieve member details");
    return res.data;
  },

  /**
   * Update member status
   * PATCH /api/v1/institutions/{institutionId}/members/{memberId}/status
   */
  async updateMemberStatus(
    institutionId: string,
    memberId: string,
    status: "active" | "suspended" | "revoked",
    reason?: string,
  ): Promise<void> {
    const url = `/institutions/${encodeURIComponent(institutionId)}/members/${encodeURIComponent(memberId)}/status`;
    const res = await apiRequest(url, {
      method: "PATCH",
      body: JSON.stringify({ status, reason: reason?.trim() || undefined }),
    });
    if (res.error) throw new Error(res.error);
  },

  /**
   * Assign role to member
   * PUT /api/v1/institutions/{institutionId}/members/{memberId}/roles
   */
  async assignMemberRole(
    institutionId: string,
    memberId: string,
    roleId: string,
  ): Promise<InstitutionMemberResponse> {
    const url = `/institutions/${encodeURIComponent(institutionId)}/members/${encodeURIComponent(memberId)}/roles`;
    const res = await apiRequest<InstitutionMemberResponse>(url, {
      method: "PUT",
      body: JSON.stringify({ role_id: roleId }),
    });
    if (!res.data) throw new Error(res.error || "Failed to assign member role");
    return res.data;
  },

  /**
   * Get institution roles
   * GET /api/v1/institutions/{institutionId}/roles
   */
  async getInstitutionRoles(
    institutionId: string,
  ): Promise<InstitutionRoleResponse[]> {
    const res = await apiRequest<InstitutionRoleResponse[]>(
      `/institutions/${institutionId}/roles`,
      { method: "GET" },
    );
    return res.data || [];
  },

  /**
   * Get institution permissions
   * GET /api/v1/institutions/{institutionId}/permissions
   */
  async getInstitutionPermissions(
    institutionId: string,
  ): Promise<InstitutionPermissionResponse[]> {
    const res = await apiRequest<InstitutionPermissionResponse[]>(
      `/institutions/${institutionId}/permissions`,
      { method: "GET" },
    );
    return res.data || [];
  },

  /**
   * List invitations for the institution
   * GET /api/v1/institutions/{institutionId}/invitations
   */
  async listInvitations(
    institutionId: string,
    params?: ListInvitationsParams,
  ): Promise<ListInvitationsResponse> {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", params.page.toString());
    if (params?.limit) query.set("limit", params.limit.toString());
    if (params?.status && params.status !== "all")
      query.set("status", params.status);
    if (params?.membership_type && params.membership_type !== "all")
      query.set("membership_type", params.membership_type);
    if (params?.role_id && params.role_id !== "all")
      query.set("role_id", params.role_id);
    if (params?.search) query.set("search", params.search);

    const qs = query.toString();
    const endpoint = `/institutions/${institutionId}/invitations${qs ? `?${qs}` : ""}`;
    const res = await apiRequest<ListInvitationsResponse>(endpoint, {
      method: "GET",
    });
    return res.data!;
  },

  /**
   * Create an educator invitation
   * POST /api/v1/institutions/{institutionId}/invitations
   */
  async createInvitation(
    institutionId: string,
    payload: {
      email: string;
      membership_type?: "employee" | "contractor" | "guest";
      role_id?: string;
    },
  ): Promise<InstitutionInvitationResponse> {
    const res = await apiRequest<InstitutionInvitationResponse>(
      `/institutions/${institutionId}/invitations`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );
    return res.data!;
  },

  /**
   * Resend an invitation
   * POST /api/v1/institutions/{institutionId}/invitations/{invitationId}/resend
   */
  async resendInvitation(
    institutionId: string,
    invitationId: string,
  ): Promise<InstitutionInvitationResponse> {
    const res = await apiRequest<InstitutionInvitationResponse>(
      `/institutions/${institutionId}/invitations/${invitationId}/resend`,
      {
        method: "POST",
      },
    );
    return res.data!;
  },

  /**
   * Revoke an invitation
   * POST /api/v1/institutions/{institutionId}/invitations/{invitationId}/revoke
   */
  async revokeInvitation(
    institutionId: string,
    invitationId: string,
  ): Promise<void> {
    await apiRequest(
      `/institutions/${institutionId}/invitations/${invitationId}/revoke`,
      {
        method: "POST",
      },
    );
  },
};

export type InstitutionPortalService = typeof institutionPortalService;
