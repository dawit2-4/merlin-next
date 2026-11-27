export type InstitutionNavKey =
  | "dashboard"
  | "invitations"
  | "educator"
  | "roles"
  | "learners"
  | "parent"
  | "applications"
  | "academic"
  | "calendar"
  | "reports"
  | "settings"
  | "course-review";

export type CalendarViewType = "Day" | "Week" | "Month" | "Year";

export interface LearnerItem {
  id: string;
  name: string;
  handle: string;
  email: string;
  avatarUrl?: string;
  status: "active" | "pending" | "suspended";
  department: string;
  joinedDate?: string;
}

export interface ActivityItem {
  id: string;
  text: string;
  targetName: string;
  timeAgo: string;
  avatar?: string;
  role?: string;
  type?: "invitation" | "approval" | "appointment" | "removal" | "academic";
}

export interface CalendarEvent {
  id: string;
  title: string;
  timeSlot: string; // e.g. "09:30", "10:30", "11:30"
  day: "Mon" | "Tue" | "Wed" | "Thur" | "Fri" | "Sat" | "Sun";
  colorType: "blue" | "yellow" | "purple" | "cyan";
  description?: string;
  location?: string;
  attendees?: string[];
}

export interface BreakdownItem {
  label: string;
  count: number;
  percentage: number;
  color: string;
  bgClass: string;
}

export interface WhatNewUpdate {
  version: string;
  title: string;
  date: string;
  highlights: string[];
}
