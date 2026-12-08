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
} from "./student";
import type { StudentNavKey } from "./student";
import { DASHBOARD_VIEW_NAV } from "@/config/navigation";
import { useDashboardNav } from "@/components/layout/DashboardNavContext";
import { authService } from "@/features/auth/services/authService";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services/courseService";
import type { Course, Enrollment } from "@/types/course";
import { ROUTES } from "@/constants/routes";
import { EnrolledCourse, type RecentActivityItem } from "../types/student";
import { EmptyState } from "@/features/course/components";

export const StudentDashboardScreen: React.FC = () => {
  const router = useRouter();
  const { user, activeRole, isAuthenticated } = useAuth();

  // Student profile states — "Learner" is a generic label shown only
  // until the signed-in learner's real profile has loaded.
  const [studentName, setStudentName] = useState("Learner");
  const [studentGrade, setStudentGrade] = useState("Pro Student");
  const [activeTab, setActiveTab] = useState<StudentNavKey>("dashboard");

  // Publish this screen's navigation to the shared AppShell. The shell
  // renders the sidebar; this screen keeps owning its view state.
  const activeTabLabel =
    DASHBOARD_VIEW_NAV.student.find((item) => item.key === activeTab)?.label ??
    "Dashboard";
  useDashboardNav({
    items: DASHBOARD_VIEW_NAV.student,
    activeKey: activeTab,
    onSelect: (key) => setActiveTab(key as StudentNavKey),
    title: activeTabLabel,
  });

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

  const handleViewSchedule = () => {
    setActiveTab("schedule");
  };

  // Map real enrollments to EnrolledCourse[] for ContinueLearningSection
  // Filter out enrollments with missing/unpublished course records
  const levelGradient: Record<string, string> = {
    beginner: "from-emerald-900 via-[#064E3B] to-[#065F46]",
    intermediate: "from-blue-900 via-[#1E3A8A] to-[#1E40AF]",
    advanced: "from-slate-900 via-[#0B1528] to-[#0A2540]",
  };

  const continueCourses: EnrolledCourse[] = enrollments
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
          levelGradient[course.level] || levelGradient.beginner,
      };
    })
    .filter(Boolean) as EnrolledCourse[];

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

          {activeTab === "dashboard" && (
            <>
              <StudentHeroBanner
                studentName={studentName}
                onContinueLearning={() => handleContinueCourse()}
                onViewSchedule={handleViewSchedule}
              />

              <StudentStatsRow
                coursesEnrolled={coursesEnrolledCount}
                completed={completedCount}
              />

              <ContinueLearningSection
                courses={continueCourses}
                onCourseClick={(course) => handleContinueCourse(course)}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 pt-1">
                {/* No deadline destination exists, so the card is
                    non-interactive and shows an honest empty state. */}
                <StudentDeadlinesCard />

                <StudentCalendarWidget />

                <StudentRecentActivity activities={recentActivities} />
              </div>
            </>
          )}

          {activeTab === "my-courses" && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                    My Enrolled Courses
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Manage and continue your active curriculum programs
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("dashboard")}
                  className="px-4 py-2 text-xs font-bold text-[#0D7A53] hover:bg-emerald-50 rounded-xl transition-colors"
                >
                  &larr; Back to Dashboard
                </button>
              </div>

              <ContinueLearningSection
                courses={continueCourses}
                onCourseClick={(course) => handleContinueCourse(course)}
              />
            </div>
          )}

          {activeTab === "achievements" && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                    Achievements & Badges
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Your learning milestones and competency awards
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("dashboard")}
                  className="px-4 py-2 text-xs font-bold text-[#0D7A53] hover:bg-emerald-50 rounded-xl transition-colors"
                >
                  &larr; Back to Dashboard
                </button>
              </div>

              {/* No achievement/badge endpoint exists, so no earned
                  achievements can be verified. Show an honest empty
                  state instead of invented badges. */}
              <EmptyState
                title="No achievements yet"
                description="Achievements and badges will appear here once you earn them."
              />
            </div>
          )}

          {activeTab === "schedule" && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                    Schedule & Deadlines
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Plan study sessions and track upcoming assignment due dates
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("dashboard")}
                  className="px-4 py-2 text-xs font-bold text-[#0D7A53] hover:bg-emerald-50 rounded-xl transition-colors"
                >
                  &larr; Back to Dashboard
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <StudentCalendarWidget />
                <StudentDeadlinesCard />
              </div>
            </div>
          )}

          {activeTab === "messages" && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                    Messages & Notifications
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Direct discussions with course instructors and peer study
                    groups
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("dashboard")}
                  className="px-4 py-2 text-xs font-bold text-[#0D7A53] hover:bg-emerald-50 rounded-xl transition-colors"
                >
                  &larr; Back to Dashboard
                </button>
              </div>

              {/* No messaging endpoint exists, so no instructor messages
                  can be shown. Show an honest empty state instead of
                  invented messages. */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
                <EmptyState
                  title="No messages yet"
                  description="Messages from your instructors will appear here."
                />
              </div>
            </div>
          )}

          {activeTab === "assignments" && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                    Assignments & Projects
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Track homework, project milestones, and submissions
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("dashboard")}
                  className="px-4 py-2 text-xs font-bold text-[#0D7A53] hover:bg-emerald-50 rounded-xl transition-colors"
                >
                  &larr; Back to Dashboard
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <StudentDeadlinesCard />
                <StudentRecentActivity activities={recentActivities} />
              </div>
            </div>
          )}
    </div>
  );
};
