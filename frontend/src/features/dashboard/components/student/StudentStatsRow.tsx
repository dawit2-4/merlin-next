"use client";

import React from "react";
import { BookOpen, Check } from "lucide-react";

interface StudentStatsRowProps {
  coursesEnrolled?: number;
  completed?: number;
}

export const StudentStatsRow: React.FC<StudentStatsRowProps> = ({
  coursesEnrolled = 0,
  completed = 0,
}) => {
  // Only two stats have a real source: courseService.listEnrollments()
  // (length, and the count filtered to status "completed"), passed in
  // from StudentDashboardScreen. Hours learned, quiz scores, and all
  // "% this month" trends have no endpoint, so those cards were removed
  // rather than showing invented numbers.
  const statCards = [
    {
      id: "enrolled",
      label: "Courses Enrolled",
      value: coursesEnrolled.toString(),
      icon: BookOpen,
    },
    {
      id: "completed",
      label: "Completed",
      value: completed.toString(),
      icon: Check,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
      {statCards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.id}
            className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs hover:shadow-soft transition-all duration-200 group"
          >
            {/* Top Icon Badge in Soft Mint */}
            <div className="w-10 h-10 rounded-xl bg-[#EAF5EE] text-[#0D7A53] flex items-center justify-center mb-4 transition-transform group-hover:scale-105">
              <Icon className="w-5 h-5 stroke-[2.2]" />
            </div>

            {/* Metric Value */}
            <div className="text-3xl font-extrabold tracking-tight text-slate-900 leading-none">
              {card.value}
            </div>

            {/* Metric Label */}
            <div className="text-xs sm:text-sm font-semibold text-slate-600 mt-2">
              {card.label}
            </div>
          </div>
        );
      })}
    </div>
  );
};
