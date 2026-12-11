"use client";

import React from "react";
import { ActivityItem } from "./types";
import { EmptyState } from "@/features/course/components/EmptyState";

interface InstitutionRecentActivityProps {
  activities?: ActivityItem[];
  onViewAll?: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const InstitutionRecentActivity: React.FC<InstitutionRecentActivityProps> = ({
  activities,
  onViewAll,
}) => {
  // Only real invitation activity is shown (built from
  // institutionService.listInvitations() by the caller). There is no
  // activity-feed endpoint, so appointment/approval/removal entries have no
  // source and are not shown.
  const items = activities ?? [];

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-heading font-extrabold text-base text-slate-900 tracking-tight">
          Recent Activity
        </h3>

        {onViewAll && items.length > 0 && (
          <button
            type="button"
            onClick={onViewAll}
            className="text-xs font-semibold text-primary-hover hover:text-primary-hover-hover"
          >
            View all
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="No recent activity yet"
          description="Invitation activity for this institution will appear here once invitations are sent."
          className="py-10"
        />
      ) : (
        <div className="space-y-3.5">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3 p-1 rounded-xl hover:bg-slate-50/70 transition-colors cursor-pointer group"
            >
              {/* Initials avatar — never a stock photo */}
              <div className="relative w-8 h-8 rounded-full overflow-hidden border border-slate-200 flex-shrink-0">
                <div className="w-full h-full bg-indigo-tint text-on-indigo-tint text-xs font-semibold flex items-center justify-center">
                  {getInitials(item.targetName)}
                </div>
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
      )}
    </div>
  );
};
