package domain

import (
	"testing"
)

// TestCourseDomainTableNames verifies that all course domain models map to the correct database tables.
func TestCourseDomainTableNames(t *testing.T) {
	tests := []struct {
		model interface{ TableName() string }
		name  string
	}{
		{CourseCategory{}, "course_categories"},
		{Course{}, "courses"},
		{CourseModule{}, "course_modules"},
		{Lesson{}, "lessons"},
		{Enrollment{}, "enrollments"},
		{LessonProgress{}, "lesson_progress"},
		{CourseCertificate{}, "course_certificates"},
		{CourseReview{}, "course_reviews"},
		{CourseMaterial{}, "course_materials"},
		{LessonMaterial{}, "lesson_materials"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := tt.model.TableName(); got != tt.name {
				t.Errorf("TableName() = %q, want %q", got, tt.name)
			}
		})
	}
}

// TestCourseStatusConstants verifies course status constant values.
func TestCourseStatusConstants(t *testing.T) {
	if CourseStatusDraft != "draft" {
		t.Errorf("CourseStatusDraft = %q, want %q", CourseStatusDraft, "draft")
	}
	if CourseStatusPublished != "published" {
		t.Errorf("CourseStatusPublished = %q, want %q", CourseStatusPublished, "published")
	}
	if CourseStatusArchived != "archived" {
		t.Errorf("CourseStatusArchived = %q, want %q", CourseStatusArchived, "archived")
	}
}

// TestCourseLevelConstants verifies course level constant values.
func TestCourseLevelConstants(t *testing.T) {
	if CourseLevelBeginner != "beginner" {
		t.Errorf("CourseLevelBeginner = %q, want %q", CourseLevelBeginner, "beginner")
	}
	if CourseLevelIntermediate != "intermediate" {
		t.Errorf("CourseLevelIntermediate = %q, want %q", CourseLevelIntermediate, "intermediate")
	}
	if CourseLevelAdvanced != "advanced" {
		t.Errorf("CourseLevelAdvanced = %q, want %q", CourseLevelAdvanced, "advanced")
	}
}

// TestEnrollmentStatusConstants verifies enrollment status constant values.
func TestEnrollmentStatusConstants(t *testing.T) {
	if EnrollmentStatusActive != "active" {
		t.Errorf("EnrollmentStatusActive = %q, want %q", EnrollmentStatusActive, "active")
	}
	if EnrollmentStatusCompleted != "completed" {
		t.Errorf("EnrollmentStatusCompleted = %q, want %q", EnrollmentStatusCompleted, "completed")
	}
	if EnrollmentStatusCancelled != "cancelled" {
		t.Errorf("EnrollmentStatusCancelled = %q, want %q", EnrollmentStatusCancelled, "cancelled")
	}
	if EnrollmentStatusRefunded != "refunded" {
		t.Errorf("EnrollmentStatusRefunded = %q, want %q", EnrollmentStatusRefunded, "refunded")
	}
}
