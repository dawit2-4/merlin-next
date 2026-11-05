export type DashboardRole = "student" | "educator" | "parent";

export interface StudentStats {
  coursesEnrolled: number;
  coursesEnrolledTrend: string;
  completed: number;
  completedTrend: string;
  hoursLearned: number;
  hoursLearnedTrend: string;
  avgQuizScore: number;
  avgQuizScoreTrend: string;
}

export interface EnrolledCourse {
  id: string;
  title: string;
  category: "Development" | "Design" | "Data" | string;
  categoryBadgeColor?: string;
  instructor: string;
  instructorAvatar?: string;
  progressPercent: number;
  thumbnailType: "react" | "design" | "data" | "generic";
  thumbnailGradient: string;
  lessonsCompleted?: number;
  totalLessons?: number;
}

export interface DeadlineItem {
  id: string;
  title: string;
  courseTitle: string;
  dueDate: string;
  dueBadge: string;
  dueBadgeType: "urgent" | "warning" | "normal";
  iconType: "code" | "design" | "document";
}

export interface RecentActivityItem {
  id: string;
  action: string;
  detail: string;
  timestamp: string;
  type: "completed" | "submission" | "quiz";
}

export interface CalendarDay {
  day: number;
  dateStr: string;
  isCurrentMonth: boolean;
  isToday: boolean;
  hasEvent?: boolean;
  eventColor?: string;
}
