import type { LucideIcon } from "lucide-react";
import {
  Award,
  BarChart3,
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
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import { ROUTES } from "@/constants/routes";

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
  label: string;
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
    { key: "dashboard", label: "Overview", icon: LayoutGrid },
    {
      key: "academic-programme",
      label: "My Programme",
      icon: GraduationCap,
      href: ROUTES.STUDENT_ACADEMIC_PROGRAMME,
    },
    {
      key: "academic-courses",
      label: "My Academic Courses",
      icon: BookOpen,
      href: ROUTES.STUDENT_ACADEMIC_COURSES,
    },
    {
      key: "academic-progress",
      label: "Academic Progress",
      icon: TrendingUp,
      href: ROUTES.STUDENT_ACADEMIC_PROGRESS,
    },
    {
      key: "explore-courses",
      label: "Explore Courses",
      icon: Compass,
      href: ROUTES.COURSES,
    },
    {
      key: "enrollments",
      label: "My Enrollments",
      icon: FileCheck,
      href: ROUTES.STUDENT_ENROLLMENTS,
    },
    {
      key: "continue-learning",
      label: "Continue Learning",
      icon: Play,
      href: ROUTES.STUDENT_CONTINUE_LEARNING,
    },
    {
      key: "certificates",
      label: "Certificates",
      icon: Award,
      href: ROUTES.STUDENT_CERTIFICATES,
    },
    {
      key: "profile",
      label: "My Profile",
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
  parent: [{ key: "overview", label: "Overview", icon: Users }],
  institution: [
    { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { key: "invitations", label: "Invitations", icon: Mail },
    { key: "educator", label: "Educators", icon: Users },
    { key: "roles", label: "Roles & Permissions", icon: ShieldCheck },
    { key: "learners", label: "Learners", icon: GraduationCap },
    { key: "course-review", label: "Course Review", icon: FileCheck },
    { key: "parent", label: "Parent", icon: UserCheck },
    { key: "applications", label: "Applications", icon: FileText },
    { key: "academic", label: "Academic", icon: BookOpen },
    { key: "calendar", label: "Calendar", icon: CalendarDays },
    { key: "reports", label: "Reports", icon: BarChart3 },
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
      label: "Overview",
      items: [
        { key: "dashboard", label: "Overview", icon: LayoutGrid, href: ROUTES.DASHBOARD_STUDENT },
      ],
    },
    {
      label: "Academic Learning",
      items: [
        { key: "academic-programme", label: "My Programme", icon: GraduationCap, href: ROUTES.STUDENT_ACADEMIC_PROGRAMME },
        { key: "academic-courses", label: "My Academic Courses", icon: BookOpen, href: ROUTES.STUDENT_ACADEMIC_COURSES },
        { key: "academic-progress", label: "Academic Progress", icon: TrendingUp, href: ROUTES.STUDENT_ACADEMIC_PROGRESS },
      ],
    },
    {
      label: "Skills & Interests",
      items: [
        { key: "explore-courses", label: "Explore Courses", icon: Compass, href: ROUTES.COURSES },
        { key: "enrollments", label: "My Enrollments", icon: FileCheck, href: ROUTES.STUDENT_ENROLLMENTS, matchPrefix: true },
        { key: "continue-learning", label: "Continue Learning", icon: Play, href: ROUTES.STUDENT_CONTINUE_LEARNING },
        { key: "certificates", label: "Certificates", icon: Award, href: ROUTES.STUDENT_CERTIFICATES, matchPrefix: true },
      ],
    },
    {
      label: "My Profile",
      items: [
        { key: "profile", label: "My Profile", icon: UserCheck, href: ROUTES.STUDENT_PROFILE },
      ],
    },
  ],
  parent: [
    {
      label: "Main",
      items: [
        { key: "dashboard", label: "Dashboard", icon: LayoutGrid, href: ROUTES.DASHBOARD_PARENT },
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
      label: "Main",
      items: [
        { key: "dashboard", label: "Overview", icon: LayoutGrid, href: ROUTES.DASHBOARD_EDUCATOR },
        { key: "courses", label: "My Courses", icon: BookOpen, href: ROUTES.EDUCATOR_COURSES, matchPrefix: true },
        { key: "create", label: "Create Course", icon: Plus, href: ROUTES.EDUCATOR_COURSE_CREATE },
      ],
    },
    {
      label: "Insights",
      items: [
        { key: "analytics", label: "Earnings & Analytics", icon: BarChart3, href: ROUTES.EDUCATOR_ANALYTICS },
      ],
    },
  ],
  institution: [
    {
      label: "Main",
      items: [
        { key: "dashboard", label: "Dashboard", icon: LayoutDashboard, href: ROUTES.DASHBOARD_INSTITUTION },
        { key: "courses", label: "Browse Courses", icon: BookOpen, href: ROUTES.COURSES },
      ],
    },
  ],
};
