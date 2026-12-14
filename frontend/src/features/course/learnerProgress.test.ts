import assert from "node:assert/strict";
import test from "node:test";
import { summarizeLearnerProgress } from "./learnerProgress.ts";
import type { EnrollmentProgressSummary } from "../../types/course.ts";

function summary(
  partial: Partial<EnrollmentProgressSummary>,
): EnrollmentProgressSummary {
  return {
    enrollment_id: "e",
    course_id: "c",
    course_title: "Course",
    status: "active",
    enrolled_at: "2026-12-01T00:00:00Z",
    progress: 0,
    completed_lessons: 0,
    total_lessons: 0,
    ...partial,
  };
}

test("empty list is all zeros, never NaN", () => {
  assert.deepEqual(summarizeLearnerProgress([]), {
    activeCount: 0,
    completedCount: 0,
    withdrawnCount: 0,
    completedLessons: 0,
    totalLessons: 0,
    overallPercent: 0,
  });
});

test("overall percent spans active + completed lessons", () => {
  const result = summarizeLearnerProgress([
    summary({ status: "active", completed_lessons: 2, total_lessons: 4 }),
    summary({ status: "completed", completed_lessons: 6, total_lessons: 6 }),
  ]);
  assert.equal(result.activeCount, 1);
  assert.equal(result.completedCount, 1);
  assert.equal(result.completedLessons, 8);
  assert.equal(result.totalLessons, 10);
  assert.equal(result.overallPercent, 80);
});

test("withdrawn enrollments are counted but excluded from overall", () => {
  const result = summarizeLearnerProgress([
    summary({ status: "active", completed_lessons: 1, total_lessons: 2 }),
    summary({ status: "withdrawn", completed_lessons: 9, total_lessons: 10 }),
  ]);
  assert.equal(result.withdrawnCount, 1);
  assert.equal(result.completedLessons, 1);
  assert.equal(result.totalLessons, 2);
  assert.equal(result.overallPercent, 50);
});

test("courses with no lessons yet do not break the percent", () => {
  const result = summarizeLearnerProgress([
    summary({ status: "active", completed_lessons: 0, total_lessons: 0 }),
  ]);
  assert.equal(result.overallPercent, 0);
  assert.equal(result.totalLessons, 0);
});
