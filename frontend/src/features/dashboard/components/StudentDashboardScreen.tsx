"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  StudentHeader,
  StudentSidebar,
  StudentNavKey,
  StudentHeroBanner,
  StudentStatsRow,
  ContinueLearningSection,
  StudentDeadlinesCard,
  StudentCalendarWidget,
  StudentRecentActivity,
  StudentVerificationBanner,
} from "./student";
import { authService } from "@/features/auth/services/authService";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services/courseService";
import type { Course, Enrollment } from "@/types/course";
import { ROUTES } from "@/constants/routes";
import { EnrolledCourse } from "../types/student";

interface StudentDashboardScreenProps {
  onLogout?: () => void;
}

export const StudentDashboardScreen: React.FC<StudentDashboardScreenProps> = ({
  onLogout,
}) => {
  const router = useRouter();
  const { user, activeRole, isAuthenticated } = useAuth();

  // Student profile states - default to the reference design name Rezaul Tuhin
  const [studentName, setStudentName] = useState("Rezaul Tuhin");
  const [studentGrade, setStudentGrade] = useState("Pro Student");
  const [activeTab, setActiveTab] = useState<StudentNavKey>("dashboard");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Verification state from database
  const [isVerified, setIsVerified] = useState<boolean>(true);
  const [verificationStatus, setVerificationStatus] =
    useState<string>("approved");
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

  const handleLogout = () => {
    authService.logout();
    if (onLogout) {
      onLogout();
    } else {
      router.push("/login");
    }
  };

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

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-slate-800 flex flex-col font-sans antialiased selection:bg-emerald-500 selection:text-white">
      <StudentHeader
        studentName={studentName}
        studentGrade={studentGrade}
        onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        onLogout={handleLogout}
      />

      <div className="flex-1 flex w-full">
        <StudentSidebar
          activeTab={activeTab}
          onTabChange={(tab) => setActiveTab(tab)}
          isMobileOpen={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
        />

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-6 sm:space-y-7 overflow-y-auto">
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

              <StudentStatsRow />

              <ContinueLearningSection
                courses={continueCourses}
                onCourseClick={(course) => handleContinueCourse(course)}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 pt-1">
                <StudentDeadlinesCard
                  onDeadlineClick={(item) =>
                    alert(`Opening assignment: ${item.title}`)
                  }
                />

                <StudentCalendarWidget />

                <StudentRecentActivity />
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

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-6 rounded-2xl bg-white border border-slate-200/80 text-center space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-500 mx-auto flex items-center justify-center text-2xl font-black">
                    🔥
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    12-Day Streak Champion
                  </h3>
                  <p className="text-xs text-slate-500">
                    Maintained consistent daily learning progress for 12 days in
                    a row.
                  </p>
                </div>

                <div className="p-6 rounded-2xl bg-white border border-slate-200/80 text-center space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center text-2xl font-black">
                    🎓
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    Course Master
                  </h3>
                  <p className="text-xs text-slate-500">
                    Successfully completed 9 core courses with passing quiz
                    evaluations.
                  </p>
                </div>

                <div className="p-6 rounded-2xl bg-white border border-slate-200/80 text-center space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 mx-auto flex items-center justify-center text-2xl font-black">
                    ⏱️
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    Century Club
                  </h3>
                  <p className="text-xs text-slate-500">
                    Surpassed 120+ active learning hours on the platform.
                  </p>
                </div>
              </div>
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

              <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
                  <div className="w-10 h-10 rounded-full bg-emerald-700 text-white font-bold text-xs flex items-center justify-center">
                    SM
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">
                      Sara Mitchell (Instructor)
                    </h4>
                    <p className="text-xs text-slate-500">
                      Your feedback on React Module 3 submission has been
                      posted.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
                  <div className="w-10 h-10 rounded-full bg-blue-700 text-white font-bold text-xs flex items-center justify-center">
                    JO
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">
                      James Okafor (Instructor)
                    </h4>
                    <p className="text-xs text-slate-500">
                      Office hours are open tomorrow at 3:00 PM for UX case
                      study review.
                    </p>
                  </div>
                </div>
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
                <StudentRecentActivity />
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
