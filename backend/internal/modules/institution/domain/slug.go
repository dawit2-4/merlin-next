package domain

import (
	"fmt"
	"regexp"
	"strings"
)

var (
	nonAlphanumericRegex = regexp.MustCompile(`[^a-z0-9]+`)
	multipleHyphensRegex = regexp.MustCompile(`-+`)
)

// GenerateSlug generates a clean, URL-safe slug from the given text.
func GenerateSlug(input string) string {
	s := strings.ToLower(strings.TrimSpace(input))
	s = nonAlphanumericRegex.ReplaceAllString(s, "-")
	s = multipleHyphensRegex.ReplaceAllString(s, "-")
	s = strings.Trim(s, "-")

	if s == "" {
		return "institution"
	}
	return s
}

// GenerateUniqueSlug produces a collision-resolved slug by appending a suffix if needed.
func GenerateUniqueSlug(baseSlug string, attempt int) string {
	if attempt <= 1 {
		return baseSlug
	}
	return fmt.Sprintf("%s-%d", baseSlug, attempt)
}
