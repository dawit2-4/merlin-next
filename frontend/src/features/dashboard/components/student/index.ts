export * from "./StudentHeader";
export * from "./StudentHeroBanner";
export * from "./StudentStatsRow";
export * from "./ContinueLearningSection";
export * from "./StudentDeadlinesCard";
export * from "./StudentCalendarWidget";
export * from "./StudentRecentActivity";
export * from "./StudentVerificationBanner";
export * from "./AcademicUnavailable";
export * from "./continueLearning";

/**
 * In-screen view keys owned by StudentDashboardScreen. Only the
 * Overview view remains: every other student nav item is a real route
 * (see config/navigation.ts). The old "my-courses" view was replaced
 * by the real /student/enrollments route, and the dead "achievements" /
 * "schedule" / "messages" / "assignments" keys lived on the deleted
 * dead sidebar component.
 */
export type StudentNavKey = "dashboard";
