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
