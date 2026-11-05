"use client";

import React, { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface CalendarWidgetProps {
  initialDate?: Date;
  onSelectDate?: (date: Date) => void;
}

export const StudentCalendarWidget: React.FC<CalendarWidgetProps> = ({
  initialDate,
  onSelectDate,
}) => {
  // May 2026 as shown in the screenshot
  const [currentDate, setCurrentDate] = useState<Date>(
    initialDate || new Date(2026, 4, 17)
  );
  const [selectedDay, setSelectedDay] = useState<number>(17);

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  // Days of week
  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  // Generate days for the grid (May 2026 starts on Friday May 1)
  // First day of month (0 = Sun, 1 = Mon, ..., 5 = Fri)
  const firstDayIndex = new Date(year, month, 1).getDay();
  const daysInCurrentMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  // Trailing days from previous month
  const prevMonthDays: number[] = [];
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    prevMonthDays.push(daysInPrevMonth - i);
  }

  // Current month days
  const currentMonthDays = Array.from({ length: daysInCurrentMonth }, (_, i) => i + 1);

  // Leading days for next month to complete 35 or 42 slots
  const totalSlots = Math.ceil((prevMonthDays.length + currentMonthDays.length) / 7) * 7;
  const nextMonthDaysCount = totalSlots - (prevMonthDays.length + currentMonthDays.length);
  const nextMonthDays = Array.from({ length: nextMonthDaysCount }, (_, i) => i + 1);

  // Event dots (e.g. May 17, May 20 deadlines)
  const eventDays: { [key: number]: "red" | "amber" | "emerald" } = {
    17: "red",
    20: "amber",
    24: "emerald",
  };

  return (
    <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200/80 shadow-2xs hover:shadow-soft transition-all duration-200 flex flex-col justify-between">
      <div>
        {/* Category Header */}
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block mb-1">
          Month
        </span>

        {/* Month Header and Arrow Controls */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
            {monthNames[month]} {year}
          </h3>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Days of Week Row */}
        <div className="grid grid-cols-7 gap-1 text-center mb-2">
          {weekDays.map((d) => (
            <div key={d} className="text-[11px] font-semibold text-slate-400 py-1">
              {d}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-1 text-center">
          {/* Previous month days */}
          {prevMonthDays.map((day) => (
            <div
              key={`prev-${day}`}
              className="py-1.5 text-xs font-medium text-slate-300 select-none"
            >
              {day}
            </div>
          ))}

          {/* Current month days */}
          {currentMonthDays.map((day) => {
            const isSelected = selectedDay === day;
            const eventType = eventDays[day];

            return (
              <button
                key={`curr-${day}`}
                type="button"
                onClick={() => {
                  setSelectedDay(day);
                  if (onSelectDate) onSelectDate(new Date(year, month, day));
                }}
                className={`relative py-1.5 text-xs font-semibold rounded-xl transition-all duration-150 cursor-pointer flex flex-col items-center justify-center ${
                  isSelected
                    ? "bg-[#0D7A53] text-white shadow-xs font-bold"
                    : "text-slate-700 hover:bg-slate-100/80"
                }`}
              >
                <span>{day}</span>

                {/* Event Dot Marker */}
                {eventType && (
                  <span
                    className={`w-1 h-1 rounded-full mt-0.5 ${
                      isSelected
                        ? "bg-white"
                        : eventType === "red"
                        ? "bg-red-500"
                        : eventType === "amber"
                        ? "bg-amber-500"
                        : "bg-emerald-500"
                    }`}
                  />
                )}
              </button>
            );
          })}

          {/* Next month days */}
          {nextMonthDays.map((day) => (
            <div
              key={`next-${day}`}
              className="py-1.5 text-xs font-medium text-slate-300 select-none"
            >
              {day}
            </div>
          ))}
        </div>
      </div>

      {/* Footer Info */}
      <div className="pt-3 mt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
        <span className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
          <span>Project Due</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          <span>Assignment</span>
        </span>
      </div>
    </div>
  );
};
