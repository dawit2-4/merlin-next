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

  async getMyInstitution(): Promise<Institution> {
    const res = await apiRequest<Institution>("/institutions/me", {
      method: "GET",
    });
    return res.data!;
  },

  async getInstitutionById(id: string): Promise<Institution> {
    const res = await apiRequest<Institution>(`/institutions/${id}`, {
      method: "GET",
    });
    return res.data!;
  },
};
