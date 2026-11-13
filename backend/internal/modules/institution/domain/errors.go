package domain

import "errors"

var (
	ErrRepresentativeProfileRequired = errors.New("authenticated user must have an institution representative profile to register an institution")
	ErrInstitutionNotFound           = errors.New("institution not found")
	ErrInvalidInstitutionType        = errors.New("invalid or unsupported institution type")
	ErrInvalidInstitutionName        = errors.New("institution name is required and cannot exceed 255 characters")
	ErrSlugConflict                  = errors.New("an institution with this name or slug already exists")
	ErrInvalidContactEmail           = errors.New("contact email must be a valid email address and cannot exceed 255 characters")
	ErrInvalidContactPhone           = errors.New("contact phone number is required and cannot exceed 30 characters")
	ErrInvalidRegion                 = errors.New("region is required and cannot exceed 150 characters")
	ErrInvalidCity                   = errors.New("city is required and cannot exceed 150 characters")
	ErrInvalidAddress                = errors.New("address is required")

	// Verification submission errors
	ErrRepresentativeUnauthorized       = errors.New("representative is not authorized to submit verification requests for this institution")
	ErrInstitutionAlreadyVerified       = errors.New("institution verification is already approved")
	ErrActiveVerificationRequestExists  = errors.New("institution already has an active verification request")
	ErrMissingLegalInformation          = errors.New("legal name, registration number, and registration date are required")
	ErrMissingRegistrationCertificate   = errors.New("registration certificate document and issuing authority are required")
	ErrMissingOperationLicense          = errors.New("operation license document and issuing authority are required")
	ErrInvalidRegistrationDate          = errors.New("invalid registration date format")
	ErrFutureRegistrationDate           = errors.New("registration date cannot be in the future")
	ErrInvalidDates                     = errors.New("expiry date cannot be earlier than issue date")
	ErrUnsupportedDocumentFormat        = errors.New("unsupported document format, only PDF, JPEG, and PNG are allowed")
	ErrDocumentTooLarge                 = errors.New("uploaded file exceeds the allowed size limit")
	ErrEmptyDocumentFile                = errors.New("uploaded file cannot be empty")

	// Verification review errors
	ErrVerificationRequestNotFound          = errors.New("institution verification request not found")
	ErrVerificationDocumentNotFound         = errors.New("verification document not found")
	ErrInvalidReviewStatus                  = errors.New("invalid document review status, must be 'approved' or 'rejected'")
	ErrReviewNotesRequired                  = errors.New("review notes or rejection reason required")
	ErrIncompleteDocumentReview             = errors.New("all verification documents must be approved before approving the institution")
	ErrInvalidDecision                      = errors.New("invalid verification decision, must be 'approved', 'rejected', or 'requires_information'")
	ErrVerificationRequestAlreadyFinalized  = errors.New("verification request is already finalized")

	// Role and RBAC errors
	ErrInstitutionRoleNotFound             = errors.New("institution role not found")
	ErrInstitutionMembershipNotFound       = errors.New("institution membership not found")
	ErrInvalidMemberStatus                 = errors.New("invalid member status, must be 'active', 'suspended', or 'revoked'")
	ErrUnauthorizedInstitutionAccess       = errors.New("user does not have required permissions within this institution")
	ErrPermissionNotFound                  = errors.New("permission not found")
	ErrCannotRevokeAdminPermission         = errors.New("cannot remove core role-management permission from the institution representative role")
	ErrRoleInUse                           = errors.New("cannot delete role that is currently assigned to members")
	ErrCannotDeleteSystemRole              = errors.New("cannot delete standard system role")
	ErrPlatformRoleNotFound                = errors.New("platform role not found")
	ErrRoleNameRequired                    = errors.New("role name is required")

	// Invitation errors
	ErrInvitationNotFound          = errors.New("invitation not found")
	ErrInvitationExpired           = errors.New("invitation has expired")
	ErrInvitationAlreadyAccepted   = errors.New("invitation has already been accepted")
	ErrInvitationRevoked           = errors.New("invitation has been revoked")
	ErrInvitationEmailMismatch     = errors.New("authenticated user email does not match the invitation email")
	ErrDuplicateActiveInvitation   = errors.New("an active invitation already exists for this email address in this institution")
	ErrMemberAlreadyExists         = errors.New("a user with this email is already an active member of this institution")
	ErrInvalidInvitationEmail      = errors.New("valid educator email address is required")
	ErrInvalidMembershipType       = errors.New("membership type must be employee, contractor, or guest")
	ErrCannotInviteAsRepresentative = errors.New("educator cannot be assigned the institution representative role")
	ErrUnauthorizedToInvite        = errors.New("user does not have permission to invite educators to this institution")
)
