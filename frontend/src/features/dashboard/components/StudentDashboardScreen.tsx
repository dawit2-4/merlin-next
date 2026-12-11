"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  StudentHeroBanner,
  StudentStatsRow,
  ContinueLearningSection,
  StudentDeadlinesCard,
  StudentCalendarWidget,
  StudentRecentActivity,
  StudentVerificationBanner,
  mapEnrollmentsToContinueCourses,
} from "./student";
import { authService } from "@/features/auth/services/authService";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services/courseService";
import type { Course, Enrollment } from "@/types/course";
import { ROUTES } from "@/constants/routes";
import { EnrolledCourse, type RecentActivityItem } from "../types/student";

export const StudentDashboardScreen: React.FC = () => {
  const router = useRouter();
  const { user, activeRole, isAuthenticated } = useAuth();

  // Student profile states — "Learner" is a generic label shown only
  // until the signed-in learner's real profile has loaded.
  const [studentName, setStudentName] = useState("Learner");
  const [studentGrade, setStudentGrade] = useState("Pro Student");

  // Verification state from database — default to unverified / pending
  // until the learner profile fetch resolves.
  const [isVerified, setIsVerified] = useState<boolean>(false);
  const [verificationStatus, setVerificationStatus] =
    useState<string>("pending");
  const [verificationNote, setVerificationNote] = useState<string>("");
  const [docType, setDocType] = useState<string>("");

  // Real enrollment + course data for Continue Learning
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [coursesById, setCoursesById] = useState<Record<string, Course>>({});
  const [educatorNames, setEducatorNames] = useState<Record<string, string>>(
    {},
  );

  useEffect(() => {
    // 1. Read existing local storage preferences
    if (typeof window !== "undefined") {
      const savedName = localStorage.getItem("adadinext_student_name");
      const savedGrade = localStorage.getItem("adadinext_student_grade");
      if (savedName) setStudentName(savedName);
      if (savedGrade) setStudentGrade(savedGrade);
    }

    // 2. Fetch authenticated learner profile if session is active
    const session = authService.getStoredSession();
    if (session.user) {
      authService
        .getUser(session.user.id)
        .then((u) => {
          if (u.learner_profile) {
            const lp = u.learner_profile;
            if (lp.first_name && lp.last_name) {
              setStudentName(`${lp.first_name} ${lp.last_name}`);
            }
            if (lp.grade_level) {
              setStudentGrade(`${lp.grade_level} Student`);
            }
            setIsVerified(!!lp.grade_level_verified);
            setVerificationStatus(
              lp.verification_status ||
                (lp.grade_level_verified ? "approved" : "pending"),
            );
            setVerificationNote(lp.verification_notes || "");
            setDocType(lp.verification_document_type || "Certificate");
          }
        })
        .catch(() => {
          // Keep default UI placeholders
        });
    }

    // 3. Fetch real enrollment + course data for Continue Learning
    if (isAuthenticated && activeRole === "student" && user?.id) {
      Promise.all([
        courseService.listEnrollments(),
        courseService.listCourses({ limit: 100 }),
      ])
        .then(([enrollmentList, courseList]) => {
          setEnrollments(enrollmentList);

          const byId: Record<string, Course> = {};
          courseList.courses.forEach((c) => {
            byId[c.id] = c;
          });
          setCoursesById(byId);

          // Fetch educator names for matched courses (cache by educator_id)
          const educatorIds = new Set<string>();
          enrollmentList.forEach((e) => {
            const course = byId[e.course_id];
            if (course && course.educator_id) {
              educatorIds.add(course.educator_id);
            }
          });

          const namePromises: Promise<void>[] = [];
          educatorIds.forEach((eduId) => {
            namePromises.push(
              authService
                .getUser(eduId)
                .then((eduUser) => {
                  const name =
                    eduUser.educator_profile?.display_name || eduUser.email;

                  setEducatorNames((prev) => ({
                    ...prev,
                    [eduId]: name,
                  }));
                })
                .catch(() => {
                  // Leave educator name unset if lookup fails
                }),
            );
          });

          return Promise.all(namePromises);
        })
        .catch((err) => {
          console.warn("Could not fetch enrollment data:", err);
        });
    }
  }, [isAuthenticated, activeRole, user?.id]);

  const handleContinueCourse = (course?: EnrolledCourse) => {
    if (!course) {
      router.push(ROUTES.STUDENT_CONTINUE_LEARNING);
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


  // Map real enrollments to EnrolledCourse[] for ContinueLearningSection
  // via the shared mapper (also used by /student/continue-learning).
  // Filter out enrollments with missing/unpublished course records.
  const continueCourses: EnrolledCourse[] = mapEnrollmentsToContinueCourses(
    enrollments,
    coursesById,
    educatorNames,
  );

  // Real enrollment counts for the stats row — from
  // courseService.listEnrollments(), no invented figures.
  const coursesEnrolledCount = enrollments.length;
  const completedCount = enrollments.filter(
    (e) => e.status === "completed",
  ).length;

  // Real recent activity derived only from verified enrollment fields
  // (Enrollment.enrolled_at / completed_at and the enrolled course title).
  // No quiz, assignment, hours, or streak data exists, so nothing else
  // is shown here.
  const recentActivities: RecentActivityItem[] = enrollments
    .map(
      (
        enrollment,
      ): { item: RecentActivityItem; sortKey: number } | null => {
      const course = coursesById[enrollment.course_id];
      if (!course) return null;
      const isCompleted = enrollment.status === "completed";
      const dateStr = isCompleted
        ? enrollment.completed_at
        : enrollment.enrolled_at;
      const date = dateStr ? new Date(dateStr) : null;
      const validDate =
        date && !Number.isNaN(date.getTime()) ? date : null;
      return {
        item: {
          id: enrollment.id,
          action: isCompleted ? "Completed" : "Enrolled in",
          detail: course.title,
          timestamp: validDate
            ? validDate.toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : "",
          type: "completed" as const,
        },
        sortKey: validDate ? validDate.getTime() : 0,
      };
    })
    .filter(
      (entry): entry is { item: RecentActivityItem; sortKey: number } =>
        entry !== null,
    )
    .sort((a, b) => b.sortKey - a.sortKey)
    .slice(0, 5)
    .map((entry) => entry.item);

  return (
    <div className="space-y-6 sm:space-y-7">
      <StudentVerificationBanner
        isVerified={isVerified}
        status={verificationStatus}
        notes={verificationNote}
        documentType={docType}
        gradeLevel={studentGrade}
      />

      <StudentHeroBanner
        studentName={studentName}
        onContinueLearning={() => handleContinueCourse()}
      />

      {/* Skills & Interests pillar — Phase 3 content, unchanged
          in behaviour: real stats, real Continue Learning, real
          enrollments. Only the pillar heading is new. */}
      <section aria-label="Skills and Interests" className="space-y-6 sm:space-y-7">
                <div>
                  <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[#1E293B] leading-tight">
                    Skills &amp; Interests
                  </h2>
                  <p className="text-xs sm:text-[13px] text-[#64748B] font-normal mt-0.5">
                    Courses from the marketplace — enroll, learn, and earn
                    certificates
                  </p>
                </div>

                <StudentStatsRow
                  coursesEnrolled={coursesEnrolledCount}
                  completed={completedCount}
                />

                <ContinueLearningSection
                  courses={continueCourses}
                  onCourseClick={(course) => handleContinueCourse(course)}
                />
              </section>

              {/* Academic Learning pillar — no academic backend exists
                  yet (no programmes, subjects, or progress), so this is
                  an honest empty state, not content. No buttons that
                  imply an action; the link goes to the real My
                  Programme shell. */}
              <section aria-label="Academic Learning" className="space-y-4">
                <div>
                  <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[#1E293B] leading-tight">
                    Academic Learning
                  </h2>
                  <p className="text-xs sm:text-[13px] text-[#64748B] font-normal mt-0.5">
                    Structured programmes by educational level
                  </p>
                </div>

                <div className="rounded-[12px] bg-white border border-[#E2E8F0] p-6">
                  <p className="text-sm font-bold text-[#1E293B]">
                    Academic Learning is not available yet
                  </p>
                  <p className="mt-1 text-sm text-[#64748B] leading-relaxed">
                    Programmes, subjects, and progress will appear here
                    once academic content is published.
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      router.push(ROUTES.STUDENT_ACADEMIC_PROGRAMME)
                    }
                    className="mt-3 text-xs sm:text-sm font-bold text-[#C2410C] hover:text-[#C2410C]"
                  >
                    View My Programme &rarr;
                  </button>
                </div>
              </section>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 pt-1">
                {/* No deadline destination exists, so the card is
                    non-interactive and shows an honest empty state. */}
                <StudentDeadlinesCard />

                <StudentCalendarWidget />

                <StudentRecentActivity activities={recentActivities} />
              </div>
    </div>
  );
};
