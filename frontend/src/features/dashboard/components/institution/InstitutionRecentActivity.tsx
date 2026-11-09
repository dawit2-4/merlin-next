/* eslint-disable @next/next/no-img-element */
"use client";

import React from "react";
import { ActivityItem } from "./types";

interface InstitutionRecentActivityProps {
  activities?: ActivityItem[];
  onViewAll?: () => void;
}

export const InstitutionRecentActivity: React.FC<InstitutionRecentActivityProps> = ({
  activities,
  onViewAll,
}) => {
  const defaultActivities: ActivityItem[] = [
    {
      id: "act-1",
      targetName: "Md. Shakil",
      text: "Invitation sent to Md. Shakil",
      timeAgo: "12m ago",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=64&h=64&fit=crop&crop=faces",
      role: "Prospective Faculty",
    },
    {
      id: "act-2",
      targetName: "Dr. Sarah Khan",
      text: "Appointment Booked with Dr. Sarah Khan",
      timeAgo: "45m ago",
      avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=64&h=64&fit=crop&crop=faces",
      role: "Academic Dean",
    },
    {
      id: "act-3",
      targetName: "Ms. Emily Tran",
      text: "Ms. Emily Tran's Application approved",
      timeAgo: "2h ago",
      avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=64&h=64&fit=crop&crop=faces",
      role: "Enrolled Learner",
    },
    {
      id: "act-4",
      targetName: "Mr. James O'Connor",
      text: "Invitation sent to Mr. James O'Connor",
      timeAgo: "3h ago",
      avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=64&h=64&fit=crop&crop=faces",
      role: "STEM Instructor",
    },
    {
      id: "act-5",
      targetName: "Prof. Linda Martinez",
      text: "Removed Prof. Linda Martinez from department",
      timeAgo: "5h ago",
      avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=64&h=64&fit=crop&crop=faces",
      role: "Former Staff",
    },
    {
      id: "act-6",
      targetName: "Mrs. Anita Gupta",
      text: "Invitation sent to Mrs. Anita Gupta",
      timeAgo: "Yesterday",
      avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=64&h=64&fit=crop&crop=faces",
      role: "Parent Guardian",
    },
  ];

  const items = activities || defaultActivities;

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-heading font-extrabold text-base text-slate-900 tracking-tight">
          Recent Activity
        </h3>

        {onViewAll && (
          <button
            type="button"
            onClick={onViewAll}
            className="text-xs font-semibold text-brand-orange hover:text-brand-orange-hover"
          >
            View all
          </button>
        )}
      </div>

      <div className="space-y-3.5">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex items-center gap-3 p-1 rounded-xl hover:bg-slate-50/70 transition-colors cursor-pointer group"
          >
            {/* Avatar */}
            <div className="relative w-8 h-8 rounded-full overflow-hidden border border-slate-200 flex-shrink-0">
              <img
                src={item.avatar}
                alt={item.targetName}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Description */}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-slate-800 truncate group-hover:text-slate-950">
                {item.text}
              </p>
              <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400">
                <span>{item.timeAgo}</span>
                {item.role && (
                  <>
                    <span>•</span>
                    <span className="truncate">{item.role}</span>
                  </>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
