import assert from "node:assert/strict";
import test from "node:test";
import { getCourseCoverImage, COURSE_COVER_IMAGES } from "./courseCoverImages.ts";

test("keyword matching wins over the stage fallback", () => {
  assert.equal(
    getCourseCoverImage({
      title: "Introduction to Python Programming",
      skills_stage: "stage-1",
    }),
    COURSE_COVER_IMAGES.scienceMathCoding,
  );
  assert.equal(
    getCourseCoverImage({
      title: "Guitar for Beginners",
      skills_stage: "stage-4",
    }),
    COURSE_COVER_IMAGES.artsMusicReading,
  );
  assert.equal(
    getCourseCoverImage({
      title: "Starting Your First Business",
      skills_stage: "stage-2",
    }),
    COURSE_COVER_IMAGES.businessEntrepreneurship,
  );
  assert.equal(
    getCourseCoverImage({
      title: "Amharic Reading Club",
      description: "Stories and reading practice",
    }),
    COURSE_COVER_IMAGES.artsMusicReading,
  );
  assert.equal(
    getCourseCoverImage({
      title: "Fun with Numbers",
      short_description: "Basic mathematics through play",
    }),
    COURSE_COVER_IMAGES.scienceMathCoding,
  );
});

test("stage fallback when no keyword matches", () => {
  assert.equal(
    getCourseCoverImage({ title: "A Course About Nothing Specific", skills_stage: "stage-1" }),
    COURSE_COVER_IMAGES.kidsPlayfulLearning,
  );
  assert.equal(
    getCourseCoverImage({ title: "A Course About Nothing Specific", skills_stage: "stage-2" }),
    COURSE_COVER_IMAGES.scienceMathCoding,
  );
  assert.equal(
    getCourseCoverImage({ title: "A Course About Nothing Specific", skills_stage: "stage-3" }),
    COURSE_COVER_IMAGES.artsMusicReading,
  );
  assert.equal(
    getCourseCoverImage({ title: "A Course About Nothing Specific", skills_stage: "stage-4" }),
    COURSE_COVER_IMAGES.businessEntrepreneurship,
  );
});

test("no keyword and no stage returns null (tint placeholder keeps showing)", () => {
  assert.equal(
    getCourseCoverImage({ title: "A Course About Nothing Specific" }),
    null,
  );
  assert.equal(getCourseCoverImage({}), null);
  assert.equal(
    getCourseCoverImage({ title: "Mystery", skills_stage: "bogus" }),
    null,
  );
});

test("matching is case-insensitive", () => {
  assert.equal(
    getCourseCoverImage({ title: "LEARN TO CODE" }),
    COURSE_COVER_IMAGES.scienceMathCoding,
  );
});

import {
  resolveCourseCoverUrl,
  courseCoverEndpoint,
} from "./courseCoverImages.ts";

test("resolveCourseCoverUrl swaps the /api/v1 prefix for the API base", () => {
  const api = "http://localhost:8080/api/v1";
  assert.equal(
    resolveCourseCoverUrl("/api/v1/courses/abc/cover?v=0123456789abcdef", api),
    "http://localhost:8080/api/v1/courses/abc/cover?v=0123456789abcdef",
  );
  // Trailing slash on the configured base must not double up.
  assert.equal(
    resolveCourseCoverUrl("/api/v1/courses/abc/cover", `${api}/`),
    "http://localhost:8080/api/v1/courses/abc/cover",
  );
  // Absolute URLs pass through; no cover means AI/tint fallback (null).
  assert.equal(
    resolveCourseCoverUrl("https://cdn.example.com/cover.jpg", api),
    "https://cdn.example.com/cover.jpg",
  );
  assert.equal(resolveCourseCoverUrl(undefined, api), null);
  assert.equal(resolveCourseCoverUrl("", api), null);
  assert.equal(resolveCourseCoverUrl(null, api), null);
});

test("courseCoverEndpoint returns the API-relative path for blob fetches", () => {
  assert.equal(
    courseCoverEndpoint("/api/v1/courses/abc/cover?v=0123456789abcdef"),
    "/courses/abc/cover?v=0123456789abcdef",
  );
  assert.equal(courseCoverEndpoint(undefined), null);
  assert.equal(courseCoverEndpoint(""), null);
});
