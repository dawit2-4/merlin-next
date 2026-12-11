import { test } from "node:test";
import assert from "node:assert/strict";
import {
  getIndependentCreationBlocker,
  getSkillsStageLabel,
  getSkillsStageAgeRange,
  getProviderTypeLabel,
  validateLearningObjectives,
  validateMaterialFile,
  validateCoverFile,
  validateVideoUrl,
} from "./educatorCourse.ts";

test("independent creation is no longer blocked (migration 000023)", () => {
  assert.equal(getIndependentCreationBlocker("independent"), null);
  assert.equal(getIndependentCreationBlocker("institution"), null);
});

test("skills stage labels", () => {
  assert.equal(getSkillsStageLabel("stage-2"), "Stage II (Ages 9–16)");
  assert.equal(getSkillsStageLabel("stage-4"), "Stage IV (Ages 25+)");
  assert.equal(getSkillsStageLabel(null), "Not set");
  assert.equal(getSkillsStageLabel("bogus"), "Not set");
});

test("skills stage age range: just the range, null when unset", () => {
  assert.equal(getSkillsStageAgeRange("stage-1"), "Ages 0–8");
  assert.equal(getSkillsStageAgeRange("stage-2"), "Ages 9–16");
  assert.equal(getSkillsStageAgeRange("stage-3"), "Ages 17–24");
  assert.equal(getSkillsStageAgeRange("stage-4"), "Ages 25+");
  assert.equal(getSkillsStageAgeRange(null), null);
  assert.equal(getSkillsStageAgeRange(undefined), null);
  assert.equal(getSkillsStageAgeRange("bogus"), null);
});

test("provider type labels", () => {
  assert.equal(getProviderTypeLabel("institution"), "Institution");
  assert.equal(
    getProviderTypeLabel("independent"),
    "Independent educator",
  );
  assert.equal(getProviderTypeLabel(null), null);
  assert.equal(getProviderTypeLabel("bogus"), null);
});

test("learning objectives: optional, capped at 8, no duplicates, length limits", () => {
  assert.equal(validateLearningObjectives([]), null);
  assert.equal(
    validateLearningObjectives(["Build a REST API", "Test it"]),
    null,
  );
  assert.ok(validateLearningObjectives(Array(9).fill("x".repeat(10))));
  assert.ok(
    validateLearningObjectives(["Same objective", "same objective"]),
  );
  assert.ok(validateLearningObjectives(["x".repeat(201)]));
  assert.ok(validateLearningObjectives(["ab"]));
});

test("material files: backend MIME allowlist and 50 MB limit", () => {
  assert.equal(
    validateMaterialFile({ type: "application/pdf", size: 1024, name: "a.pdf" }),
    null,
  );
  assert.equal(
    validateMaterialFile({ type: "video/mp4", size: 50 * 1024 * 1024, name: "v.mp4" }),
    null,
  );
  assert.ok(
    validateMaterialFile({ type: "application/pdf", size: 50 * 1024 * 1024 + 1, name: "big.pdf" }),
  );
  assert.ok(
    validateMaterialFile({ type: "text/html", size: 10, name: "x.html" }),
  );
  assert.ok(validateMaterialFile({ type: "application/pdf", size: 0, name: "e.pdf" }));
});

test("cover files: JPEG/PNG/WebP only, 5 MB limit", () => {
  assert.equal(
    validateCoverFile({ type: "image/png", size: 1000, name: "c.png" }),
    null,
  );
  assert.ok(validateCoverFile({ type: "image/gif", size: 1000, name: "c.gif" }));
  assert.ok(validateCoverFile({ type: "application/pdf", size: 1000, name: "c.pdf" }));
  assert.ok(
    validateCoverFile({ type: "image/png", size: 6 * 1024 * 1024, name: "c.png" }),
  );
});

test("video URLs must be valid http(s) URLs", () => {
  assert.equal(validateVideoUrl(""), null);
  assert.equal(validateVideoUrl("https://www.youtube.com/watch?v=x"), null);
  assert.ok(validateVideoUrl("not a url"));
  assert.ok(validateVideoUrl("ftp://example.com/v.mp4"));
});
