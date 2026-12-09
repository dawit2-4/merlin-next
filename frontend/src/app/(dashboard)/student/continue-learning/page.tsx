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
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#C2410C]">
            Skills &amp; Interests
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Continue Learning
          </h1>
          <p className="mt-1 text-sm leading-6 text-slate-500">
            Pick up where you left off — your most recent courses first.
          </p>
        </div>
        <Link
          href={ROUTES.DASHBOARD_STUDENT}
          className="hidden shrink-0 items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-bold text-[#1E293B] shadow-sm transition-all hover:border-[#CBD5E1] hover:bg-[#F8FAFC] sm:inline-flex"
        >
          &larr; Back to Overview
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="animate-pulse rounded-[12px] border border-[#E2E8F0] bg-white p-6"
            >
              <div className="mb-3 h-5 w-24 rounded-full bg-slate-200" />
              <div className="mb-2 h-5 w-3/4 rounded bg-slate-200" />
              <div className="mb-4 h-3 w-1/2 rounded bg-slate-200" />
              <div className="h-2 rounded-full bg-slate-200" />
              <div className="mt-5 h-10 rounded-xl bg-slate-200" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-[12px] border border-[#FECACA] bg-red-50 p-6 text-sm leading-6 text-red-700">
          Could not load your courses: {error}
        </div>
      ) : (
        <ContinueLearningSection
          courses={continueCourses}
          onCourseClick={(course) => handleContinueCourse(course)}
        />
      )}
    </div>
  );
}
