"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/store/AuthContext";
import { authService } from "@/features/auth/services/authService";
import { courseService } from "@/features/course/services/courseService";
import type { Course, Enrollment } from "@/types/course";
import { ROUTES } from "@/constants/routes";
import {
  ContinueLearningSection,
  mapEnrollmentsToContinueCourses,
} from "@/features/dashboard/components/student";
import type { EnrolledCourse } from "@/features/dashboard/types/student";

/**
 * Dedicated Continue Learning destination (Priority 2, P2.3).
 * Same real data as the dashboard's Continue Learning section —
 * courseService.listEnrollments() + listCourses() mapped through the
 * shared mapEnrollmentsToContinueCourses() — ordered by recency (most
 * recent enrollment/completion first) with resume links to the course
 * detail page. No new data, no mock content; the empty state is the
 * section's own honest one.
 */
export default function StudentContinueLearningPage() {
  const { isAuthenticated, activeRole } = useAuth();
  const router = useRouter();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [coursesById, setCoursesById] = useState<Record<string, Course>>({});
  const [educatorNames, setEducatorNames] = useState<Record<string, string>>(
    {},
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [enrollmentList, courseList] = await Promise.all([
        courseService.listEnrollments(),
        courseService.listCourses({ limit: 100 }),
      ]);
      setEnrollments(enrollmentList);

      const byId: Record<string, Course> = {};
      courseList.courses.forEach((c) => {
        byId[c.id] = c;
      });
      setCoursesById(byId);

      const educatorIds = new Set<string>();
      enrollmentList.forEach((e) => {
        const course = byId[e.course_id];
        if (course && course.educator_id) {
          educatorIds.add(course.educator_id);
        }
      });
      const names: Record<string, string> = {};
      await Promise.all(
        Array.from(educatorIds).map(async (eduId) => {
          try {
            const eduUser = await authService.getUser(eduId);
            names[eduId] =
              eduUser.educator_profile?.display_name || eduUser.email;
          } catch {
            // Leave educator name unset if lookup fails
          }
        }),
      );
      setEducatorNames(names);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load enrollments",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push(ROUTES.LOGIN);
      return;
    }
    if (activeRole !== "student") {
      router.push(ROUTES.DASHBOARD);
      return;
    }
    fetchData();
  }, [isAuthenticated, activeRole, router, fetchData]);

  if (!isAuthenticated) return null;
  if (activeRole !== "student") return null;

  const handleContinueCourse = (course?: EnrolledCourse) => {
    if (!course) {
      router.push(ROUTES.STUDENT_ENROLLMENTS);
      return;
    }
    const enrollment = enrollments.find((e) => e.id === course.id);
    const courseId = enrollment?.course_id;
    if (courseId) {
      router.push(ROUTES.COURSE_DETAIL(courseId));
    } else {
      router.push(ROUTES.STUDENT_ENROLLMENTS);
    }
  };

  // Most recently active enrollment first, by completed_at then
  // enrolled_at; enrollments without a usable date sort last.
  const recencyOf = (enrollment: Enrollment): number => {
    const dateStr = enrollment.completed_at || enrollment.enrolled_at;
    const date = dateStr ? new Date(dateStr) : null;
    return date && !Number.isNaN(date.getTime()) ? date.getTime() : 0;
  };
  const orderedEnrollments = [...enrollments].sort(
    (a, b) => recencyOf(b) - recencyOf(a),
  );
  const continueCourses = mapEnrollmentsToContinueCourses(
    orderedEnrollments,
    coursesById,
    educatorNames,
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Continue Learning
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Pick up where you left off
            </p>
          </div>
          <Link
            href={ROUTES.DASHBOARD_STUDENT}
            className="text-xs sm:text-sm font-bold text-[#C2410C] hover:text-[#C2410C]"
          >
            &larr; Back to Overview
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="animate-pulse overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-white"
              >
                <div className="h-40 bg-slate-100" />
                <div className="space-y-3 px-5 py-4">
                  <div className="h-4 w-2/3 rounded bg-slate-100" />
                  <div className="h-3 w-1/3 rounded bg-slate-100" />
                  <div className="h-2 w-full rounded-full bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-[12px] border border-red-100 bg-red-50 p-6 text-sm text-red-600">
            Could not load your courses: {error}
          </div>
        ) : (
          <ContinueLearningSection
            courses={continueCourses}
            onCourseClick={(course) => handleContinueCourse(course)}
          />
        )}
      </div>
    </div>
  );
}
