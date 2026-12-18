package service

import (
	"context"
	"errors"
	"time"

	"github.com/adadiko-org/NEXT/backend/internal/modules/course/domain"
	"github.com/google/uuid"
)

// AcademicEnrollmentService handles business logic for academic enrollment operations.
type AcademicEnrollmentService struct {
	repo domain.CourseRepository
}

// NewAcademicEnrollmentService creates a new AcademicEnrollmentService.
func NewAcademicEnrollmentService(repo domain.CourseRepository) *AcademicEnrollmentService {
	return &AcademicEnrollmentService{repo: repo}
}

// ============================================================================
// Academic Years
// ============================================================================

// CreateAcademicYear creates a new academic year.
func (s *AcademicEnrollmentService) CreateAcademicYear(ctx context.Context, year *domain.AcademicYear) error {
	// Validate dates
	if year.StartDate.After(year.EndDate) {
		return errors.New("start_date must be before end_date")
	}

	// If this is the first year or explicitly set as current, unset other current years
	if year.IsCurrent {
		if err := s.unsetOtherCurrentYears(ctx, uuid.Nil); err != nil {
			return err
		}
	}

	return s.repo.CreateAcademicYear(ctx, year)
}

// GetAcademicYearByID retrieves an academic year by ID.
func (s *AcademicEnrollmentService) GetAcademicYearByID(ctx context.Context, id uuid.UUID) (*domain.AcademicYear, error) {
	return s.repo.GetAcademicYearByID(ctx, id)
}

// GetCurrentAcademicYear retrieves the current academic year.
func (s *AcademicEnrollmentService) GetCurrentAcademicYear(ctx context.Context) (*domain.AcademicYear, error) {
	return s.repo.GetCurrentAcademicYear(ctx)
}

// UpdateAcademicYear updates an academic year.
func (s *AcademicEnrollmentService) UpdateAcademicYear(ctx context.Context, year *domain.AcademicYear) error {
	// Validate dates
	if year.StartDate.After(year.EndDate) {
		return errors.New("start_date must be before end_date")
	}

	// If setting as current, unset other current years
	if year.IsCurrent {
		if err := s.unsetOtherCurrentYears(ctx, year.ID); err != nil {
			return err
		}
	}

	return s.repo.UpdateAcademicYear(ctx, year)
}

// SoftDeleteAcademicYear soft deletes an academic year.
func (s *AcademicEnrollmentService) SoftDeleteAcademicYear(ctx context.Context, id uuid.UUID) error {
	return s.repo.SoftDeleteAcademicYear(ctx, id)
}

// ListAcademicYears lists academic years with pagination and filters.
func (s *AcademicEnrollmentService) ListAcademicYears(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]domain.AcademicYear, int64, error) {
	return s.repo.ListAcademicYears(ctx, offset, limit, filters)
}

// unsetOtherCurrentYears unsets the is_current flag for all other academic years.
func (s *AcademicEnrollmentService) unsetOtherCurrentYears(ctx context.Context, excludeID uuid.UUID) error {
	db := s.repo.GetDB()
	query := db.Model(&domain.AcademicYear{}).Where("is_current = TRUE AND deleted_at IS NULL")
	if excludeID != uuid.Nil {
		query = query.Where("id != ?", excludeID)
	}
	return query.Update("is_current", false).Error
}

// ============================================================================
// Academic Terms
// ============================================================================

// CreateAcademicTerm creates a new academic term.
func (s *AcademicEnrollmentService) CreateAcademicTerm(ctx context.Context, term *domain.AcademicTerm) error {
	// Validate dates
	if term.StartDate.After(term.EndDate) {
		return errors.New("start_date must be before end_date")
	}

	// Validate academic year exists
	year, err := s.repo.GetAcademicYearByID(ctx, term.AcademicYearID)
	if err != nil {
		return errors.New("academic year not found")
	}

	// Validate term dates are within academic year
	if term.StartDate.Before(year.StartDate) || term.EndDate.After(year.EndDate) {
		return errors.New("term dates must be within academic year dates")
	}

	return s.repo.CreateAcademicTerm(ctx, term)
}

// GetAcademicTermByID retrieves an academic term by ID.
func (s *AcademicEnrollmentService) GetAcademicTermByID(ctx context.Context, id uuid.UUID) (*domain.AcademicTerm, error) {
	return s.repo.GetAcademicTermByID(ctx, id)
}

// UpdateAcademicTerm updates an academic term.
func (s *AcademicEnrollmentService) UpdateAcademicTerm(ctx context.Context, term *domain.AcademicTerm) error {
	if term.StartDate.After(term.EndDate) {
		return errors.New("start_date must be before end_date")
	}
	return s.repo.UpdateAcademicTerm(ctx, term)
}

// SoftDeleteAcademicTerm soft deletes an academic term.
func (s *AcademicEnrollmentService) SoftDeleteAcademicTerm(ctx context.Context, id uuid.UUID) error {
	return s.repo.SoftDeleteAcademicTerm(ctx, id)
}

// ListAcademicTermsByAcademicYear lists academic terms for an academic year.
func (s *AcademicEnrollmentService) ListAcademicTermsByAcademicYear(ctx context.Context, academicYearID uuid.UUID) ([]domain.AcademicTerm, error) {
	return s.repo.ListAcademicTermsByAcademicYear(ctx, academicYearID)
}

// ============================================================================
// Learner Academic Enrollments
// ============================================================================

// CreateLearnerAcademicEnrollment creates a new learner academic enrollment.
func (s *AcademicEnrollmentService) CreateLearnerAcademicEnrollment(ctx context.Context, enrollment *domain.LearnerAcademicEnrollment) error {
	// Validate uniqueness: one enrollment per learner per academic year
	existing, err := s.repo.GetLearnerAcademicEnrollmentByLearnerAndYear(ctx, enrollment.LearnerID, enrollment.AcademicYearID)
	if err == nil && existing != nil {
		return errors.New("learner already has an academic enrollment for this academic year")
	}

	// Validate academic year exists
	_, err = s.repo.GetAcademicYearByID(ctx, enrollment.AcademicYearID)
	if err != nil {
		return errors.New("academic year not found")
	}

	// Validate program and grade level exist
	db := s.repo.GetDB()
	if err := db.Where("id = ?", enrollment.ProgramID).First(&domain.Program{}).Error; err != nil {
		return errors.New("program not found")
	}
	if err := db.Where("id = ?", enrollment.AcademicGradeLevelID).First(&domain.AcademicGradeLevel{}).Error; err != nil {
		return errors.New("grade level not found")
	}

	// Set default status
	if enrollment.Status == "" {
		enrollment.Status = domain.LearnerAcademicEnrollmentStatusPending
	}

	return s.repo.CreateLearnerAcademicEnrollment(ctx, enrollment)
}

// GetLearnerAcademicEnrollmentByID retrieves a learner academic enrollment by ID.
func (s *AcademicEnrollmentService) GetLearnerAcademicEnrollmentByID(ctx context.Context, id uuid.UUID) (*domain.LearnerAcademicEnrollment, error) {
	return s.repo.GetLearnerAcademicEnrollmentByID(ctx, id)
}

// GetLearnerAcademicEnrollmentByLearnerAndYear retrieves enrollment by learner and academic year.
func (s *AcademicEnrollmentService) GetLearnerAcademicEnrollmentByLearnerAndYear(ctx context.Context, learnerID, academicYearID uuid.UUID) (*domain.LearnerAcademicEnrollment, error) {
	return s.repo.GetLearnerAcademicEnrollmentByLearnerAndYear(ctx, learnerID, academicYearID)
}

// UpdateLearnerAcademicEnrollment updates a learner academic enrollment.
func (s *AcademicEnrollmentService) UpdateLearnerAcademicEnrollment(ctx context.Context, enrollment *domain.LearnerAcademicEnrollment) error {
	return s.repo.UpdateLearnerAcademicEnrollment(ctx, enrollment)
}

// SoftDeleteLearnerAcademicEnrollment soft deletes a learner academic enrollment.
func (s *AcademicEnrollmentService) SoftDeleteLearnerAcademicEnrollment(ctx context.Context, id uuid.UUID) error {
	return s.repo.SoftDeleteLearnerAcademicEnrollment(ctx, id)
}

// ListLearnerAcademicEnrollments lists learner academic enrollments with pagination and filters.
func (s *AcademicEnrollmentService) ListLearnerAcademicEnrollments(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]domain.LearnerAcademicEnrollment, int64, error) {
	return s.repo.ListLearnerAcademicEnrollments(ctx, offset, limit, filters)
}

// ListLearnerAcademicEnrollmentsByLearner lists enrollments for a specific learner.
func (s *AcademicEnrollmentService) ListLearnerAcademicEnrollmentsByLearner(ctx context.Context, learnerID uuid.UUID) ([]domain.LearnerAcademicEnrollment, error) {
	return s.repo.ListLearnerAcademicEnrollmentsByLearner(ctx, learnerID)
}

// PromoteLearner promotes a learner to the next grade level.
func (s *AcademicEnrollmentService) PromoteLearner(ctx context.Context, enrollmentID uuid.UUID, promotedToGradeLevelID uuid.UUID) error {
	// Validate the new grade level exists
	db := s.repo.GetDB()
	if err := db.Where("id = ?", promotedToGradeLevelID).First(&domain.AcademicGradeLevel{}).Error; err != nil {
		return errors.New("grade level not found")
	}

	// Get current enrollment
	enrollment, err := s.repo.GetLearnerAcademicEnrollmentByID(ctx, enrollmentID)
	if err != nil {
		return err
	}

	// Validate status allows promotion
	if enrollment.Status != domain.LearnerAcademicEnrollmentStatusActive && enrollment.Status != domain.LearnerAcademicEnrollmentStatusCompleted {
		return errors.New("can only promote active or completed enrollments")
	}

	return s.repo.PromoteLearnerAcademicEnrollment(ctx, enrollmentID, promotedToGradeLevelID)
}

// ============================================================================
// Academic Course Enrollments
// ============================================================================

// EnrollLearnerInCourse enrolls a learner in an academic course.
// This pins the learner to the currently published version of the course.
func (s *AcademicEnrollmentService) EnrollLearnerInCourse(ctx context.Context, learnerAcademicEnrollmentID, courseID uuid.UUID) (*domain.AcademicCourseEnrollment, error) {
	// Validate learner academic enrollment exists and is active
	learnerEnrollment, err := s.repo.GetLearnerAcademicEnrollmentByID(ctx, learnerAcademicEnrollmentID)
	if err != nil {
		return nil, errors.New("learner academic enrollment not found")
	}

	if learnerEnrollment.Status != domain.LearnerAcademicEnrollmentStatusActive {
		return nil, errors.New("learner must have an active academic enrollment")
	}

	// Check if already enrolled in this course
	existing, err := s.repo.GetAcademicCourseEnrollmentByLearnerEnrollmentAndCourse(ctx, learnerAcademicEnrollmentID, courseID)
	if err == nil && existing != nil {
		return nil, errors.New("learner already enrolled in this course")
	}

	// Get the published version of the course
	publishedVersion, err := s.repo.GetPublishedAcademicCourseVersion(ctx, courseID)
	if err != nil {
		return nil, errors.New("no published version available for this course")
	}

	// Create enrollment pinned to the published version
	enrollment := &domain.AcademicCourseEnrollment{
		LearnerAcademicEnrollmentID: learnerAcademicEnrollmentID,
		CourseID:                    courseID,
		CourseVersionID:             publishedVersion.ID,
		Status:                      domain.AcademicCourseEnrollmentStatusActive,
		EnrolledAt:                  time.Now().Truncate(24 * time.Hour),
	}

	if err := s.repo.CreateAcademicCourseEnrollment(ctx, enrollment); err != nil {
		return nil, err
	}

	return enrollment, nil
}

// GetAcademicCourseEnrollmentByID retrieves a course enrollment by ID.
func (s *AcademicEnrollmentService) GetAcademicCourseEnrollmentByID(ctx context.Context, id uuid.UUID) (*domain.AcademicCourseEnrollment, error) {
	return s.repo.GetAcademicCourseEnrollmentByID(ctx, id)
}

// UpdateAcademicCourseEnrollment updates a course enrollment.
func (s *AcademicEnrollmentService) UpdateAcademicCourseEnrollment(ctx context.Context, enrollment *domain.AcademicCourseEnrollment) error {
	return s.repo.UpdateAcademicCourseEnrollment(ctx, enrollment)
}

// CompleteCourseEnrollment marks a course enrollment as completed.
func (s *AcademicEnrollmentService) CompleteCourseEnrollment(ctx context.Context, enrollmentID uuid.UUID, finalGrade string, completionPercentage float64) error {
	enrollment, err := s.repo.GetAcademicCourseEnrollmentByID(ctx, enrollmentID)
	if err != nil {
		return err
	}

	if enrollment.Status == domain.AcademicCourseEnrollmentStatusCompleted {
		return errors.New("enrollment already completed")
	}

	if enrollment.Status != domain.AcademicCourseEnrollmentStatusActive {
		return errors.New("can only complete active enrollments")
	}

	now := time.Now().Truncate(24 * time.Hour)
	enrollment.Status = domain.AcademicCourseEnrollmentStatusCompleted
	enrollment.CompletedAt = &now

	return s.repo.UpdateAcademicCourseEnrollment(ctx, enrollment)
}

// WithdrawFromCourse withdraws a learner from a course.
func (s *AcademicEnrollmentService) WithdrawFromCourse(ctx context.Context, enrollmentID uuid.UUID) error {
	enrollment, err := s.repo.GetAcademicCourseEnrollmentByID(ctx, enrollmentID)
	if err != nil {
		return err
	}

	if enrollment.Status != domain.AcademicCourseEnrollmentStatusActive {
		return errors.New("can only withdraw from active enrollments")
	}

	enrollment.Status = domain.AcademicCourseEnrollmentStatusWithdrawn
	return s.repo.UpdateAcademicCourseEnrollment(ctx, enrollment)
}

// SoftDeleteAcademicCourseEnrollment soft deletes a course enrollment.
func (s *AcademicEnrollmentService) SoftDeleteAcademicCourseEnrollment(ctx context.Context, id uuid.UUID) error {
	return s.repo.SoftDeleteAcademicCourseEnrollment(ctx, id)
}

// ListAcademicCourseEnrollments lists course enrollments with pagination and filters.
func (s *AcademicEnrollmentService) ListAcademicCourseEnrollments(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]domain.AcademicCourseEnrollment, int64, error) {
	return s.repo.ListAcademicCourseEnrollments(ctx, offset, limit, filters)
}

// ListAcademicCourseEnrollmentsByLearnerEnrollment lists course enrollments for a learner academic enrollment.
func (s *AcademicEnrollmentService) ListAcademicCourseEnrollmentsByLearnerEnrollment(ctx context.Context, learnerAcademicEnrollmentID uuid.UUID) ([]domain.AcademicCourseEnrollment, error) {
	return s.repo.ListAcademicCourseEnrollmentsByLearnerEnrollment(ctx, learnerAcademicEnrollmentID)
}

// GetPublishedCourseVersion retrieves the published version of a course.
func (s *AcademicEnrollmentService) GetPublishedCourseVersion(ctx context.Context, courseID uuid.UUID) (*domain.AcademicCourseVersion, error) {
	return s.repo.GetPublishedAcademicCourseVersion(ctx, courseID)
}

// ============================================================================
// Grade Levels
// ============================================================================

// CreateGradeLevel creates a new grade level.
func (s *AcademicEnrollmentService) CreateGradeLevel(ctx context.Context, gradeLevel *domain.GradeLevel) error {
	return s.repo.CreateGradeLevel(ctx, gradeLevel)
}

// GetGradeLevelByID retrieves a grade level by ID.
func (s *AcademicEnrollmentService) GetGradeLevelByID(ctx context.Context, id uuid.UUID) (*domain.GradeLevel, error) {
	return s.repo.GetGradeLevelByID(ctx, id)
}

// UpdateGradeLevel updates a grade level.
func (s *AcademicEnrollmentService) UpdateGradeLevel(ctx context.Context, gradeLevel *domain.GradeLevel) error {
	return s.repo.UpdateGradeLevel(ctx, gradeLevel)
}

// SoftDeleteGradeLevel soft deletes a grade level.
func (s *AcademicEnrollmentService) SoftDeleteGradeLevel(ctx context.Context, id uuid.UUID) error {
	return s.repo.SoftDeleteGradeLevel(ctx, id)
}

// PermanentDeleteGradeLevel permanently deletes a grade level (hard delete).
func (s *AcademicEnrollmentService) PermanentDeleteGradeLevel(ctx context.Context, id uuid.UUID) error {
	return s.repo.PermanentDeleteGradeLevel(ctx, id)
}

// ListGradeLevels lists grade levels with pagination and filters.
func (s *AcademicEnrollmentService) ListGradeLevels(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]domain.GradeLevel, int64, error) {
	return s.repo.ListGradeLevels(ctx, offset, limit, filters)
}

// ============================================================================
// Programs
// ============================================================================

// CreateProgram creates a new academic program.
func (s *AcademicEnrollmentService) CreateProgram(ctx context.Context, program *domain.Program) error {
	return s.repo.CreateProgram(ctx, program)
}

// GetProgramByID retrieves a program by ID.
func (s *AcademicEnrollmentService) GetProgramByID(ctx context.Context, id uuid.UUID) (*domain.Program, error) {
	return s.repo.GetProgramByID(ctx, id)
}

// GetProgramByCode retrieves a program by code.
func (s *AcademicEnrollmentService) GetProgramByCode(ctx context.Context, code string) (*domain.Program, error) {
	return s.repo.GetProgramByCode(ctx, code)
}

// UpdateProgram updates a program.
func (s *AcademicEnrollmentService) UpdateProgram(ctx context.Context, program *domain.Program) error {
	return s.repo.UpdateProgram(ctx, program)
}

// SoftDeleteProgram soft deletes a program.
func (s *AcademicEnrollmentService) SoftDeleteProgram(ctx context.Context, id uuid.UUID) error {
	return s.repo.SoftDeleteProgram(ctx, id)
}

// PermanentDeleteProgram permanently deletes a program (hard delete).
func (s *AcademicEnrollmentService) PermanentDeleteProgram(ctx context.Context, id uuid.UUID) error {
	return s.repo.PermanentDeleteProgram(ctx, id)
}

// ListPrograms lists programs with pagination and filters.
func (s *AcademicEnrollmentService) ListPrograms(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]domain.Program, int64, error) {
	return s.repo.ListPrograms(ctx, offset, limit, filters)
}

// ListProgramsByAcademicYear lists programs associated with a specific academic year.
func (s *AcademicEnrollmentService) ListProgramsByAcademicYear(ctx context.Context, academicYearID uuid.UUID) ([]domain.Program, error) {
	return s.repo.ListProgramsByAcademicYear(ctx, academicYearID)
}
