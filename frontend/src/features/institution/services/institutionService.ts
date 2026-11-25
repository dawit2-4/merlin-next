import { apiRequest, ApiError } from "@/lib/api";

export interface InstitutionProfile {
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
  verification_status: "unverified" | "pending" | "under_review" | "verified" | "requires_information" | "rejected";
  registration_date?: string;
  created_at: string;
  updated_at: string;
}

export interface InstitutionRepresentativeProfile {
  id: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface VerificationDocument {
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
  created_at: string;
  updated_at: string;
}

export interface VerificationRequest {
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
  documents?: VerificationDocument[];
}

export interface Institution {
  id: string;
  name: string;
  slug: string;
  institution_type: string;
  status: "pending" | "active" | "suspended";
  representative_id?: string;
  profile?: InstitutionProfile;
  representative?: InstitutionRepresentativeProfile;
  verification_requests?: VerificationRequest[];
  created_at: string;
  updated_at: string;
}

export interface RegisterInstitutionPayload {
  name: string;
  institution_type: string;
  contact_email: string;
  contact_phone: string;
  region: string;
  city: string;
  address: string;
}

export interface InstitutionPermission {
  id: number;
  code: string;
  module: string;
  description?: string;
}

export interface InstitutionRole {
  id: string;
  name: string;
  slug: string;
  description?: string;
  permissions?: InstitutionPermission[];
  user_count?: number;
}

export interface InstitutionMember {
  id: string;
  institution_id: string;
  user_id?: string;
  email: string;
  name: string;
  avatar_url?: string;
  phone?: string;
  bio?: string;
  headline?: string;
  years_of_experience?: number;
  qualification_summary?: string;
  reason?: string | null;
  status: "active" | "pending" | "suspended" | "revoked";
  membership_type: "employee" | "contractor" | "guest";
  roles: InstitutionRole[];
  primary_role: string;
  department?: string;
  joined_at?: string | null;
  ended_at?: string | null;
  created_at: string;
  updated_at: string;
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

export interface ListMembersResponse {
  items: InstitutionMember[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}


export interface InstitutionEducatorInvitation {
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

export interface CreateInvitationPayload {
  email: string;
  membership_type?: "employee" | "contractor" | "guest";
  role_id?: string;
}

export interface InvitationValidationData {
  id: string;
  institution_id: string;
  institution_name: string;
  email: string;
  membership_type: string;
  role_id: string;
  role_name: string;
  status: string;
  expires_at: string;
  invited_by?: string;
}

export interface ListInvitationsParams {
  page?: number;
  limit?: number;
  status?: string;
  membership_type?: string;
  role_id?: string;
  search?: string;
}

export interface ListInvitationsResponse {
  items: InstitutionEducatorInvitation[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export const institutionService = {
  async getMyRepresentativeProfile(): Promise<InstitutionRepresentativeProfile | null> {
    try {
      const res = await apiRequest<InstitutionRepresentativeProfile>(
        "/institution-representative-profiles/me",
        {
          method: "GET",
        }
      );
      return res.data || null;
    } catch (err: unknown) {
      if (err instanceof ApiError && (err.status === 404 || err.status === 401)) {
        return null;
      }
      throw err;
    }
  },

  async createRepresentativeProfile(userId?: string): Promise<InstitutionRepresentativeProfile> {
    try {
      const endpoint = userId
        ? `/auth/profiles/institution-representative/${userId}`
        : "/institution-representative-profiles";
      const res = await apiRequest<InstitutionRepresentativeProfile>(endpoint, {
        method: "POST",
      });
      return res.data!;
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 409) {
        // Representative profile already exists. Confirm and retrieve existing profile
        const existing = await this.getMyRepresentativeProfile();
        if (existing) {
          return existing;
        }
        return {
          id: "",
          user_id: userId || "",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
      }
      // If direct route returns 404 on older backend, fallback to legacy path
      if (err instanceof ApiError && err.status === 404 && !userId) {
        try {
          const legacyRes = await apiRequest<InstitutionRepresentativeProfile>(
            "/auth/profiles/institution-representative",
            {
              method: "POST",
            }
          );
          return legacyRes.data!;
        } catch (legacyErr: unknown) {
          if (legacyErr instanceof ApiError && legacyErr.status === 409) {
            const existing = await this.getMyRepresentativeProfile();
            if (existing) return existing;
            return {
              id: "",
              user_id: "",
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            };
          }
          throw legacyErr;
        }
      }
      throw err;
    }
  },

  async registerInstitution(payload: RegisterInstitutionPayload): Promise<Institution> {
    const res = await apiRequest<Institution>("/institutions", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data!;
  },

  async submitVerificationRequest(
    institutionId: string,
    formData: FormData
  ): Promise<VerificationRequest> {
    const res = await apiRequest<VerificationRequest>(
      `/institutions/${institutionId}/verification-requests`,
      {
        method: "POST",
        body: formData,
      }
    );
    return res.data!;
  },

  async getMyInstitution(): Promise<Institution | null> {
    try {
      const res = await apiRequest<Institution>("/institutions/me", {
        method: "GET",
      });
      return res.data || null;
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 404) {
        // No InstitutionRepresentativeProfile — gracefully return null
        // caller should handle this (e.g. show friendly message, not fatal error)
        return null;
      }
      throw err;
    }
  },

  async getMyInstitutions(): Promise<Institution[]> {
    const res = await apiRequest<Institution[]>(
      "/institutions/my",
      {
        method: "GET",
      }
    );
    return res.data || [];
  },

  async getInstitutionById(id: string): Promise<Institution> {
    const res = await apiRequest<Institution>(`/institutions/${id}`, {
      method: "GET",
    });
    return res.data!;
  },

  async inviteEducator(
    institutionId: string,
    payload: CreateInvitationPayload
  ): Promise<InstitutionEducatorInvitation> {
    const res = await apiRequest<InstitutionEducatorInvitation>(
      `/institutions/${institutionId}/invitations`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
    return res.data!;
  },

  async listInvitations(
    institutionId: string,
    params?: ListInvitationsParams
  ): Promise<ListInvitationsResponse> {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", params.page.toString());
    if (params?.limit) query.set("limit", params.limit.toString());
    if (params?.status && params.status !== "all") query.set("status", params.status);
    if (params?.membership_type && params.membership_type !== "all") query.set("membership_type", params.membership_type);
    if (params?.role_id && params.role_id !== "all") query.set("role_id", params.role_id);
    if (params?.search) query.set("search", params.search);

    const qs = query.toString();
    const endpoint = `/institutions/${institutionId}/invitations${qs ? `?${qs}` : ""}`;
    const res = await apiRequest<ListInvitationsResponse>(endpoint, {
      method: "GET",
    });
    return res.data!;
  },

  async getInstitutionRoles(institutionId: string): Promise<InstitutionRole[]> {
    const res = await apiRequest<InstitutionRole[]>(
      `/institutions/${institutionId}/roles`,
      {
        method: "GET",
      }
    );
    return res.data || [];
  },

  async getInstitutionPermissions(
    institutionId: string
  ): Promise<InstitutionPermission[]> {
    const res = await apiRequest<InstitutionPermission[]>(
      `/institutions/${institutionId}/permissions`,
      {
        method: "GET",
      }
    );
    return res.data || [];
  },

  async updateRolePermissions(
    institutionId: string,
    roleId: string,
    permissionIds: number[]
  ): Promise<InstitutionRole> {
    const res = await apiRequest<InstitutionRole>(
      `/institutions/${institutionId}/roles/${roleId}/permissions`,
      {
        method: "PUT",
        body: JSON.stringify({ permission_ids: permissionIds }),
      }
    );
    if (!res.data) throw new Error(res.error || "Failed to update role permissions");
    return res.data;
  },

  async toggleRolePermission(
    institutionId: string,
    roleId: string,
    permissionId: number,
    granted: boolean
  ): Promise<InstitutionRole> {
    const res = await apiRequest<InstitutionRole>(
      `/institutions/${institutionId}/roles/${roleId}/permissions/${permissionId}`,
      {
        method: "PUT",
        body: JSON.stringify({ granted }),
      }
    );
    if (!res.data) throw new Error(res.error || "Failed to toggle role permission");
    return res.data;
  },

  async createInstitutionRole(
    institutionId: string,
    payload: {
      name: string;
      slug?: string;
      description?: string;
      permission_ids: number[];
    }
  ): Promise<InstitutionRole> {
    const res = await apiRequest<InstitutionRole>(
      `/institutions/${institutionId}/roles`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
    if (!res.data) throw new Error(res.error || "Failed to create institution role");
    return res.data;
  },

  async resendInvitation(
    institutionId: string,
    invitationId: string
  ): Promise<InstitutionEducatorInvitation> {
    const res = await apiRequest<InstitutionEducatorInvitation>(
      `/institutions/${institutionId}/invitations/${invitationId}/resend`,
      {
        method: "POST",
      }
    );
    return res.data!;
  },

  async revokeInvitation(
    institutionId: string,
    invitationId: string
  ): Promise<void> {
    await apiRequest(`/institutions/${institutionId}/invitations/${invitationId}/revoke`, {
      method: "POST",
    });
  },

  async validateInvitation(token: string): Promise<InvitationValidationData> {
    const res = await apiRequest<InvitationValidationData>(
      `/invitations/validate?token=${encodeURIComponent(token)}`,
      {
        method: "GET",
      }
    );
    return res.data!;
  },

  async acceptInvitation(token: string): Promise<unknown> {
    const res = await apiRequest("/invitations/accept", {
      method: "POST",
      body: JSON.stringify({ token }),
    });
    return res.data;
  },

  async declineInvitation(token: string): Promise<void> {
    await apiRequest("/invitations/decline", {
      method: "POST",
      body: JSON.stringify({ token }),
    });
  },

  async listMembers(
    institutionId: string,
    params?: ListMembersParams
  ): Promise<ListMembersResponse> {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set("page", String(params.page));
    if (params?.limit) searchParams.set("limit", String(params.limit));
    if (params?.status) searchParams.set("status", params.status);
    if (params?.membership_type) searchParams.set("membership_type", params.membership_type);
    if (params?.role) searchParams.set("role", params.role);
    if (params?.type) searchParams.set("type", params.type);
    if (params?.search) searchParams.set("search", params.search);

    const query = searchParams.toString();
    const url = `/institutions/${encodeURIComponent(institutionId)}/members${query ? `?${query}` : ""}`;
    const res = await apiRequest<ListMembersResponse>(url);
    if (!res.data) throw new Error(res.error || "Failed to list members");
    return res.data;
  },

  async updateMemberStatus(
    institutionId: string,
    memberId: string,
    status: "active" | "suspended" | "revoked",
    reason?: string
  ): Promise<void> {
    const url = `/institutions/${encodeURIComponent(institutionId)}/members/${encodeURIComponent(memberId)}/status`;
    const res = await apiRequest(url, {
      method: "PATCH",
      body: JSON.stringify({ status, reason: reason?.trim() || undefined }),
    });
    if (res.error) throw new Error(res.error);
  },

  async getMember(
    institutionId: string,
    memberId: string
  ): Promise<InstitutionMember> {
    const url = `/institutions/${encodeURIComponent(institutionId)}/members/${encodeURIComponent(memberId)}`;
    const res = await apiRequest<InstitutionMember>(url);
    if (!res.data) throw new Error(res.error || "Failed to retrieve member details");
    return res.data;
  },

  async assignMemberRole(
    institutionId: string,
    memberId: string,
    roleId: string
  ): Promise<InstitutionMember> {
    const url = `/institutions/${encodeURIComponent(institutionId)}/members/${encodeURIComponent(memberId)}/roles`;
    const res = await apiRequest<InstitutionMember>(url, {
      method: "PUT",
      body: JSON.stringify({ role_id: roleId }),
    });
    if (!res.data) throw new Error(res.error || "Failed to assign member role");
    return res.data;
  },
};
