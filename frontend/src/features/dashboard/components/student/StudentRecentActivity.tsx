"use client";

import React from "react";
import { Check, Send, Award, History } from "lucide-react";
import { RecentActivityItem } from "../../types/student";

interface StudentRecentActivityProps {
  activities?: RecentActivityItem[];
}

export const StudentRecentActivity: React.FC<StudentRecentActivityProps> = ({
  activities,
}) => {
  const defaultActivities: RecentActivityItem[] = [
    {
      id: "act-1",
      action: "Completed",
      detail: "React Hooks Deep Dive",
      timestamp: "2h ago",
      type: "completed",
    },
    {
      id: "act-2",
      action: "Submitted Assignment",
      detail: "UX Case Study - Mobile App Design",
      timestamp: "Yesterday",
      type: "submission",
    },
  ];

  const items = activities || defaultActivities;

  return (
    <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200/80 shadow-2xs hover:shadow-soft transition-all duration-200 flex flex-col justify-between">
      <div>
        {/* Category Header */}
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block mb-1">
          History
        </span>
        <h3 className="text-base font-extrabold text-slate-900 tracking-tight mb-4">
          Recent Activity
        </h3>

        {/* Activity Items List */}
        <div className="space-y-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 p-2.5 -mx-2.5 rounded-xl hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                {/* Circular Icon Badge */}
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 shadow-2xs ${
                    item.type === "completed"
                      ? "bg-emerald-50 text-emerald-600"
                      : item.type === "submission"
                      ? "bg-orange-50 text-orange-600"
                      : "bg-blue-50 text-blue-600"
                  }`}
                >
                  {item.type === "completed" ? (
                    <Check className="w-4 h-4 stroke-[2.5]" />
                  ) : item.type === "submission" ? (
                    <Send className="w-3.5 h-3.5 stroke-[2.2] ml-0.5" />
                  ) : (
                    <Award className="w-4 h-4 stroke-[2.2]" />
                  )}
                </div>

                {/* Details */}
                <div className="min-w-0">
                  <span className="text-xs sm:text-[13px] font-bold text-slate-900 block truncate">
                    {item.action}
                  </span>
                  <span className="text-[11px] text-slate-500 block truncate mt-0.5">
                    {item.detail}
                  </span>
                </div>
              </div>

              {/* Timestamp */}
              <span className="text-[11px] font-medium text-slate-400 flex-shrink-0">
                {item.timestamp}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Info */}
      <div className="pt-3 mt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
        <span className="flex items-center gap-1.5 text-slate-400 text-[11px]">
          <History className="w-3.5 h-3.5" />
          <span>Showing latest learning actions</span>
        </span>
      </div>
    </div>
  );
};
