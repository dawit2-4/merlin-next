package domain

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// Course status constants.
const (
	CourseStatusDraft                   = "draft"
	CourseStatusPublished               = "published"
	CourseStatusArchived                = "archived"
	CourseStatusPendingReview           = "pending_review"
	CourseStatusRevisionRequired        = "revision_required"
	CourseStatusRejected                = "rejected"
	CourseStatusInstitutionPendingReview = "inst_pending_review"
)

// Course access type constants.
const (
	CourseAccessTypeFree    = "free"
	CourseAccessTypePremium = "premium"
)

// Course level constants.
const (
	CourseLevelBeginner    = "beginner"
	CourseLevelIntermediate = "intermediate"
	CourseLevelAdvanced     = "advanced"
)

// Enrollment status constants.
const (
	EnrollmentStatusActive    = "active"
	EnrollmentStatusCompleted = "completed"
	EnrollmentStatusCancelled = "cancelled"
	EnrollmentStatusRefunded  = "refunded"
	// EnrollmentStatusWithdrawn: the learner explicitly withdrew (P4), or
	// the 000026 migration withdrew a duplicate active enrollment.
	// Withdrawn (like completed) frees the single-active-enrollment slot.
	EnrollmentStatusWithdrawn = "withdrawn"
)

// Provider type constants (P1). Independent educators own Skills &
// Interests courses without an institution; institution courses keep
// institution_id and the institution-review step.
const (
	ProviderTypeInstitution = "institution"
	ProviderTypeIndependent = "independent"
)

// Skills & Interests stage constants (handoff §4.2).
const (
	SkillsStage1 = "stage-1" // Ages 0–8
	SkillsStage2 = "stage-2" // Ages 9–16
	SkillsStage3 = "stage-3" // Ages 17–24
	SkillsStage4 = "stage-4" // Ages 25+
)

// Course version status constants (P3). Published versions are immutable.
const (
	VersionStatusDraft            = "draft"
	VersionStatusPendingReview    = "pending_review"
	VersionStatusRevisionRequired = "revision_required"
	VersionStatusRejected         = "rejected"
	VersionStatusPublished        = "published"
	VersionStatusArchived         = "archived"
)

// Upload status constants (P2).
const (
	UploadStatusPending   = "pending"
	UploadStatusConfirmed = "confirmed"
	UploadStatusFailed    = "failed"
	UploadStatusOrphaned  = "orphaned"
)

// Storage driver constants (P2).
const (
	StorageDriverLocal = "local"
	StorageDriverS3    = "s3"
)

// CourseCategory represents a global course category (not institution-specific).
type CourseCategory struct {
	ID          uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	Name        string    `gorm:"type:varchar(255);not null" json:"name"`
	Slug        string    `gorm:"type:varchar(255);uniqueIndex;not null" json:"slug"`
	Description string    `gorm:"type:text" json:"description,omitempty"`
	Color       string    `gorm:"type:varchar(50)" json:"color,omitempty"`
	CreatedAt   time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt   time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`
	DeletedAt   gorm.DeletedAt `gorm:"index" json:"-"`
}

// TableName returns the table name for CourseCategory.
func (CourseCategory) TableName() string {
	return "course_categories"
}

// Course represents a learning course owned by an institution and taught by an educator.
type Course struct {
	ID               uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	Title            string    `gorm:"type:varchar(255);not null" json:"title"`
	Slug             string    `gorm:"type:varchar(255);not null" json:"slug"`
	Description      string    `gorm:"type:text;not null" json:"description"`
	ShortDescription string    `gorm:"type:text" json:"short_description,omitempty"`
	CategoryID       *uuid.UUID `gorm:"type:uuid;index" json:"category_id,omitempty"`
	// InstitutionID is nullable (000023): independent educators have none.
	// Institution courses must still have one (enforced by the DB check
	// chk_courses_provider_institution and by CreateCourse validation).
	InstitutionID    *uuid.UUID `gorm:"type:uuid;index" json:"institution_id,omitempty"`
	EducatorID       uuid.UUID `gorm:"type:uuid;not null;index" json:"educator_id"`
	// P1: provider type, Skills stage, learning objectives (<=8), cover
	// image ("thumbnail") stored in the object store (P2).
	ProviderType       string   `gorm:"type:varchar(20);not null;default:'institution'" json:"provider_type"`
	SkillsStage        string   `gorm:"type:varchar(20)" json:"skills_stage,omitempty"`
	LearningObjectives []string `gorm:"type:jsonb;serializer:json" json:"learning_objectives,omitempty"`
	// Storage metadata is server-side only: the key/driver/checksum must
	// never reach a payload (the cover is served through the authorized
	// GET /courses/:id/cover endpoint, never a public object URL).
	ThumbnailStorageKey    string `gorm:"type:varchar(500)" json:"-"`
	ThumbnailStorageDriver string `gorm:"type:varchar(20)" json:"-"`
	ThumbnailChecksum      string `gorm:"type:varchar(64)" json:"-"`
	ThumbnailFileType      string `gorm:"type:varchar(100)" json:"thumbnail_file_type,omitempty"`
	ThumbnailFileSize      int64  `gorm:"type:bigint;not null;default:0" json:"thumbnail_file_size,omitempty"`
	ThumbnailUploadStatus  string `gorm:"type:varchar(20);not null;default:'confirmed'" json:"thumbnail_upload_status,omitempty"`
	// ThumbnailURL is the cover-serving endpoint path for this course,
	// populated by the service layer when an uploaded cover exists and
	// left empty otherwise (the frontend then falls back to its AI cover
	// art, then a tint placeholder). Computed, not a column: read-only
	// (`->`) like EducatorName below, never `gorm:"-"`.
	ThumbnailURL string `gorm:"->;-:migration" json:"thumbnail_url,omitempty"`
	// P3: pointers to the current (editable draft) and published versions.
	CurrentVersionID   *uuid.UUID `gorm:"type:uuid;index" json:"current_version_id,omitempty"`
	PublishedVersionID *uuid.UUID `gorm:"type:uuid;index" json:"published_version_id,omitempty"`
	// Populated via joins/subquery, not stored in DB. These must be
	// read-only (`->`), NOT `gorm:"-"`: Scan only assigns selected
	// columns to Readable fields with a matching DBName, and `gorm:"-"`
	// makes a field non-readable with no DBName, so the selected values
	// are silently discarded (students_count always serialized as 0).
	// `-:migration` keeps AutoMigrate from trying to create columns that
	// do not exist; read-only keeps Create/Save from writing them.
	EducatorName    string `gorm:"->;-:migration" json:"educator_name,omitempty"`
	InstitutionName string `gorm:"->;-:migration" json:"institution_name,omitempty"`
	// StudentsCount is the number of active + completed enrollments,
	// populated by a subquery in GetCourseByID/GetCourseBySlug only
	// (list queries leave it 0). Withdrawn enrollments do not count.
	StudentsCount  int64          `gorm:"->;-:migration" json:"students_count"`
	Price            *float64  `gorm:"type:decimal(12,2)" json:"price,omitempty"`
	Currency         string    `gorm:"type:varchar(3);not null;default:'USD'" json:"currency"`
	Status           string    `gorm:"type:varchar(30);not null;default:'draft';index" json:"status"`
	Level            string    `gorm:"type:varchar(20);not null;default:'beginner'" json:"level"`
	AccessType       string    `gorm:"type:varchar(20);not null;default:'free';index" json:"access_type"`
	ReviewedBy       *uuid.UUID `gorm:"type:uuid;index" json:"reviewed_by,omitempty"`
	ReviewedAt       *time.Time `gorm:"type:timestamptz" json:"reviewed_at,omitempty"`
	ReviewDecision   string    `gorm:"type:varchar(30)" json:"review_decision,omitempty"`
	ReviewFeedback   string    `gorm:"type:text" json:"review_feedback,omitempty"`
	CreatedAt        time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt        time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`
	DeletedAt        gorm.DeletedAt `gorm:"index" json:"-"`
}

// TableName returns the table name for Course.
func (Course) TableName() string {
	return "courses"
}

// InstitutionIDValue returns the institution ID or uuid.Nil for independent
// courses (whose institution_id is NULL). Use it wherever the old
// non-nullable InstitutionID field was passed to a uuid.UUID parameter.
func (c *Course) InstitutionIDValue() uuid.UUID {
	if c == nil || c.InstitutionID == nil {
		return uuid.Nil
	}
	return *c.InstitutionID
}

// IsIndependent reports whether the course is owned by an independent educator.
func (c *Course) IsIndependent() bool {
	return c != nil && c.ProviderType == ProviderTypeIndependent
}

// CourseModule represents a module within a course.
type CourseModule struct {
	ID          uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	CourseID    uuid.UUID `gorm:"type:uuid;not null;index" json:"course_id"`
	Title       string    `gorm:"type:varchar(255);not null" json:"title"`
	Description string    `gorm:"type:text" json:"description,omitempty"`
	OrderIndex  int       `gorm:"type:integer;not null;default:0" json:"order_index"`
	CreatedAt   time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt   time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`
	DeletedAt   gorm.DeletedAt `gorm:"index" json:"-"`
}

// TableName returns the table name for CourseModule.
func (CourseModule) TableName() string {
	return "course_modules"
}

// Lesson represents a lesson within a course module.
type Lesson struct {
	ID          uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	ModuleID    uuid.UUID `gorm:"type:uuid;not null;index" json:"module_id"`
	Title       string    `gorm:"type:varchar(255);not null" json:"title"`
	Content     string    `gorm:"type:text" json:"content,omitempty"`
	VideoURL    string    `gorm:"type:varchar(500)" json:"video_url,omitempty"`
	DurationMin int       `gorm:"type:integer;not null;default:0" json:"duration_min"`
	OrderIndex  int       `gorm:"type:integer;not null;default:0" json:"order_index"`
	IsPreview   bool      `gorm:"type:boolean;not null;default:false;index" json:"is_preview"`
	CreatedAt   time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt   time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`
	DeletedAt   gorm.DeletedAt `gorm:"index" json:"-"`
}

// TableName returns the table name for Lesson.
func (Lesson) TableName() string {
	return "lessons"
}

// Enrollment links a learner to a course. No CertificateID column.
type Enrollment struct {
	ID          uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	CourseID    uuid.UUID `gorm:"type:uuid;not null;index" json:"course_id"`
	LearnerID   uuid.UUID `gorm:"type:uuid;not null;index" json:"learner_id"`
	Status      string    `gorm:"type:varchar(20);not null;default:'active';index" json:"status"`
	EnrolledAt  time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"enrolled_at"`
	CompletedAt *time.Time `gorm:"type:timestamptz" json:"completed_at,omitempty"`
	Progress    int       `gorm:"type:integer;not null;default:0" json:"progress"`
	Grade       string    `gorm:"type:varchar(10)" json:"grade,omitempty"`
	// P3: the version the learner enrolled in. Set once at enrollment
	// (to the course's published version) and never changed afterwards,
	// so later versions never move existing learners.
	CourseVersionID *uuid.UUID `gorm:"type:uuid;index" json:"course_version_id,omitempty"`
	// P4: reason for a withdrawal — learner-initiated ("learner withdrew")
	// or the 000026 migration cleanup reason for duplicate actives.
	WithdrawalReason string `gorm:"type:text" json:"withdrawal_reason,omitempty"`
	CreatedAt   time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt   time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`
	DeletedAt   gorm.DeletedAt `gorm:"index" json:"-"`
}

// TableName returns the table name for Enrollment.
func (Enrollment) TableName() string {
	return "enrollments"
}

// CourseStudent is one enrolled learner of a course, as shown to the
// course owner (educator or institution representative) on the manage
// page. It deliberately carries no email or phone: there is no precedent
// in the platform for exposing a learner's contact details to an
// educator, so only the display name and enrollment facts are returned.
// Progress is the persisted percentage (0-100) maintained by
// recalculateEnrollmentProgress.
type CourseStudent struct {
	EnrollmentID uuid.UUID  `json:"enrollment_id"`
	LearnerID    uuid.UUID  `json:"learner_id"`
	LearnerName  string     `json:"learner_name"`
	Status       string     `json:"status"`
	EnrolledAt   time.Time  `json:"enrolled_at"`
	CompletedAt  *time.Time `json:"completed_at,omitempty"`
	Progress     int        `json:"progress"`
}

// EnrollmentProgressSummary is one enrollment of the signed-in learner
// with its course title and lesson counts, for the learner's My Progress
// page. CompletedLessons/TotalLessons use the same version-pinned
// denominator as recalculateEnrollmentProgress, so the counts and the
// persisted Progress percent always agree.
type EnrollmentProgressSummary struct {
	EnrollmentID     uuid.UUID  `json:"enrollment_id"`
	CourseID         uuid.UUID  `json:"course_id"`
	CourseTitle      string     `json:"course_title"`
	Status           string     `json:"status"`
	EnrolledAt       time.Time  `json:"enrolled_at"`
	CompletedAt      *time.Time `json:"completed_at,omitempty"`
	Progress         int        `json:"progress"`
	CompletedLessons int        `json:"completed_lessons"`
	TotalLessons     int        `json:"total_lessons"`
}

// LessonProgress tracks lesson completion per enrollment. Source of truth for enrollment progress.
type LessonProgress struct {
	ID          uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	EnrollmentID uuid.UUID `gorm:"type:uuid;not null;index" json:"enrollment_id"`
	LessonID    uuid.UUID `gorm:"type:uuid;not null;index" json:"lesson_id"`
	IsCompleted bool      `gorm:"type:boolean;not null;default:false" json:"is_completed"`
	CompletedAt *time.Time `gorm:"type:timestamptz" json:"completed_at,omitempty"`
	CreatedAt   time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt   time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`
	DeletedAt   gorm.DeletedAt `gorm:"index" json:"-"`
}

// TableName returns the table name for LessonProgress.
func (LessonProgress) TableName() string {
	return "lesson_progress"
}

// CourseCertificate represents a certificate issued for a completed enrollment.
type CourseCertificate struct {
	ID               uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	EnrollmentID     uuid.UUID `gorm:"type:uuid;not null;uniqueIndex;index" json:"enrollment_id"`
	CertificateURL   string    `gorm:"type:varchar(500);not null" json:"certificate_url"`
	CertificateNumber string   `gorm:"type:varchar(100);not null;uniqueIndex" json:"certificate_number"`
	IssuedAt         time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"issued_at"`
	CreatedAt        time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt        time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`
	DeletedAt        gorm.DeletedAt `gorm:"index" json:"-"`
}

// TableName returns the table name for CourseCertificate.
func (CourseCertificate) TableName() string {
	return "course_certificates"
}

// CourseReview represents a learner's review of a course.
type CourseReview struct {
	ID        uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	CourseID  uuid.UUID `gorm:"type:uuid;not null;index" json:"course_id"`
	UserID    uuid.UUID `gorm:"type:uuid;not null;index" json:"user_id"`
	Rating    int       `gorm:"type:integer;not null" json:"rating"`
	Title     string    `gorm:"type:varchar(255)" json:"title,omitempty"`
	Comment   string    `gorm:"type:text" json:"comment,omitempty"`
	CreatedAt time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"`
}

// TableName returns the table name for CourseReview.
func (CourseReview) TableName() string {
	return "course_reviews"
}

// UserCourseReview is one of the signed-in learner's own reviews with the
// reviewed course's title, for the learner's My Reviews page.
type UserCourseReview struct {
	ID          uuid.UUID `json:"id"`
	CourseID    uuid.UUID `json:"course_id"`
	CourseTitle string    `json:"course_title"`
	Rating      int       `json:"rating"`
	Title       string    `json:"title,omitempty"`
	Comment     string    `json:"comment,omitempty"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

// CourseMaterial represents a file attached to a course.
type CourseMaterial struct {
	ID        uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	CourseID  uuid.UUID `gorm:"type:uuid;not null;index" json:"course_id"`
	Title     string    `gorm:"type:varchar(255);not null" json:"title"`
	FileURL   string    `gorm:"type:varchar(500);not null" json:"file_url"`
	FileType  string    `gorm:"type:varchar(100);not null" json:"file_type"`
	FileSize  int64     `gorm:"type:bigint;not null;default:0" json:"file_size"`
	// P2: object-storage metadata. FileURL is the authorized proxy path
	// (/api/v1/courses/uploads/private/<storage_key>); StorageKey is the
	// object key, never a public URL.
	StorageKey    string `gorm:"type:varchar(500)" json:"storage_key,omitempty"`
	StorageDriver string `gorm:"type:varchar(20);not null;default:'local'" json:"storage_driver,omitempty"`
	Checksum      string `gorm:"type:varchar(64)" json:"checksum,omitempty"`
	UploadStatus  string `gorm:"type:varchar(20);not null;default:'confirmed'" json:"upload_status,omitempty"`
	CreatedAt time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"`
}

// TableName returns the table name for CourseMaterial.
func (CourseMaterial) TableName() string {
	return "course_materials"
}

// LessonMaterial represents a file attached to a lesson.
type LessonMaterial struct {
	ID        uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	LessonID  uuid.UUID `gorm:"type:uuid;not null;index" json:"lesson_id"`
	Title     string    `gorm:"type:varchar(255);not null" json:"title"`
	FileURL   string    `gorm:"type:varchar(500);not null" json:"file_url"`
	FileType  string    `gorm:"type:varchar(100);not null" json:"file_type"`
	FileSize  int64     `gorm:"type:bigint;not null;default:0" json:"file_size"`
	// P2: object-storage metadata (see CourseMaterial).
	StorageKey    string `gorm:"type:varchar(500)" json:"storage_key,omitempty"`
	StorageDriver string `gorm:"type:varchar(20);not null;default:'local'" json:"storage_driver,omitempty"`
	Checksum      string `gorm:"type:varchar(64)" json:"checksum,omitempty"`
	UploadStatus  string `gorm:"type:varchar(20);not null;default:'confirmed'" json:"upload_status,omitempty"`
	CreatedAt time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"`
}

// TableName returns the table name for LessonMaterial.
func (LessonMaterial) TableName() string {
	return "lesson_materials"
}

// CourseReviewHistory is one append-only record of a course status transition
// (submission, institution/admin review decision, publish, withdraw, archive).
// Historical rows are never updated or deleted; Course.Reviewed* fields keep
// only the latest review for display.
type CourseReviewHistory struct {
	ID             uuid.UUID  `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	CourseID       uuid.UUID  `gorm:"type:uuid;not null;index" json:"course_id"`
	PreviousStatus string     `gorm:"type:varchar(30)" json:"previous_status,omitempty"`
	NewStatus      string     `gorm:"type:varchar(30);not null" json:"new_status"`
	ActorID        *uuid.UUID `gorm:"type:uuid;index" json:"actor_id,omitempty"`
	ActorRole      string     `gorm:"type:varchar(50)" json:"actor_role,omitempty"`
	Decision       string     `gorm:"type:varchar(50)" json:"decision,omitempty"`
	Feedback       string     `gorm:"type:text" json:"feedback,omitempty"`
	// P3: the version this decision applies to (NULL for pre-versioning rows).
	CourseVersionID *uuid.UUID `gorm:"type:uuid;index" json:"course_version_id,omitempty"`
	CreatedAt      time.Time  `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
}

// CourseVersion is one immutable-once-published snapshot of a course's
// content (P3, version-scoped tables, not JSON snapshots). The legacy
// course_modules / lessons / materials tables remain the editable draft
// working copy; a version row is created at course creation (v1) and a
// new draft version is cloned from the published (or rejected) version
// whenever its content must change. Published versions are never updated.
type CourseVersion struct {
	ID            uuid.UUID  `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	CourseID      uuid.UUID  `gorm:"type:uuid;not null;index" json:"course_id"`
	VersionNumber int        `gorm:"type:integer;not null" json:"version_number"`
	Status        string     `gorm:"type:varchar(30);not null;default:'draft'" json:"status"`
	CreatedBy     *uuid.UUID `gorm:"type:uuid;index" json:"created_by,omitempty"`
	ReviewedBy    *uuid.UUID `gorm:"type:uuid;index" json:"reviewed_by,omitempty"`
	ReviewFeedback string    `gorm:"type:text" json:"review_feedback,omitempty"`
	CreatedAt     time.Time  `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt     time.Time  `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`
	DeletedAt     gorm.DeletedAt `gorm:"index" json:"-"`
}

func (CourseVersion) TableName() string { return "course_versions" }

type CourseVersionModule struct {
	ID              uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	CourseVersionID uuid.UUID `gorm:"type:uuid;not null;index" json:"course_version_id"`
	SourceModuleID  *uuid.UUID `gorm:"type:uuid;index" json:"source_module_id,omitempty"`
	Title           string    `gorm:"type:varchar(255);not null" json:"title"`
	Description     string    `gorm:"type:text" json:"description,omitempty"`
	OrderIndex      int       `gorm:"type:integer;not null;default:0" json:"order_index"`
	CreatedAt       time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
}

func (CourseVersionModule) TableName() string { return "course_version_modules" }

type CourseVersionLesson struct {
	ID                    uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	CourseVersionModuleID uuid.UUID `gorm:"type:uuid;not null;index" json:"course_version_module_id"`
	SourceLessonID        *uuid.UUID `gorm:"type:uuid;index" json:"source_lesson_id,omitempty"`
	Title                 string    `gorm:"type:varchar(255);not null" json:"title"`
	Content               string    `gorm:"type:text" json:"content,omitempty"`
	VideoURL              string    `gorm:"type:varchar(500)" json:"video_url,omitempty"`
	DurationMin           int       `gorm:"type:integer;not null;default:0" json:"duration_min"`
	OrderIndex            int       `gorm:"type:integer;not null;default:0" json:"order_index"`
	IsPreview             bool      `gorm:"type:boolean;not null;default:false" json:"is_preview"`
	CreatedAt             time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
}

func (CourseVersionLesson) TableName() string { return "course_version_lessons" }

type CourseVersionMaterial struct {
	ID              uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	CourseVersionID uuid.UUID `gorm:"type:uuid;not null;index" json:"course_version_id"`
	SourceMaterialID *uuid.UUID `gorm:"type:uuid;index" json:"source_material_id,omitempty"`
	Title           string    `gorm:"type:varchar(255);not null" json:"title"`
	FileURL         string    `gorm:"type:varchar(500);not null" json:"file_url"`
	StorageKey      string    `gorm:"type:varchar(500)" json:"storage_key,omitempty"`
	StorageDriver   string    `gorm:"type:varchar(20);not null;default:'local'" json:"storage_driver,omitempty"`
	Checksum        string    `gorm:"type:varchar(64)" json:"checksum,omitempty"`
	FileType        string    `gorm:"type:varchar(100);not null" json:"file_type"`
	FileSize        int64     `gorm:"type:bigint;not null;default:0" json:"file_size"`
	CreatedAt       time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
}

func (CourseVersionMaterial) TableName() string { return "course_version_materials" }

type CourseVersionLessonMaterial struct {
	ID                    uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	CourseVersionLessonID uuid.UUID `gorm:"type:uuid;not null;index" json:"course_version_lesson_id"`
	SourceMaterialID      *uuid.UUID `gorm:"type:uuid;index" json:"source_material_id,omitempty"`
	Title                 string    `gorm:"type:varchar(255);not null" json:"title"`
	FileURL               string    `gorm:"type:varchar(500);not null" json:"file_url"`
	StorageKey            string    `gorm:"type:varchar(500)" json:"storage_key,omitempty"`
	StorageDriver         string    `gorm:"type:varchar(20);not null;default:'local'" json:"storage_driver,omitempty"`
	Checksum              string    `gorm:"type:varchar(64)" json:"checksum,omitempty"`
	FileType              string    `gorm:"type:varchar(100);not null" json:"file_type"`
	FileSize              int64     `gorm:"type:bigint;not null;default:0" json:"file_size"`
	CreatedAt             time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
}

func (CourseVersionLessonMaterial) TableName() string {
	return "course_version_lesson_materials"
}

// StorageUpload is the pending-upload ledger (P2): an object stored in the
// object store but not yet attached to a material. The sweeper deletes
// rows still 'pending' after 24h together with their objects.
type StorageUpload struct {
	ID            uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	StorageKey    string    `gorm:"type:varchar(500);not null;uniqueIndex" json:"storage_key"`
	StorageDriver string    `gorm:"type:varchar(20);not null;default:'local'" json:"storage_driver"`
	OwnerType     string    `gorm:"type:varchar(50);not null" json:"owner_type"`
	OwnerID       *uuid.UUID `gorm:"type:uuid" json:"owner_id,omitempty"`
	FileName      string    `gorm:"type:varchar(500)" json:"file_name,omitempty"`
	FileType      string    `gorm:"type:varchar(100)" json:"file_type,omitempty"`
	FileSize      int64     `gorm:"type:bigint;not null;default:0" json:"file_size"`
	Checksum      string    `gorm:"type:varchar(64)" json:"checksum,omitempty"`
	Status        string    `gorm:"type:varchar(20);not null;default:'pending'" json:"status"`
	CreatedAt     time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt     time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`
}

func (StorageUpload) TableName() string { return "storage_uploads" }

// TableName returns the table name for CourseReviewHistory.
func (CourseReviewHistory) TableName() string {
	return "course_review_history"
}

// CourseEntitlement represents a premium access grant for a learner to a specific course.
type CourseEntitlement struct {
	ID        uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	CourseID  uuid.UUID `gorm:"type:uuid;not null;index" json:"course_id"`
	LearnerID uuid.UUID `gorm:"type:uuid;not null;index" json:"learner_id"`
	GrantedBy uuid.UUID `gorm:"type:uuid;not null" json:"granted_by"`
	GrantedAt time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"granted_at"`
	RevokedAt *time.Time `gorm:"type:timestamptz" json:"revoked_at,omitempty"`
	CreatedAt time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"`
}

// TableName returns the table name for CourseEntitlement.
func (CourseEntitlement) TableName() string {
	return "course_entitlements"
}
