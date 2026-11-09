/**
 * Authentication and user profile types
 */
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

export interface InstitutionRepresentativeProfile {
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
  institution_representative_profile?: InstitutionRepresentativeProfile | null;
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
