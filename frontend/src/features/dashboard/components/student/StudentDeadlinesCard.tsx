"use client";

import React from "react";
import { Code2, PenTool, Calendar } from "lucide-react";
import { DeadlineItem } from "../../types/student";
import { EmptyState } from "@/features/course/components";

interface StudentDeadlinesCardProps {
  deadlines?: DeadlineItem[];
  onDeadlineClick?: (item: DeadlineItem) => void;
}

export const StudentDeadlinesCard: React.FC<StudentDeadlinesCardProps> = ({
  deadlines,
  onDeadlineClick,
}) => {
  // No deadline endpoint exists, so there are no real deadlines to show
  // by default. Only deadlines passed in via props are rendered.
  const items = deadlines ?? [];

  if (items.length === 0) {
    return (
      <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200/80 shadow-2xs hover:shadow-soft transition-all duration-200 flex flex-col justify-between">
        <div>
          {/* Category Header */}
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block mb-1">
            Upcoming
          </span>
          <h3 className="text-base font-extrabold text-slate-900 tracking-tight mb-4">
            Your Deadlines
          </h3>

          <EmptyState
            title="No upcoming deadlines"
            description="You have no assignment or project deadlines right now."
          />
        </div>

        <div className="pt-3 mt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span className="flex items-center gap-1.5 text-slate-400">
            <Calendar className="w-3.5 h-3.5" />
            <span>Sync with calendar</span>
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200/80 shadow-2xs hover:shadow-soft transition-all duration-200 flex flex-col justify-between">
      <div>
        {/* Category Header */}
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block mb-1">
          Upcoming
        </span>
        <h3 className="text-base font-extrabold text-slate-900 tracking-tight mb-4">
          Your Deadlines
        </h3>

        {/* Deadlines List */}
        <div className="space-y-4">
          {items.map((item) => (
            <div
              key={item.id}
              onClick={() => onDeadlineClick && onDeadlineClick(item)}
              className="flex items-center justify-between gap-3 p-2.5 -mx-2.5 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-3 min-w-0">
                {/* Icon Container */}
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-105 ${
                    item.iconType === "code"
                      ? "bg-red-50 text-red-500"
                      : "bg-blue-50 text-blue-500"
                  }`}
                >
                  {item.iconType === "code" ? (
                    <Code2 className="w-5 h-5 stroke-[2.2]" />
                  ) : (
                    <PenTool className="w-4 h-4 stroke-[2.2]" />
                  )}
                </div>

                {/* Title & Course */}
                <div className="min-w-0">
                  <h4 className="text-xs sm:text-[13px] font-bold text-slate-900 group-hover:text-emerald-700 transition-colors truncate">
                    {item.title}
                  </h4>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                    {item.courseTitle}
                  </p>
                </div>
              </div>

              {/* Due Date & Pill Badge */}
              <div className="text-right flex-shrink-0">
                <span
                  className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold leading-none ${
                    item.dueBadgeType === "urgent"
                      ? "bg-red-50 text-red-600 border border-red-200/60"
                      : "bg-amber-50 text-amber-700 border border-amber-200/60"
                  }`}
                >
                  {item.dueBadge}
                </span>
                <span className="text-[11px] font-medium text-slate-400 block mt-1">
                  {item.dueDate}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="pt-3 mt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
        <span className="flex items-center gap-1.5 text-slate-400">
          <Calendar className="w-3.5 h-3.5" />
          <span>Sync with calendar</span>
        </span>
      </div>
    </div>
  );
};
