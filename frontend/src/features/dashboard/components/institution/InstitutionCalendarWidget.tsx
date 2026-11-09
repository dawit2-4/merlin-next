"use client";

import React, { useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { CalendarViewType, CalendarEvent } from "./types";

interface InstitutionCalendarWidgetProps {
  onEventClick?: (event: CalendarEvent) => void;
  onAddEventClick?: () => void;
}

export const InstitutionCalendarWidget: React.FC<InstitutionCalendarWidgetProps> = ({
  onEventClick,
  onAddEventClick,
}) => {
  const [selectedMonth, setSelectedMonth] = useState("January, 2026");
  const [viewType, setViewType] = useState<CalendarViewType>("Week");
  const [isMonthDropdownOpen, setIsMonthDropdownOpen] = useState(false);

  const months = [
    "November, 2025",
    "December, 2025",
    "January, 2026",
    "February, 2026",
    "March, 2026",
  ];

  const days: Array<"Mon" | "Tue" | "Wed" | "Thur" | "Fri" | "Sat" | "Sun"> = [
    "Mon",
    "Tue",
    "Wed",
    "Thur",
    "Fri",
    "Sat",
    "Sun",
  ];

  const timeSlots = [
    "09:00",
    "09:30",
    "10:00",
    "10:30",
    "11:00",
    "11:30",
    "12:00",
  ];

  // Events matching the exact reference image
  const initialEvents: CalendarEvent[] = [
    {
      id: "ev-1",
      title: "Meeting with Dept Heads",
      timeSlot: "09:30",
      day: "Mon",
      colorType: "blue",
      description: "Quarterly review of learning programs and faculty resources.",
      location: "Main Boardroom / Hybrid Room A",
      attendees: ["Dr. Abebe Bekele", "Sarah Khan", "James O'Connor"],
    },
    {
      id: "ev-2",
      title: "Send Invitations",
      timeSlot: "10:30",
      day: "Mon",
      colorType: "yellow",
      description: "Dispatch semester admissions invitations to verified applicants.",
      location: "Admissions Office",
    },
    {
      id: "ev-3",
      title: "Print all quizzes",
      timeSlot: "11:30",
      day: "Mon",
      colorType: "purple",
      description: "Prepare paper copies for Mid-Term Diagnostics.",
      location: "Academic Print Center",
    },
    {
      id: "ev-4",
      title: "Print all quizzes",
      timeSlot: "10:30",
      day: "Tue",
      colorType: "purple",
      description: "Second batch of assessment materials for Grade 9 - 12.",
      location: "Academic Print Center",
    },
    {
      id: "ev-5",
      title: "Print all quizzes",
      timeSlot: "11:00",
      day: "Wed",
      colorType: "purple",
      description: "Specialized evaluations for STEM cohorts.",
      location: "Academic Print Center",
    },
    {
      id: "ev-6",
      title: "Send Invitations",
      timeSlot: "11:30",
      day: "Wed",
      colorType: "yellow",
      description: "Guest lecture invitations to industry educators.",
      location: "External Relations",
    },
    {
      id: "ev-7",
      title: "Collect Course Materials",
      timeSlot: "10:00",
      day: "Thur",
      colorType: "cyan",
      description: "Gather digitized syllabus and laboratory requirements.",
      location: "Learning Resource Hub",
    },
    {
      id: "ev-8",
      title: "Collect Course Materials",
      timeSlot: "12:00",
      day: "Fri",
      colorType: "cyan",
      description: "Finalize curriculum submissions for the upcoming academic cycle.",
      location: "Faculty Lounge",
    },
  ];

  const getEventBadgeClass = (colorType: CalendarEvent["colorType"]) => {
    switch (colorType) {
      case "blue":
        return "bg-[#E0EDFF] text-[#1D4ED8] border-[#BFDBFE]";
      case "yellow":
        return "bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]";
      case "purple":
        return "bg-[#F3E8FF] text-[#7E22CE] border-[#E9D5FF]";
      case "cyan":
        return "bg-[#E0F2FE] text-[#0369A1] border-[#BAE6FD]";
      default:
        return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs">
      {/* Header: Title, Month picker, and View Segmented Control */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3">
          <h3 className="font-heading font-extrabold text-lg text-slate-900 tracking-tight">
            Calendar
          </h3>

          {/* Month selector dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsMonthDropdownOpen(!isMonthDropdownOpen)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors"
            >
              <span>{selectedMonth}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {isMonthDropdownOpen && (
              <div className="absolute left-0 mt-1.5 w-44 rounded-xl bg-white shadow-card border border-slate-200/80 py-1.5 z-30 text-xs">
                {months.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setSelectedMonth(m);
                      setIsMonthDropdownOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-1.5 transition-colors ${
                      selectedMonth === m
                        ? "bg-slate-50 font-bold text-brand-orange"
                        : "text-slate-700 hover:bg-slate-50 font-medium"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            )}
          </div>

          {onAddEventClick && (
            <button
              type="button"
              onClick={onAddEventClick}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-brand-orange hover:bg-orange-50 transition-colors"
              title="Add schedule slot"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Event</span>
            </button>
          )}
        </div>

        {/* View Switcher: Day, Week, Month, Year */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl">
          {(["Day", "Week", "Month", "Year"] as CalendarViewType[]).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setViewType(v)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                viewType === v
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* Week Timetable Grid */}
      <div className="overflow-x-auto -mx-5 px-5 sm:mx-0 sm:px-0">
        <div className="min-w-[620px] border border-slate-200/70 rounded-2xl overflow-hidden">
          {/* Day Headers */}
          <div className="grid grid-cols-8 bg-slate-50/70 border-b border-slate-200/70 text-xs font-semibold text-slate-500 text-center py-2.5">
            <div className="text-slate-400 font-medium border-r border-slate-200/50">
              Time
            </div>
            {days.map((d, index) => (
              <div
                key={d}
                className={index < days.length - 1 ? "border-r border-slate-200/50" : ""}
              >
                <span>{d}</span>
              </div>
            ))}
          </div>

          {/* Time Rows */}
          <div className="divide-y divide-slate-100 bg-white">
            {timeSlots.map((time) => (
              <div key={time} className="grid grid-cols-8 min-h-[46px]">
                {/* Time label column */}
                <div className="px-2 py-2 flex items-center justify-center text-[11px] font-medium text-slate-400 border-r border-slate-100 bg-slate-50/30">
                  {time}
                </div>

                {/* Day cells */}
                {days.map((day, dIdx) => {
                  const event = initialEvents.find(
                    (ev) => ev.timeSlot === time && ev.day === day
                  );

                  return (
                    <div
                      key={day}
                      className={`relative p-1 flex items-center justify-center transition-colors hover:bg-slate-50/50 ${
                        dIdx < days.length - 1 ? "border-r border-slate-100" : ""
                      }`}
                    >
                      {event ? (
                        <button
                          type="button"
                          onClick={() => onEventClick && onEventClick(event)}
                          className={`w-full h-full py-1 px-1.5 rounded-lg border text-[11px] font-medium text-left truncate transition-transform hover:scale-[1.02] active:scale-[0.98] ${getEventBadgeClass(
                            event.colorType
                          )}`}
                          title={`${event.title} (${event.timeSlot})`}
                        >
                          <span className="truncate block font-semibold">
                            {event.title}
                          </span>
                        </button>
                      ) : (
                        <span className="sr-only">Empty slot</span>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
