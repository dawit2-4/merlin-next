import type { LucideIcon } from "lucide-react";
import {
  Award,
  BarChart3,
  BookOpen,
  CalendarDays,
  FileCheck,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LayoutGrid,
  Mail,
  MessageSquare,
  Settings,
  ShieldCheck,
  TrendingUp,
  Clock,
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
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

/**
 * In-screen view navigation for each role's dashboard screen. These are the
 * exact tab keys the screens already switch on — the shell only renders
 * them; the screens keep owning their view state.
 */
export const DASHBOARD_VIEW_NAV: Record<ActiveRole, NavItem[]> = {
  student: [
    { key: "dashboard", label: "Dashboard", icon: LayoutGrid },
    { key: "my-courses", label: "My Courses", icon: BookOpen },
  ],
  parent: [
    { key: "overview", label: "Overview", icon: Users },
    { key: "progress", label: "Learner Progress", icon: TrendingUp },
    { key: "limits", label: "Screen Time & Limits", icon: Clock },
    { key: "messages", label: "Teacher Messages", icon: MessageSquare },
    { key: "safety", label: "Safety & Controls", icon: ShieldCheck },
    { key: "settings", label: "Settings", icon: Settings },
  ],
  /**
   * Educator dashboard views. Only views with real content are listed:
   * "Assignments & Grading", "Class Analytics", "Timetable & Calendar",
   * "Parent & Student Chat" and "Settings" have no backend and no
   * content on the educator dashboard, so they are not nav items at all
   * (no dead tabs, no "coming soon"). "Curriculum & Lessons" is a real
   * route — My Courses, where the curriculum is managed — not a second
   * in-screen view, so it carries an href and the dashboard screen
   * routes to it instead of switching tabs.
   *
   * Learner keys are kept as-is: StudentDashboardScreen renders
   * distinct honest content for each (dashboard, my-courses, and honest
   * empty states / real widgets for achievements, schedule, messages
   * and assignments), so none of them is a dead tab.
   */
  educator: [
    { key: "classes", label: "My Classes", icon: Users },
    {
      key: "curriculum",
      label: "Curriculum & Lessons",
      icon: BookOpen,
      href: ROUTES.EDUCATOR_COURSES,
    },
  ],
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
      label: "Main",
      items: [
        { key: "dashboard", label: "Dashboard", icon: LayoutGrid, href: ROUTES.DASHBOARD_STUDENT },
        { key: "enrollments", label: "My Enrollments", icon: BookOpen, href: ROUTES.STUDENT_ENROLLMENTS },
        { key: "certificates", label: "Certificates", icon: Award, href: ROUTES.STUDENT_CERTIFICATES },
        { key: "courses", label: "Browse Courses", icon: GraduationCap, href: ROUTES.COURSES },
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
  educator: [
    {
      label: "Main",
      items: [
        { key: "dashboard", label: "Dashboard", icon: LayoutGrid, href: ROUTES.DASHBOARD_EDUCATOR },
        { key: "courses", label: "My Courses", icon: BookOpen, href: ROUTES.EDUCATOR_COURSES },
        { key: "create", label: "Create Course", icon: FileCheck, href: ROUTES.EDUCATOR_COURSE_CREATE },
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
