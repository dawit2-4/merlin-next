import { apiRequest } from "@/lib/api";

export interface LearnerProfile {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  grade_level: string;
  date_of_birth: string;
  grade_level_verified?: boolean;
  grade_level_verified_at?: string;
  status?: string;
  verification_document_url?: string;
  verification_document_name?: string;
  verification_document_type?: string;
  verification_status?: "pending" | "approved" | "rejected";
  verification_notes?: string;
  created_at?: string;
  updated_at?: string;
}

export interface EducatorProfile {
  id: string;
  user_id: string;
  display_name: string;
  headline?: string;
  bio?: string;
  qualification_summary?: string;
  years_of_experience: number;
}

export interface ParentProfile {
  id: string;
  user_id: string;
}

export interface User {
  id: string;
  email: string;
  phone_number?: string;
  email_verified: boolean;
  phone_verified: boolean;
  created_at: string;
  updated_at: string;
  learner_profile?: LearnerProfile | null;
  educator_profile?: EducatorProfile | null;
  parent_profile?: ParentProfile | null;
  institution_representative_profile?: {
    id: string;
    user_id: string;
    created_at?: string;
    updated_at?: string;
  } | null;
}

export interface LoginResult {
  user: User;
  access_token: string;
  token_type: string;
  expires_in: number;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  phone_number?: string;
}

export interface VerifyEmailPayload {
  email: string;
  code: string;
}

export interface CreateLearnerProfilePayload {
  first_name: string;
  last_name: string;
  grade_level: string;
  date_of_birth: string;
  interests?: string[];
  verification_document_url?: string;
  verification_document_name?: string;
  verification_document_type?: string;
}

export interface CreateEducatorProfilePayload {
  display_name: string;
  headline?: string;
  bio?: string;
  qualification_summary?: string;
  years_of_experience: number;
}

export const authService = {
  async login(payload: LoginPayload): Promise<LoginResult> {
    const res = await apiRequest<LoginResult>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    if (res.data?.access_token) {
      if (typeof window !== "undefined") {
        const rememberPref = localStorage.getItem("adadinext_remember_me");
        if (rememberPref !== "false" && payload.email) {
          localStorage.setItem("adadinext_remembered_email", payload.email.trim().toLowerCase());
          localStorage.setItem("adadinext_remember_me", "true");
        }

        // Clear previous user's temporary keys to avoid cross-user state leaks
        localStorage.removeItem("adadinext_has_student_profile");
        localStorage.removeItem("adadinext_has_parent_profile");
        localStorage.removeItem("adadinext_has_educator_profile");
        localStorage.removeItem("adadinext_educator_name");
        localStorage.removeItem("adadinext_parent_name");
        localStorage.removeItem("adadinext_student_name");
        localStorage.removeItem("adadinext_student_grade");
        localStorage.removeItem("adadinext_created_profiles");
        localStorage.removeItem("adadinext_active_role");
        localStorage.removeItem("adadinext_admin_token");
        localStorage.removeItem("adadinext_admin_user");
      }

      localStorage.setItem("adadinext_token", res.data.access_token);
      localStorage.setItem("adadinext_user", JSON.stringify(res.data.user));
    }

    return res.data!;
  },

  async register(payload: RegisterPayload): Promise<User> {
    const res = await apiRequest<User>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data!;
  },

  async verifyEmail(payload: VerifyEmailPayload): Promise<User> {
    const res = await apiRequest<User>("/auth/verify-email", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    if (typeof window !== "undefined") {
      localStorage.setItem("adadinext_email_verified", "true");
      if (res.data) {
        localStorage.setItem("adadinext_user", JSON.stringify(res.data));
      }
    }
    return res.data!;
  },

  async resendVerification(email: string): Promise<void> {
    await apiRequest("/auth/resend-verification", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },

  async uploadDocument(
    file: File
  ): Promise<{ file_url: string; file_name: string; file_size: number }> {
    const formData = new FormData();
    formData.append("file", file);
    const res = await apiRequest<{ file_url: string; file_name: string; file_size: number }>("/auth/upload", {
      method: "POST",
      body: formData,
    });
    return res.data!;
  },

  async createLearnerProfile(
    userId: string,
    payload: CreateLearnerProfilePayload
  ): Promise<LearnerProfile> {
    const res = await apiRequest<LearnerProfile>(`/auth/profiles/learner/${userId}`, {
      method: "POST",
      body: JSON.stringify({
        first_name: payload.first_name,
        last_name: payload.last_name,
        grade_level: payload.grade_level,
        date_of_birth: payload.date_of_birth,
        verification_document_url: payload.verification_document_url,
        verification_document_name: payload.verification_document_name,
        verification_document_type: payload.verification_document_type,
      }),
    });

    // Store interests locally if provided
    if (payload.interests && typeof window !== "undefined") {
      localStorage.setItem("adadinext_student_interests", JSON.stringify(payload.interests));
    }

    // Refresh stored user with new profile
    const stored = this.getStoredSession();
    if (stored.user) {
      stored.user.learner_profile = res.data;
      localStorage.setItem("adadinext_user", JSON.stringify(stored.user));
    }

    return res.data!;
  },

  async createEducatorProfile(
    userId: string,
    payload: CreateEducatorProfilePayload
  ): Promise<EducatorProfile> {
    const res = await apiRequest<EducatorProfile>(`/auth/profiles/educator/${userId}`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data!;
  },

  async createParentProfile(userId: string): Promise<ParentProfile> {
    const res = await apiRequest<ParentProfile>(`/auth/profiles/parent/${userId}`, {
      method: "POST",
    });
    return res.data!;
  },

  /**
   * Edit the signed-in learner's own profile (name, grade level).
   * Owner-only on the backend via the JWT; email and date of birth are
   * not editable through this endpoint.
   */
  async updateLearnerProfile(payload: {
    first_name?: string;
    last_name?: string;
    grade_level?: string;
  }): Promise<LearnerProfile> {
    const res = await apiRequest<LearnerProfile>("/auth/profiles/learner/me", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    // Keep the stored session's learner profile in sync, mirroring
    // createLearnerProfile.
    const stored = this.getStoredSession();
    if (stored.user && res.data) {
      stored.user.learner_profile = res.data;
      localStorage.setItem("adadinext_user", JSON.stringify(stored.user));
    }
    return res.data!;
  },

  async getUser(id: string): Promise<User> {
    const res = await apiRequest<User>(`/auth/users/${id}`, {
      method: "GET",
    });
    // Only the signed-in user's own record may refresh the stored
    // session — fetching anyone else must never overwrite it.
    const stored = this.getStoredSession();
    if (res.data && stored.user && stored.user.id === id) {
      localStorage.setItem("adadinext_user", JSON.stringify(res.data));
    }
    return res.data!;
  },

  async checkLockoutStatus(email: string): Promise<{ locked: boolean }> {
    const res = await apiRequest<{ locked: boolean }>(
      `/auth/lockout-status?email=${encodeURIComponent(email)}`
    );
    return res.data || { locked: false };
  },

  logout(): void {
    if (typeof window !== "undefined") {
      const rememberPref = localStorage.getItem("adadinext_remember_me");
      if (rememberPref !== "false") {
        let emailToRemember = localStorage.getItem("adadinext_remembered_email");
        if (!emailToRemember) {
          const userStr = localStorage.getItem("adadinext_user");
          if (userStr) {
            try {
              const u = JSON.parse(userStr);
              if (u?.email) {
                emailToRemember = u.email.trim().toLowerCase();
              }
            } catch {
              // silent fallback
            }
          }
        }
        if (emailToRemember) {
          localStorage.setItem("adadinext_remembered_email", emailToRemember.trim().toLowerCase());
          localStorage.setItem("adadinext_remember_me", "true");
        }
      } else {
        localStorage.removeItem("adadinext_remembered_email");
      }

      localStorage.removeItem("adadinext_token");
      localStorage.removeItem("adadinext_user");
      localStorage.removeItem("adadinext_student_interests");
      localStorage.removeItem("adadinext_active_role");
      localStorage.removeItem("adadinext_pending_email");
      localStorage.removeItem("adadinext_email_verified");
      localStorage.removeItem("adadinext_step_1_completed");
      localStorage.removeItem("adadinext_step_2_completed");
      localStorage.removeItem("adadinext_step_3_completed");
      localStorage.removeItem("adadinext_step_4_completed");
      localStorage.removeItem("adadinext_profile_completed");
      localStorage.removeItem("adadinext_selected_role");
      localStorage.removeItem("adadinext_has_student_profile");
      localStorage.removeItem("adadinext_has_parent_profile");
      localStorage.removeItem("adadinext_has_educator_profile");
      localStorage.removeItem("adadinext_student_name");
      localStorage.removeItem("adadinext_student_grade");
      localStorage.removeItem("adadinext_parent_name");
      localStorage.removeItem("adadinext_educator_name");
      localStorage.removeItem("adadinext_created_profiles");
      localStorage.removeItem("adadinext_institution_id");
      localStorage.removeItem("adadinext_inst_onboarding_draft");
      localStorage.removeItem("adadinext_has_institution_profile");
      localStorage.removeItem("adadinext_representative_name");
      localStorage.removeItem("adadinext_admin_token");
      localStorage.removeItem("adadinext_admin_user");
    }
  },

  getStoredSession(): { user: User | null; token: string | null } {
    if (typeof window === "undefined") {
      return { user: null, token: null };
    }
    const token = localStorage.getItem("adadinext_token");
    const userStr = localStorage.getItem("adadinext_user");
    try {
      const user = userStr ? JSON.parse(userStr) : null;
      return { user, token };
    } catch {
      return { user: null, token: null };
    }
  },
};
