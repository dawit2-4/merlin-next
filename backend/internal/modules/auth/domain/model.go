package domain

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// User represents the core identity and authentication entity.
type User struct {
	ID                  uuid.UUID      `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	Email               string         `gorm:"type:varchar(255);uniqueIndex;not null" json:"email"`
	PasswordHash        string         `gorm:"type:varchar(255);not null" json:"-"`
	PhoneNumber         *string        `gorm:"type:varchar(32);uniqueIndex" json:"phone_number,omitempty"`
	EmailVerified       bool           `gorm:"default:false;not null" json:"email_verified"`
	EmailVerifiedAt     *time.Time     `gorm:"type:timestamptz" json:"email_verified_at,omitempty"`
	PhoneVerified       bool           `gorm:"default:false;not null" json:"phone_verified"`
	PhoneVerifiedAt     *time.Time     `gorm:"type:timestamptz" json:"phone_verified_at,omitempty"`
	FailedLoginAttempts int            `gorm:"column:failed_login_attempts;default:0;not null" json:"failed_login_attempts"`
	LockedUntil         *time.Time     `gorm:"column:locked_until;type:timestamptz" json:"locked_until,omitempty"`
	CreatedAt           time.Time      `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt           time.Time      `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`
	DeletedAt           gorm.DeletedAt `gorm:"index" json:"-"`

	// 1-to-1 relationships to each profile type (a user may hold any combination of profiles)
	LearnerProfile                   *LearnerProfile                   `gorm:"foreignKey:UserID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE" json:"learner_profile,omitempty"`
	EducatorProfile                  *EducatorProfile                  `gorm:"foreignKey:UserID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE" json:"educator_profile,omitempty"`
	ParentProfile                    *ParentProfile                    `gorm:"foreignKey:UserID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE" json:"parent_profile,omitempty"`
	InstitutionRepresentativeProfile *InstitutionRepresentativeProfile `gorm:"foreignKey:UserID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE" json:"institution_representative_profile,omitempty"`
}

// LearnerProfile represents the profile for student/learner users.
type LearnerProfile struct {
	ID                       uuid.UUID      `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	UserID                   uuid.UUID      `gorm:"type:uuid;uniqueIndex;not null" json:"user_id"`
	FirstName                string         `gorm:"type:varchar(100);not null" json:"first_name"`
	LastName                 string         `gorm:"type:varchar(100);not null" json:"last_name"`
	GradeLevel               string         `gorm:"type:varchar(50);not null" json:"grade_level"`
	GradeLevelVerified       bool           `gorm:"default:false;not null" json:"grade_level_verified"`
	GradeLevelVerifiedAt     *time.Time     `gorm:"type:timestamptz" json:"grade_level_verified_at,omitempty"`
	DateOfBirth              time.Time      `gorm:"type:date;not null" json:"date_of_birth"`
	Status                   string         `gorm:"type:varchar(50);default:'active';not null" json:"status"`
	VerificationDocumentURL  string         `gorm:"type:varchar(500)" json:"verification_document_url,omitempty"`
	VerificationDocumentName string         `gorm:"type:varchar(255)" json:"verification_document_name,omitempty"`
	VerificationDocumentType string         `gorm:"type:varchar(100)" json:"verification_document_type,omitempty"`
	VerificationStatus       string         `gorm:"type:varchar(50);default:'pending';not null" json:"verification_status"`
	VerificationNotes        string         `gorm:"type:text" json:"verification_notes,omitempty"`
	CreatedAt                time.Time      `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt                time.Time      `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`
	DeletedAt                gorm.DeletedAt `gorm:"index" json:"-"`

	// 2-to-many relationship: A Learner can have at most 2 ParentProfiles
	Parents []ParentProfile `gorm:"many2many:learner_parents;foreignKey:ID;joinForeignKey:LearnerProfileID;References:ID;joinReferences:ParentProfileID" json:"parents,omitempty"`
}

// EducatorProfile represents the profile for educators and instructors.
type EducatorProfile struct {
	ID                   uuid.UUID      `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	UserID               uuid.UUID      `gorm:"type:uuid;uniqueIndex;not null" json:"user_id"`
	Bio                  string         `gorm:"type:text" json:"bio"`
	DisplayName          string         `gorm:"type:varchar(100);not null" json:"display_name"`
	Headline             string         `gorm:"type:varchar(255)" json:"headline"`
	QualificationSummary string         `gorm:"type:text" json:"qualification_summary"`
	YearsOfExperience    int            `gorm:"default:0;not null" json:"years_of_experience"`
	AccountStatus        string         `gorm:"type:varchar(50);default:'pending';not null" json:"account_status"`
	VerificationStatus   string         `gorm:"type:varchar(50);default:'unverified';not null" json:"verification_status"`
	CreatedAt            time.Time      `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt            time.Time      `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`
	DeletedAt            gorm.DeletedAt `gorm:"index" json:"-"`
}

// ParentProfile represents the profile for parents and guardians.
type ParentProfile struct {
	ID        uuid.UUID      `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	UserID    uuid.UUID      `gorm:"type:uuid;uniqueIndex;not null" json:"user_id"`
	Status    string         `gorm:"type:varchar(50);default:'active';not null" json:"status"`
	CreatedAt time.Time      `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt time.Time      `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"`

	// 2-to-many relationship: A Parent can have many Student/Learner profiles
	Learners []LearnerProfile `gorm:"many2many:learner_parents;foreignKey:ID;joinForeignKey:ParentProfileID;References:ID;joinReferences:LearnerProfileID" json:"learners,omitempty"`
}

// InstitutionRepresentativeProfile represents the profile for institution representatives/administrators.
type InstitutionRepresentativeProfile struct {
	ID        uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	UserID    uuid.UUID `gorm:"type:uuid;uniqueIndex;not null" json:"user_id"`
	CreatedAt time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`

	// Relationship
	User *User `gorm:"foreignKey:UserID;references:ID" json:"user,omitempty"`
}

// TableName explicitly specifies the table name for InstitutionRepresentativeProfile.
func (InstitutionRepresentativeProfile) TableName() string {
	return "institution_representative_profiles"
}

// LearnerParent represents the junction entity connecting LearnerProfiles to ParentProfiles.
type LearnerParent struct {
	LearnerProfileID uuid.UUID `gorm:"type:uuid;primaryKey" json:"learner_profile_id"`
	ParentProfileID  uuid.UUID `gorm:"type:uuid;primaryKey" json:"parent_profile_id"`
	RelationshipType string    `gorm:"type:varchar(50);default:'guardian';not null" json:"relationship_type"`
	CreatedAt        time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
}

// TableName explicitly specifies the table name for the LearnerParent junction.
func (LearnerParent) TableName() string {
	return "learner_parents"
}

// EmailVerificationToken represents a verification code for email confirmation.
type EmailVerificationToken struct {
	ID        uuid.UUID  `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	UserID    uuid.UUID  `gorm:"type:uuid;not null;index" json:"user_id"`
	Email     string     `gorm:"type:varchar(255);not null;index" json:"email"`
	Code      string     `gorm:"type:varchar(10);not null;index" json:"code"`
	ExpiresAt time.Time  `gorm:"type:timestamptz;not null" json:"expires_at"`
	UsedAt    *time.Time `gorm:"type:timestamptz" json:"used_at,omitempty"`
	CreatedAt time.Time  `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
}

// ParentLinkCode is a single-use code a learner generates so a parent can
// link to them. Only the SHA-256 hash of the code is stored; the plaintext
// code is shown to the learner once at generation time and never persisted.
type ParentLinkCode struct {
	ID                    uuid.UUID  `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	LearnerProfileID      uuid.UUID  `gorm:"type:uuid;not null;index" json:"learner_profile_id"`
	CodeHash              string     `gorm:"type:varchar(64);uniqueIndex;not null" json:"-"`
	ExpiresAt             time.Time  `gorm:"type:timestamptz;not null" json:"expires_at"`
	UsedAt                *time.Time `gorm:"type:timestamptz" json:"used_at,omitempty"`
	UsedByParentProfileID *uuid.UUID `gorm:"type:uuid" json:"used_by_parent_profile_id,omitempty"`
	CreatedAt             time.Time  `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
}

// TableName explicitly specifies the table name for ParentLinkCode.
func (ParentLinkCode) TableName() string {
	return "parent_link_codes"
}

// LinkedParent is one parent linked to a learner, as shown to the learner.
// DisplayName comes from users.full_name and may be empty (parent profiles
// carry no name of their own); no email or other contact detail is exposed.
type LinkedParent struct {
	ParentProfileID  uuid.UUID `json:"parent_profile_id"`
	DisplayName      string    `json:"display_name"`
	RelationshipType string    `json:"relationship_type"`
	LinkedAt         time.Time `json:"linked_at"`
}

// ChildCourseProgress is one enrollment of a linked learner, as shown to a
// linked parent. Progress is the persisted percentage maintained by the
// course module's recalculateEnrollmentProgress.
type ChildCourseProgress struct {
	EnrollmentID        uuid.UUID  `json:"enrollment_id"`
	CourseID            uuid.UUID  `json:"course_id"`
	CourseTitle         string     `json:"course_title"`
	Status              string     `json:"status"`
	Progress            int        `json:"progress"`
	EnrolledAt          time.Time  `json:"enrolled_at"`
	CompletedAt         *time.Time `json:"completed_at,omitempty"`
	CertificateNumber   string     `json:"certificate_number,omitempty"`
	CertificateIssuedAt *time.Time `json:"certificate_issued_at,omitempty"`
}

// LinkedChild is one learner linked to a parent, with read-only progress.
// Privacy: name and progress only — never the learner's email, date of
// birth, grade level, or credentials. LearnerUserID is internal (enrollments
// are keyed by user ID) and is never serialized.
type LinkedChild struct {
	LearnerProfileID uuid.UUID             `json:"learner_profile_id"`
	FirstName        string                `json:"first_name"`
	LastName         string                `json:"last_name"`
	RelationshipType string                `json:"relationship_type"`
	LinkedAt         time.Time             `json:"linked_at"`
	Courses          []ChildCourseProgress `json:"courses"`
	CompletedCourses int                   `json:"completed_courses"`
	Certificates     int                   `json:"certificates"`

	LearnerUserID uuid.UUID `gorm:"-" json:"-"`
}
