package domain

import (
	"encoding/json"
	"strings"
	"sync"
	"testing"

	"gorm.io/gorm/schema"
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

// TestCourseComputedFieldsAreReadable pins the GORM schema shape of the
// join/subquery-populated Course fields (educator_name, institution_name,
// students_count). GetCourseByID/GetCourseBySlug select these columns and
// Scan into Course; GORM's Scan only assigns columns to fields that are
// Readable with a matching DBName. Tagging them `gorm:"-"` makes them
// non-readable with no DBName, so Scan silently discards the selected
// values and students_count always serializes as 0 (the educator manage
// page showed "LEARNERS 0" above a roster with 1 learner). They must stay
// read-only (`->`): populated by queries, never written by Create/Save,
// and excluded from migrations (no such columns exist).
func TestCourseComputedFieldsAreReadable(t *testing.T) {
	sch, err := schema.Parse(&Course{}, &sync.Map{}, schema.NamingStrategy{})
	if err != nil {
		t.Fatalf("parse Course schema: %v", err)
	}

	for _, tc := range []struct {
		column string
	}{
		{"educator_name"},
		{"institution_name"},
		{"students_count"},
		// thumbnail_url is populated by the service layer, but it must
		// keep the same read-only schema shape so Create/Save never try
		// to write a column that does not exist.
		{"thumbnail_url"},
	} {
		field := sch.LookUpField(tc.column)
		if field == nil {
			t.Errorf("column %q: no schema field found; Scan would discard it", tc.column)
			continue
		}
		if !field.Readable {
			t.Errorf("column %q: field %s is not Readable; Scan would discard it", tc.column, field.Name)
		}
		if field.Creatable || field.Updatable {
			t.Errorf("column %q: field %s must be read-only (Creatable=%v Updatable=%v); it is not a real column",
				tc.column, field.Name, field.Creatable, field.Updatable)
		}
		if !field.IgnoreMigration {
			t.Errorf("column %q: field %s must ignore migrations; no such column exists", tc.column, field.Name)
		}
	}
}

// TestCourseCoverStorageMetadataNotSerialized pins that a course payload
// never exposes the cover's storage key, driver, or checksum: covers are
// served only through GET /courses/:id/cover, which re-checks who may
// see the course. thumbnail_url is the only cover field a client gets.
func TestCourseCoverStorageMetadataNotSerialized(t *testing.T) {
	course := Course{
		Title:                  "Cover Course",
		ThumbnailStorageKey:    "courses/abc/cover/secret-key.png",
		ThumbnailStorageDriver: "s3",
		ThumbnailChecksum:      "deadbeefcafe",
		ThumbnailURL:           "/api/v1/courses/abc/cover?v=deadbeefcafe1234",
	}
	raw, err := json.Marshal(course)
	if err != nil {
		t.Fatalf("marshal course: %v", err)
	}
	payload := string(raw)
	for _, forbidden := range []string{"thumbnail_storage_key", "thumbnail_storage_driver", "thumbnail_checksum", "secret-key"} {
		if strings.Contains(payload, forbidden) {
			t.Errorf("course payload leaks %q: %s", forbidden, payload)
		}
	}
	if !strings.Contains(payload, `"thumbnail_url":"/api/v1/courses/abc/cover?v=deadbeefcafe1234"`) {
		t.Errorf("course payload missing thumbnail_url: %s", payload)
	}
}
