package domain_test

import (
	"testing"

	"github.com/adadiko-org/NEXT/backend/internal/modules/institution/domain"
)

func TestGenerateSlug(t *testing.T) {
	tests := []struct {
		name     string
		input    string
		expected string
	}{
		{
			name:     "Standard institution name",
			input:    "ABC University",
			expected: "abc-university",
		},
		{
			name:     "Leading and trailing whitespace and hyphens",
			input:    "  -- Addis Ababa Academy --  ",
			expected: "addis-ababa-academy",
		},
		{
			name:     "Special characters and punctuation",
			input:    "St. Mary's & King's College! (Main Campus)",
			expected: "st-mary-s-king-s-college-main-campus",
		},
		{
			name:     "Consecutive spaces and symbols",
			input:    "Global   Tech --- Institute @ 2026",
			expected: "global-tech-institute-2026",
		},
		{
			name:     "Non-alphanumeric only",
			input:    "!@#$%^&*()",
			expected: "institution",
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			got := domain.GenerateSlug(tc.input)
			if got != tc.expected {
				t.Errorf("GenerateSlug(%q) = %q, want %q", tc.input, got, tc.expected)
			}
		})
	}
}

func TestGenerateUniqueSlug(t *testing.T) {
	base := "abc-university"
	if got := domain.GenerateUniqueSlug(base, 1); got != "abc-university" {
		t.Errorf("GenerateUniqueSlug attempt 1 = %q, want %q", got, "abc-university")
	}
	if got := domain.GenerateUniqueSlug(base, 2); got != "abc-university-2" {
		t.Errorf("GenerateUniqueSlug attempt 2 = %q, want %q", got, "abc-university-2")
	}
	if got := domain.GenerateUniqueSlug(base, 5); got != "abc-university-5" {
		t.Errorf("GenerateUniqueSlug attempt 5 = %q, want %q", got, "abc-university-5")
	}
}
