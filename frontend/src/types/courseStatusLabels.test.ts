/**
 * Status-label tests for the course lifecycle.
 *
 * The two review stages must never collapse into one generic label again:
 * institution approval moves a course from inst_pending_review to
 * pending_review, and the displayed label must change with it. These
 * tests pin the single source of truth, COURSE_STATUS_LABELS in
 * ./course, which every status-dependent component renders through
 * (StatusBadge, dashboard stats, My Courses tabs, CourseStatsBar,
 * CourseFilters, manage page, review pipeline).
 *
 * Run with: npm test
 * (Node's built-in test runner with native TypeScript support; no new
 * test framework was introduced.)
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  COURSE_STATUS,
  COURSE_STATUS_LABELS,
  getCourseStatusLabel,
} from "./course.ts";

test("all six workflow statuses have the exact expected display labels", () => {
  const expected: Record<string, string> = {
    inst_pending_review: "Awaiting Institution Review",
    pending_review: "Awaiting Platform Approval",
    revision_required: "Revision Requested",
    rejected: "Rejected",
    published: "Published",
    draft: "Draft",
  };
  for (const [status, label] of Object.entries(expected)) {
    assert.equal(
      COURSE_STATUS_LABELS[status as keyof typeof COURSE_STATUS_LABELS],
      label,
      `label for ${status}`,
    );
    assert.equal(getCourseStatusLabel(status), label);
  }
});

test("archived keeps its label and is distinct from the workflow statuses", () => {
  assert.equal(COURSE_STATUS_LABELS.archived, "Archived");
  assert.equal(getCourseStatusLabel("archived"), "Archived");
});

test("the two review stages have distinct labels", () => {
  assert.notEqual(
    COURSE_STATUS_LABELS[COURSE_STATUS.INSTITUTION_PENDING_REVIEW],
    COURSE_STATUS_LABELS[COURSE_STATUS.PENDING_REVIEW],
  );
  assert.equal(
    getCourseStatusLabel(COURSE_STATUS.INSTITUTION_PENDING_REVIEW),
    "Awaiting Institution Review",
  );
  assert.equal(
    getCourseStatusLabel(COURSE_STATUS.PENDING_REVIEW),
    "Awaiting Platform Approval",
  );
});

test("every COURSE_STATUS value has a label, and unknown statuses fall back to Draft", () => {
  for (const status of Object.values(COURSE_STATUS)) {
    const label = COURSE_STATUS_LABELS[status];
    assert.ok(label && label.length > 0, `missing label for ${status}`);
  }
  assert.equal(getCourseStatusLabel("not_a_status"), "Draft");
  assert.equal(getCourseStatusLabel(undefined), "Draft");
  assert.equal(getCourseStatusLabel(null), "Draft");
});
