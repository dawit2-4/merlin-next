// Export institution service types and functions (for representative onboarding, verification)
export {
  institutionService,
  type InstitutionProfile,
  type InstitutionRepresentativeProfile,
  type VerificationDocument,
  type VerificationRequest,
  type Institution,
  type RegisterInstitutionPayload,
  type InstitutionPermission,
  type InstitutionRole,
  type InstitutionMember,
  type ListMembersParams,
  type ListMembersResponse,
  type InstitutionEducatorInvitation,
  type CreateInvitationPayload,
  type InvitationValidationData,
  type ListInvitationsParams,
  type ListInvitationsResponse,
} from "./institutionService";

// Export institution portal service types and functions (for portal dashboard)
export {
  institutionPortalService,
  type InstitutionProfileResponse,
  type InstitutionMemberResponse,
  type ListMembersResponse as PortalListMembersResponse,
  type InstitutionRoleResponse,
  type InstitutionPermissionResponse,
  type InstitutionInvitationResponse,
  type ListInvitationsResponse as PortalListInvitationsResponse,
  type ListMembersParams as PortalListMembersParams,
  type ListInvitationsParams as PortalListInvitationsParams,
} from "./institutionPortalService";

// Export institution onboarding modal
export * from "../components/InstitutionOnboardingModal";