"use client";

import React, { useState } from "react";
import Link from "next/link";
import { DASHBOARD_VIEW_NAV } from "@/config/navigation";
import { useDashboardNav } from "@/components/layout/DashboardNavContext";
import { EmptyState } from "@/features/course/components";

export const ParentDashboardScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState("overview");

  // Publish this screen's navigation to the shared AppShell. The shell
  // renders the sidebar; this screen keeps owning its view state.
  const activeTabLabel =
    DASHBOARD_VIEW_NAV.parent!.find((item) => item.key === activeTab)?.label ??
    "Overview";
  useDashboardNav({
    items: DASHBOARD_VIEW_NAV.parent!,
    activeKey: activeTab,
    onSelect: (key) => setActiveTab(key),
    title: activeTabLabel,
  });

  // There is no parent–child link endpoint in the frontend services and
  // no link-parent / register-child flow in the app, so this screen cannot
  // load any linked learner. It shows an honest empty state instead of
  // inventing a child, a grade, or progress figures.
  return (
    <>
        <div className="space-y-6 sm:space-y-7">
          {/* Header */}
          <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-xl">
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Parent Dashboard
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  Progress, screen time, and milestones for your linked learners.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <Link
                  href="/select-profile"
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition-all cursor-pointer backdrop-blur-sm"
                >
                  Switch Profile
                </Link>
              </div>
            </div>
          </div>

          {/* No linked learners: no learner data exists to display. */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm">
            <EmptyState
              title="No linked learners yet"
              description="Learner linking is not available yet — please check back later."
            />
          </div>
        </div>
    </>
  );
};
