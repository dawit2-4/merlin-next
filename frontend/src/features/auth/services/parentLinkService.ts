import { apiRequest, ApiError } from "@/lib/api";
import type { TranslationKey } from "@/i18n/en";

/**
 * Parent–learner linking.
 *
 * A learner generates a single-use linking code (valid 24h, stored
 * hashed on the backend) and a parent redeems it. All endpoints are
 * authenticated and resolve the caller's profile from the JWT — the
 * client never sends profile IDs for its own side. Parent views carry
 * name + progress only.
 */

export interface GeneratedLinkCode {
  code: string;
  expires_at: string;
}

export interface LinkedParent {
  parent_profile_id: string;
  display_name: string;
  relationship_type: string;
  linked_at: string;
}

export interface ChildCourseProgress {
  enrollment_id: string;
  course_id: string;
  course_title: string;
  status: string;
  progress: number;
  enrolled_at: string;
  completed_at?: string;
  certificate_number?: string;
  certificate_issued_at?: string;
}

export interface LinkedChild {
  learner_profile_id: string;
  first_name: string;
  last_name: string;
  relationship_type: string;
  linked_at: string;
  courses: ChildCourseProgress[];
  completed_courses: number;
  certificates: number;
}

export const RELATIONSHIP_TYPES = [
  "mother",
  "father",
  "guardian",
  "elder_sibling",
  "other",
] as const;

export type RelationshipType = (typeof RELATIONSHIP_TYPES)[number];

export function relationshipLabelKey(
  relationshipType: string,
): TranslationKey {
  switch (relationshipType) {
    case "mother":
      return "setup.relation.mother";
    case "father":
      return "setup.relation.father";
    case "elder_sibling":
      return "setup.relation.elderSibling";
    case "other":
      return "parentLink.relation.other";
    default:
      return "setup.relation.guardian";
  }
}

/**
 * Map a backend linking error to an honest, translated message. The
 * backend returns the domain error text; match it exactly and fall
 * back to a generic message rather than showing raw server text.
 */
export function parentLinkErrorKey(error: unknown): TranslationKey {
  const message = error instanceof Error ? error.message : "";
  switch (message) {
    case "linking code is invalid":
      return "parentLink.error.invalid";
    case "linking code has expired":
      return "parentLink.error.expired";
    case "linking code has already been used":
      return "parentLink.error.used";
    case "parent is already linked to this learner":
      return "parentLink.error.alreadyLinked";
    case "learner already has the maximum allowed number of parents/guardians (2)":
      return "parentLink.error.maxParents";
    case "a user cannot be their own parent/guardian":
      return "parentLink.error.selfLink";
    case "too many linking code attempts, please try again later":
      return "parentLink.error.rateLimited";
    case "parent profile not found":
      return "parentLink.error.noParentProfile";
    default:
      return "parentLink.error.generic";
  }
}

export function isMaxParentsError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.message ===
      "learner already has the maximum allowed number of parents/guardians (2)"
  );
}

export const parentLinkService = {
  async generateLinkCode(): Promise<GeneratedLinkCode> {
    const res = await apiRequest<GeneratedLinkCode>(
      "/auth/profiles/learner/me/link-code",
      { method: "POST" },
    );
    return res.data!;
  },

  async listMyParents(): Promise<LinkedParent[]> {
    const res = await apiRequest<LinkedParent[]>(
      "/auth/profiles/learner/me/parents",
    );
    return res.data ?? [];
  },

  async unlinkParent(parentProfileId: string): Promise<void> {
    await apiRequest(
      `/auth/profiles/learner/me/parents/${encodeURIComponent(parentProfileId)}`,
      { method: "DELETE" },
    );
  },

  async redeemLinkCode(
    code: string,
    relationshipType: RelationshipType,
  ): Promise<LinkedChild> {
    const res = await apiRequest<LinkedChild>(
      "/auth/profiles/parent/me/redeem-link-code",
      {
        method: "POST",
        body: JSON.stringify({
          code: code.trim(),
          relationship_type: relationshipType,
        }),
      },
    );
    return res.data!;
  },

  async listMyChildren(): Promise<LinkedChild[]> {
    const res = await apiRequest<LinkedChild[]>(
      "/auth/profiles/parent/me/children",
    );
    return res.data ?? [];
  },

  async unlinkChild(learnerProfileId: string): Promise<void> {
    await apiRequest(
      `/auth/profiles/parent/me/children/${encodeURIComponent(learnerProfileId)}`,
      { method: "DELETE" },
    );
  },
};
