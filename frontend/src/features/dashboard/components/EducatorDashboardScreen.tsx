"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  BookOpen,
  ChevronDown,
  Users,
  GraduationCap,
  Calendar,
  MessageSquare,
  Settings,
  Plus,
  ArrowRight,
  LogOut,
  FileCheck,
  TrendingUp,
  RefreshCw,
  Eye,
  Menu,
  X,
} from "lucide-react";
import { NotificationBell } from "@/features/notification/components/NotificationBell";
import { authService } from "@/features/auth/services/authService";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services/courseService";
import { StatusBadge } from "@/features/course/components/StatusBadge";
import type { Course } from "@/types/course";
import { ROUTES } from "@/constants/routes";
import { Logo } from "@/components/shared/Logo";

interface EducatorDashboardScreenProps {
  onLogout?: () => void;
}

export const EducatorDashboardScreen: React.FC<EducatorDashboardScreenProps> = ({
  onLogout,
}) => {
  const router = useRouter();
  const { user, activeRole, isAuthenticated } = useAuth();

  const [activeTab, setActiveTab] = useState("classes");
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Real educator courses
  const [courses, setCourses] = useState<Course[]>([]);
  const [coursesLoading, setCoursesLoading] = useState<boolean>(false);

  const handleSignOut = () => {
    authService.logout();
    if (onLogout) {
      onLogout();
    } else {
      window.location.href = "/login";
    }
  };

  // Fetch the authenticated educator's own courses from the backend.
  // The educator-scoped list returns every status (draft through
  // published); the backend only forces published-only for public,
  // unscoped browsing, so an admin-approved course arrives here with
  // status "published".
  const fetchCourses = useCallback(async () => {
    if (!isAuthenticated || activeRole !== "educator" || !user?.id) return;

    setCoursesLoading(true);
    try {
      const res = await courseService.listCourses({
        educator_id: user.id,
        limit: 100,
      });
      setCourses(res.courses || []);
    } catch (err) {
      console.warn("Could not fetch educator courses:", err);
      setCourses([]);
    } finally {
      setCoursesLoading(false);
    }
  }, [isAuthenticated, activeRole, user?.id]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  // Approval happens in another session (institution / platform admin), so
  // the dashboard must not rely on a single mount-time fetch: refetch when
  // the tab regains focus so a course approved while the educator was away
  // shows up as Published without a manual reload. A full page refresh
  // also re-runs the mount fetch above, so refresh preserves the status.
  useEffect(() => {
    const handleFocus = () => {
      fetchCourses();
    };
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [fetchCourses]);

  // Stats are computed from the real course list only. The two review
  // stages are counted separately — institution approval moves a course
  // from inst_pending_review to pending_review, and that move must be
  // visible here. They used to be summed into one "In Review" card, so
  // an institution approval changed nothing on this screen even though
  // the backend status had changed.
  const stats = useMemo(
    () => ({
      total: courses.length,
      published: courses.filter((c) => c.status === "published").length,
      awaitingInstitution: courses.filter(
        (c) => c.status === "inst_pending_review",
      ).length,
      awaitingPlatform: courses.filter(
        (c) => c.status === "pending_review",
      ).length,
      draft: courses.filter((c) => c.status === "draft").length,
    }),
    [courses],
  );

  const navItems = [
    { key: "classes", label: "My Classes", icon: Users },
    { key: "curriculum", label: "Curriculum & Lessons", icon: BookOpen },
    { key: "assignments", label: "Assignments & Grading", icon: FileCheck },
    { key: "analytics", label: "Class Analytics", icon: TrendingUp },
    { key: "schedule", label: "Timetable & Calendar", icon: Calendar },
    { key: "messages", label: "Parent & Student Chat", icon: MessageSquare },
    { key: "settings", label: "Settings", icon: Settings },
  ];

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full py-6 px-4">
      <div>
        <div className="flex items-center justify-between px-3.5 mb-3">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Navigation
          </span>
          {isMobileMenuOpen && (
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(false)}
              className="lg:hidden p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setActiveTab(item.key);
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-[13px] font-semibold transition-all cursor-pointer ${
                  isActive
                    ? "bg-[#FF6000] text-white shadow-md shadow-orange-500/20 font-bold"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="pt-6">
          <button
            type="button"
            onClick={() => router.push(ROUTES.EDUCATOR_COURSES)}
            className="w-full py-3 px-3.5 rounded-2xl bg-[#FF6000] hover:bg-[#E85500] text-white text-xs font-bold shadow-md shadow-orange-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Lesson</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* 1. Top Navigation Bar */}
      <header className="bg-white border-b border-slate-200/80 sticky top-0 z-30 px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            className="p-2 -ml-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 lg:hidden transition-colors"
            aria-label="Open sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>
          <Logo size="md" />
          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-200/70 px-2.5 py-1 rounded-full">
            <BookOpen className="w-3 h-3 text-blue-600" />
            <span>Educator Suite</span>
          </span>
        </div>

        {/* Right Header Controls */}
        <div className="flex items-center gap-4">
          {/* Notification Bell — real notifications from the API, including
              course lifecycle events (submitted / approved / rejected /
              revisions / published) sent to the educator by the backend. */}
          <NotificationBell />

          {/* User Profile Chip */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200/80 transition-colors cursor-pointer"
            >
              <div className="w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center shadow-sm">
                <BookOpen className="w-3.5 h-3.5" />
              </div>
              <div className="text-left text-xs leading-tight hidden sm:block">
                <span className="font-bold text-slate-800 block truncate max-w-[120px]">
                  Instructor Account
                </span>
                <span className="text-[10px] text-slate-500">
                  Mathematics & Science
                </span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {/* Profile Dropdown */}
            {isProfileMenuOpen && (
              <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in slide-in-from-top-2">
                <div className="px-4 py-2 border-b border-slate-100">
                  <p className="text-xs font-bold text-slate-900">Educator Portal</p>
                  <p className="text-[10px] text-slate-500">Department: STEM</p>
                </div>
                <Link
                  href="/select-profile"
                  className="block px-4 py-2 text-xs text-[#FF6000] hover:bg-orange-50 font-semibold transition-colors"
                >
                  Switch Profile
                </Link>
                <Link
                  href="/account-setup"
                  className="block px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 font-medium transition-colors"
                >
                  + Add New Profile
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full text-left px-4 py-2 text-xs text-red-600 hover:bg-red-50 font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Layout Container */}
      <div className="flex-1 flex w-full">
        {/* Desktop Sidebar Nav */}
        <aside className="w-60 xl:w-64 bg-white border-r border-slate-200/80 hidden lg:block shrink-0 h-[calc(100vh-61px)] sticky top-[61px] overflow-y-auto">
          {sidebarContent}
        </aside>

        {/* Mobile Sidebar Drawer */}
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <aside className="fixed inset-y-0 left-0 w-64 sm:w-72 bg-white shadow-2xl flex flex-col z-50 animate-in slide-in-from-left duration-200">
              {sidebarContent}
            </aside>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-6 sm:space-y-7 w-full overflow-y-auto">
          {/* Educator Welcome Banner */}
          <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-xl">
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-blue-300 backdrop-blur-sm mb-3">
                  <GraduationCap className="w-3 h-3 text-blue-300" />
                  Educator Workspace
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Welcome, Instructor!
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  Manage your courses, track student analytics, and review assignments.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <Link
                  href="/select-profile"
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition-all cursor-pointer backdrop-blur-sm"
                >
                  Switch Profile
                </Link>
                <button
                  type="button"
                  onClick={() => router.push(ROUTES.EDUCATOR_COURSE_CREATE)}
                  className="px-4 py-2.5 rounded-xl bg-[#FF6000] hover:bg-[#E85500] text-white text-xs font-bold shadow-lg shadow-orange-500/30 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Course</span>
                </button>
              </div>
            </div>

            {/* Quick Metrics — real counts from the educator's courses */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mt-6 pt-6 border-t border-white/10">
              <div className="bg-white/5 rounded-2xl p-3 border border-white/10">
                <p className="text-[10px] text-slate-400 font-medium">Courses Published</p>
                <p className="text-base sm:text-lg font-bold text-white mt-0.5">
                  {stats.published} {stats.published === 1 ? "Course" : "Courses"}
                </p>
                <p className="text-[10px] text-emerald-400 mt-0.5">Live for learners</p>
              </div>
              <div className="bg-white/5 rounded-2xl p-3 border border-white/10">
                <p className="text-[10px] text-slate-400 font-medium">Awaiting Institution Review</p>
                <p className="text-base sm:text-lg font-bold text-white mt-0.5">
                  {stats.awaitingInstitution} {stats.awaitingInstitution === 1 ? "Course" : "Courses"}
                </p>
                <p className="text-[10px] text-amber-300 mt-0.5">With your institution</p>
              </div>
              <div className="bg-white/5 rounded-2xl p-3 border border-white/10">
                <p className="text-[10px] text-slate-400 font-medium">Awaiting Platform Approval</p>
                <p className="text-base sm:text-lg font-bold text-white mt-0.5">
                  {stats.awaitingPlatform} {stats.awaitingPlatform === 1 ? "Course" : "Courses"}
                </p>
                <p className="text-[10px] text-amber-300 mt-0.5">With the platform admin</p>
              </div>
              <div className="bg-white/5 rounded-2xl p-3 border border-white/10">
                <p className="text-[10px] text-slate-400 font-medium">Draft Courses</p>
                <p className="text-base sm:text-lg font-bold text-white mt-0.5">
                  {stats.draft} {stats.draft === 1 ? "Course" : "Courses"}
                </p>
                <p className="text-[10px] text-blue-300 mt-0.5">Not yet submitted</p>
              </div>
              <div className="bg-white/5 rounded-2xl p-3 border border-white/10">
                <p className="text-[10px] text-slate-400 font-medium">Total Courses</p>
                <p className="text-base sm:text-lg font-bold text-white mt-0.5">
                  {stats.total} {stats.total === 1 ? "Course" : "Courses"}
                </p>
                <p className="text-[10px] text-emerald-400 mt-0.5">Across all statuses</p>
              </div>
            </div>
          </div>

          {/* Active Classes Grid */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">Your Active Classes</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={fetchCourses}
                  disabled={coursesLoading}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${coursesLoading ? "animate-spin" : ""}`}
                  />
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={() => router.push(ROUTES.EDUCATOR_COURSES)}
                  className="text-xs font-semibold text-[#FF6000] hover:underline"
                >
                  View all &rarr;
                </button>
              </div>
            </div>

            {coursesLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm animate-pulse">
                    <h3 className="text-base font-bold text-slate-200">Loading course…</h3>
                  </div>
                ))}
              </div>
            ) : courses.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 border border-slate-200/80 shadow-sm text-center">
                <p className="text-slate-500 text-sm">No courses found.</p>
                <p className="text-xs text-slate-400 mt-1">
                  Create your first course to get started.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {courses.map((course) => (
                  <div
                    key={course.id}
                    className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full uppercase tracking-wider">
                        {course.level}
                      </span>
                      <StatusBadge status={course.status} size="sm" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{course.title}</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Created {new Date(course.created_at).toLocaleDateString()}
                    </p>

                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div className="text-xs min-w-0">
                        <span className="text-slate-400">Course ID: </span>
                        <span className="text-slate-800 font-bold text-xs truncate max-w-[120px]">
                          {course.id.slice(0, 8)}…
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <Link
                          href={
                            course.status === "published"
                              ? ROUTES.COURSE_DETAIL(course.id)
                              : ROUTES.COURSE_PREVIEW(course.id)
                          }
                          className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-[#C2410C] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>
                            {course.status === "published"
                              ? "View Course"
                              : "Preview"}
                          </span>
                        </Link>
                        <Link
                          href={ROUTES.EDUCATOR_COURSE_MANAGE(course.id)}
                          className="text-xs font-bold text-[#FF6000] hover:text-[#E85500] flex items-center gap-1 cursor-pointer"
                        >
                          <span>Manage Class</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Pending Submissions to Grade */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 mb-4">Submissions Ready for Review</h2>
            <div className="divide-y divide-slate-100">
              <div className="py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-orange-100 text-[#FF6000] flex items-center justify-center font-bold text-xs">
                    SP
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">Sarah Parker</p>
                    <p className="text-[11px] text-slate-500">Algebra Linear Equations Quiz • Grade 6</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => alert("Grading Sarah Parker's submission...")}
                  className="px-3.5 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#FF6000] font-semibold text-xs transition-colors cursor-pointer"
                >
                  Review
                </button>
              </div>

              <div className="py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs">
                    MK
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">Michael Kebede</p>
                    <p className="text-[11px] text-slate-500">Plant Cells Experiment Lab Report • Grade 6</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => alert("Grading Michael Kebede's submission...")}
                  className="px-3.5 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#FF6000] font-semibold text-xs transition-colors cursor-pointer"
                >
                  Review
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
