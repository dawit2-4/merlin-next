import type { LucideIcon } from "lucide-react";
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  CalendarDays,
  Compass,
  FileCheck,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LayoutGrid,
  Mail,
  Play,
  Plus,
  ShieldCheck,
  Star,
  TrendingUp,
  Trophy,
  UserCheck,
  Users,
} from "lucide-react";
import { ROUTES } from "@/constants/routes";
import type { TranslationKey } from "@/i18n/en";

export type ActiveRole = "student" | "parent" | "educator" | "institution";

/** Display label for each active role (Stitch voice: "Learner", not "student"). */
export const ROLE_LABELS: Record<ActiveRole, string> = {
  student: "Learner",
  parent: "Parent",
  educator: "Educator",
  institution: "Institution",
};

export interface NavItem {
  key: string;
  /** English label; also the fallback when no translation exists. */
  label: string;
  /** i18n key for the label; the shell renders t(labelKey) when set. */
  labelKey?: TranslationKey;
  icon: LucideIcon;
  /**
   * Real route. When absent, the item is an in-screen view key that the
   * owning dashboard screen handles itself (its tab state is unchanged).
   */
  href?: string;
  /**
   * When true, the AppShell fallback matcher also highlights this item
   * on nested routes below its href (longest-prefix match). Opt-in per
   * item, deliberately: a blanket prefix match would falsely highlight
   * the institution "Dashboard" on the course-review detail page
   * (/dashboard/institution/course-review/[id]), which is a different
   * section, not a nested dashboard view. Only list hubs whose nested
   * routes are detail views of the same list opt in.
   */
  matchPrefix?: boolean;
}

export interface NavGroup {
  label: string;
  labelKey?: TranslationKey;
  items: NavItem[];
}

/**
 * In-screen view navigation for each role's dashboard screen. These are the
 * exact tab keys the screens already switch on — the shell only renders
 * them; the screens keep owning their view state.
 *
 * Only roles whose dashboard screen owns in-screen tabs are listed here:
 * the educator screen has a single view (its classes grid) and uses the
 * route nav below, so there is no educator entry — the sidebar is the one
 * source of truth for educator navigation.
 */
export const DASHBOARD_VIEW_NAV: Partial<Record<ActiveRole, NavItem[]>> = {
  /**
   * Student sidebar (Priority 2). Two pillars, one unified account.
   * Only "dashboard" is an in-screen view (Overview); every other item
   * is a real route, so the screen's onSelect routes to it instead of
   * switching tabs. Academic Learning has no backend yet, so its three
   * items land on honest unavailable-state shells under
   * /dashboard/student/academic/* — never fake content, no buttons that
   * imply an action. "Explore Courses" and "Marketplace" are the same
   * destination (the public /courses catalogue), so there is a single
   * entry for it rather than two labels pointing at the same route.
   * The old "My Courses" in-screen view is gone: "My Enrollments"
   * (/student/enrollments) is the real route for it.
   */
  student: [
    { key: "dashboard", label: "Overview", labelKey: "nav.overview", icon: LayoutGrid },
    {
      key: "academic-programme",
      label: "My Programme", labelKey: "nav.myProgramme",
      icon: GraduationCap,
      href: ROUTES.STUDENT_ACADEMIC_PROGRAMME,
    },
    {
      key: "academic-courses",
      label: "My Academic Courses", labelKey: "nav.myAcademicCourses",
      icon: BookOpen,
      href: ROUTES.STUDENT_ACADEMIC_COURSES,
    },
    {
      key: "academic-progress",
      label: "Academic Progress", labelKey: "nav.academicProgress",
      icon: TrendingUp,
      href: ROUTES.STUDENT_ACADEMIC_PROGRESS,
    },
    {
      key: "explore-courses",
      label: "Explore Courses", labelKey: "nav.exploreCourses",
      icon: Compass,
      href: ROUTES.COURSES,
    },
    {
      key: "enrollments",
      label: "My Enrollments", labelKey: "nav.myEnrollments",
      icon: FileCheck,
      href: ROUTES.STUDENT_ENROLLMENTS,
    },
    {
      key: "continue-learning",
      label: "Continue Learning", labelKey: "nav.continueLearning",
      icon: Play,
      href: ROUTES.STUDENT_CONTINUE_LEARNING,
    },
    {
      key: "progress",
      label: "My Progress", labelKey: "nav.myProgress",
      icon: BarChart3,
      href: ROUTES.STUDENT_PROGRESS,
    },
    {
      key: "achievements",
      label: "Achievements", labelKey: "nav.achievements",
      icon: Trophy,
      href: ROUTES.STUDENT_ACHIEVEMENTS,
    },
    {
      key: "certificates",
      label: "Certificates", labelKey: "nav.certificates",
      icon: Award,
      href: ROUTES.STUDENT_CERTIFICATES,
    },
    {
      key: "reviews",
      label: "My Reviews", labelKey: "nav.myReviews",
      icon: Star,
      href: ROUTES.STUDENT_REVIEWS,
    },
    {
      key: "notifications",
      label: "Notifications", labelKey: "nav.notifications",
      icon: Bell,
      href: ROUTES.NOTIFICATIONS,
    },
    {
      key: "profile",
      label: "My Profile", labelKey: "nav.myProfile",
      icon: UserCheck,
      href: ROUTES.STUDENT_PROFILE,
    },
  ],
  /**
   * Parent dashboard has one real view (Overview): there is no
   * parent–child link endpoint and no linked-learner data, so
   * "Learner Progress", "Screen Time & Limits", "Teacher Messages",
   * "Safety & Controls" and "Settings" were dead tabs — clicking them
   * changed only the sidebar highlight while the content never changed.
   * They are not nav items at all now, matching the educator pattern
   * (only views with real content are listed).
   */
  parent: [{ key: "overview", label: "Overview", labelKey: "nav.overview", icon: Users }],
  institution: [
    { key: "dashboard", label: "Dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard },
    { key: "invitations", label: "Invitations", labelKey: "nav.invitations", icon: Mail },
    { key: "educator", label: "Educators", labelKey: "nav.educators", icon: Users },
    { key: "roles", label: "Roles & Permissions", labelKey: "nav.rolesPermissions", icon: ShieldCheck },
    { key: "learners", label: "Learners", labelKey: "nav.learners", icon: GraduationCap },
    { key: "course-review", label: "Course Review", labelKey: "nav.courseReview", icon: FileCheck },
    { key: "parent", label: "Parent", labelKey: "role.parent", icon: UserCheck },
    { key: "applications", label: "Applications", labelKey: "nav.applications", icon: FileText },
    { key: "academic", label: "Academic", labelKey: "nav.academic", icon: BookOpen },
    { key: "calendar", label: "Calendar", labelKey: "nav.calendar", icon: CalendarDays },
    { key: "reports", label: "Reports", labelKey: "nav.reports", icon: BarChart3 },
  ],
};

/**
 * Fallback route-based navigation, used by dashboard pages that do not
 * register their own in-screen views (for example the institution
 * course-review detail page). Only real routes are listed; the admin area
 * is intentionally excluded — it has its own separate login and shell.
 */
export const ROLE_ROUTE_NAV: Record<ActiveRole, NavGroup[]> = {
  student: [
    {
      label: "Overview", labelKey: "nav.overview",
      items: [
        { key: "dashboard", label: "Overview", labelKey: "nav.overview", icon: LayoutGrid, href: ROUTES.DASHBOARD_STUDENT },
      ],
    },
    {
      label: "Academic Learning", labelKey: "nav.academicLearning",
      items: [
        { key: "academic-programme", label: "My Programme", labelKey: "nav.myProgramme", icon: GraduationCap, href: ROUTES.STUDENT_ACADEMIC_PROGRAMME },
        { key: "academic-courses", label: "My Academic Courses", labelKey: "nav.myAcademicCourses", icon: BookOpen, href: ROUTES.STUDENT_ACADEMIC_COURSES },
        { key: "academic-progress", label: "Academic Progress", labelKey: "nav.academicProgress", icon: TrendingUp, href: ROUTES.STUDENT_ACADEMIC_PROGRESS },
      ],
    },
    {
      label: "Skills & Interests", labelKey: "nav.skillsInterests",
      items: [
        { key: "explore-courses", label: "Explore Courses", labelKey: "nav.exploreCourses", icon: Compass, href: ROUTES.COURSES },
        { key: "enrollments", label: "My Enrollments", labelKey: "nav.myEnrollments", icon: FileCheck, href: ROUTES.STUDENT_ENROLLMENTS, matchPrefix: true },
        { key: "continue-learning", label: "Continue Learning", labelKey: "nav.continueLearning", icon: Play, href: ROUTES.STUDENT_CONTINUE_LEARNING },
        { key: "progress", label: "My Progress", labelKey: "nav.myProgress", icon: BarChart3, href: ROUTES.STUDENT_PROGRESS },
        { key: "achievements", label: "Achievements", labelKey: "nav.achievements", icon: Trophy, href: ROUTES.STUDENT_ACHIEVEMENTS },
        { key: "certificates", label: "Certificates", labelKey: "nav.certificates", icon: Award, href: ROUTES.STUDENT_CERTIFICATES, matchPrefix: true },
        { key: "reviews", label: "My Reviews", labelKey: "nav.myReviews", icon: Star, href: ROUTES.STUDENT_REVIEWS },
      ],
    },
    {
      label: "Account", labelKey: "nav.account",
      items: [
        { key: "notifications", label: "Notifications", labelKey: "nav.notifications", icon: Bell, href: ROUTES.NOTIFICATIONS },
        { key: "profile", label: "My Profile", labelKey: "nav.myProfile", icon: UserCheck, href: ROUTES.STUDENT_PROFILE },
      ],
    },
  ],
  parent: [
    {
      label: "Main", labelKey: "nav.main",
      items: [
        { key: "dashboard", label: "Dashboard", labelKey: "nav.dashboard", icon: LayoutGrid, href: ROUTES.DASHBOARD_PARENT },
      ],
    },
  ],
  /**
   * Educator navigation — the single source of truth. The educator
   * dashboard screen does NOT register its own nav (it has one view),
   * so the shell always renders this route nav on every educator page,
   * including /dashboard/educator and all /educator/courses/** pages.
   *
   * No "Curriculum" item: there is no standalone curriculum route —
   * curriculum lives as a tab in the manage page and as the module
   * page, and "My Courses" is the curriculum hub (each course card →
   * Manage → Curriculum tab). A second item pointing at the same
   * /educator/courses destination would be a duplicate label, so it
   * is deliberately omitted (Dawit to rule on whether a distinct
   * curriculum destination should exist).
   *
   * No "My Profile" item: no educator profile route exists.
   *
   * "Earnings & Analytics" lands on an honest unavailable-state shell
   * (/dashboard/educator/analytics): no earnings/analytics endpoint
   * exists in the backend (only analytics *permission* rows in the
   * seeder), so the page states that plainly instead of faking data.
   */
  educator: [
    {
      label: "Main", labelKey: "nav.main",
      items: [
        { key: "dashboard", label: "Overview", labelKey: "nav.overview", icon: LayoutGrid, href: ROUTES.DASHBOARD_EDUCATOR },
        { key: "courses", label: "My Courses", labelKey: "nav.myCourses", icon: BookOpen, href: ROUTES.EDUCATOR_COURSES, matchPrefix: true },
        { key: "create", label: "Create Course", labelKey: "nav.createCourse", icon: Plus, href: ROUTES.EDUCATOR_COURSE_CREATE },
      ],
    },
    {
      label: "Insights", labelKey: "nav.insights",
      items: [
        { key: "analytics", label: "Earnings & Analytics", labelKey: "nav.earningsAnalytics", icon: BarChart3, href: ROUTES.EDUCATOR_ANALYTICS },
      ],
    },
  ],
  institution: [
    {
      label: "Main", labelKey: "nav.main",
      items: [
        { key: "dashboard", label: "Dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard, href: ROUTES.DASHBOARD_INSTITUTION },
        { key: "courses", label: "Browse Courses", labelKey: "nav.browseCourses", icon: BookOpen, href: ROUTES.COURSES },
      ],
    },
  ],
};
