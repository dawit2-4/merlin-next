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
	EnrollmentStatusActive   = "active"
	EnrollmentStatusCompleted = "completed"
	EnrollmentStatusCancelled = "cancelled"
	EnrollmentStatusRefunded  = "refunded"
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
	InstitutionID    uuid.UUID `gorm:"type:uuid;not null;index" json:"institution_id"`
	EducatorID       uuid.UUID `gorm:"type:uuid;not null;index" json:"educator_id"`
	// Populated via joins, not stored in DB
	EducatorName     string    `gorm:"-" json:"educator_name,omitempty"`
	InstitutionName  string    `gorm:"-" json:"institution_name,omitempty"`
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
	CreatedAt   time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt   time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`
	DeletedAt   gorm.DeletedAt `gorm:"index" json:"-"`
}

// TableName returns the table name for Enrollment.
func (Enrollment) TableName() string {
	return "enrollments"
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

// CourseMaterial represents a file attached to a course.
type CourseMaterial struct {
	ID        uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	CourseID  uuid.UUID `gorm:"type:uuid;not null;index" json:"course_id"`
	Title     string    `gorm:"type:varchar(255);not null" json:"title"`
	FileURL   string    `gorm:"type:varchar(500);not null" json:"file_url"`
	FileType  string    `gorm:"type:varchar(100);not null" json:"file_type"`
	FileSize  int64     `gorm:"type:bigint;not null;default:0" json:"file_size"`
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
	CreatedAt      time.Time  `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
}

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
