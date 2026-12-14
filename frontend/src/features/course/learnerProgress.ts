import type { EnrollmentProgressSummary } from "@/types/course";

/**
 * Pure aggregation for the learner My Progress page. Overall figures
 * count active + completed enrollments only — withdrawn enrollments are
 * history, not current learning, so they never drag the overall percent
 * down (or inflate it).
 */
export interface LearnerProgressSummary {
  /** Enrollments currently in progress. */
  activeCount: number;
  /** Enrollments completed. */
  completedCount: number;
  /** Enrollments withdrawn (shown as history, excluded from overall). */
  withdrawnCount: number;
  /** Lessons completed across active + completed enrollments. */
  completedLessons: number;
  /** Total lessons across active + completed enrollments. */
  totalLessons: number;
  /**
   * Overall completion percent (completedLessons / totalLessons),
   * rounded. 0 when there are no lessons yet — never NaN.
   */
  overallPercent: number;
}

export function summarizeLearnerProgress(
  summaries: EnrollmentProgressSummary[],
): LearnerProgressSummary {
  let activeCount = 0;
  let completedCount = 0;
  let withdrawnCount = 0;
  let completedLessons = 0;
  let totalLessons = 0;

  for (const s of summaries) {
    if (s.status === "active") {
      activeCount += 1;
    } else if (s.status === "completed") {
      completedCount += 1;
    } else if (s.status === "withdrawn") {
      withdrawnCount += 1;
    }
    if (s.status === "active" || s.status === "completed") {
      completedLessons += Math.max(0, s.completed_lessons);
      totalLessons += Math.max(0, s.total_lessons);
    }
  }

  const overallPercent =
    totalLessons > 0
      ? Math.min(100, Math.round((completedLessons / totalLessons) * 100))
      : 0;

  return {
    activeCount,
    completedCount,
    withdrawnCount,
    completedLessons,
    totalLessons,
    overallPercent,
  };
}
