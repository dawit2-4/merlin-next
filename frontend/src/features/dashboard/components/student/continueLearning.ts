import type { Course, Enrollment } from "@/types/course";
import type { EnrolledCourse } from "../../types/student";

/**
 * Maps real enrollments to the EnrolledCourse[] that
 * ContinueLearningSection renders. Extracted verbatim from
 * StudentDashboardScreen so the dashboard and the dedicated
 * /student/continue-learning route share one mapping — the dashboard's
 * data fetching is untouched; only this pure mapping moved here.
 * Enrollments with missing/unpublished course records are filtered
 * out, exactly as before.
 */
const LEVEL_GRADIENTS: Record<string, string> = {
  beginner: "from-emerald-900 via-[#064E3B] to-[#065F46]",
  intermediate: "from-blue-900 via-[#1E3A8A] to-[#1E40AF]",
  advanced: "from-slate-900 via-[#0B1528] to-[#0A2540]",
};

export function mapEnrollmentsToContinueCourses(
  enrollments: Enrollment[],
  coursesById: Record<string, Course>,
  educatorNames: Record<string, string>,
): EnrolledCourse[] {
  return enrollments
    .map((enrollment) => {
      const course = coursesById[enrollment.course_id];
      if (!course) return null;

      const instructor =
        educatorNames[course.educator_id] || course.educator_id;

      return {
        id: enrollment.id,
        title: course.title,
        category: course.level,
        instructor,
        progressPercent: enrollment.progress,
        thumbnailType: "generic" as const,
        thumbnailGradient:
          LEVEL_GRADIENTS[course.level] || LEVEL_GRADIENTS.beginner,
      };
    })
    .filter(Boolean) as EnrolledCourse[];
}
