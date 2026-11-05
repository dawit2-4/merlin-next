"use client";

import React from "react";
import {
  LayoutGrid,
  BookOpen,
  Award,
  Calendar,
  MessageSquare,
  FileCheck,
  X,
  Sparkles,
} from "lucide-react";

export type StudentNavKey =
  | "dashboard"
  | "my-courses"
  | "achievements"
  | "schedule"
  | "messages"
  | "assignments";

interface StudentSidebarProps {
  activeTab: StudentNavKey;
  onTabChange: (tab: StudentNavKey) => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  key: StudentNavKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

export const StudentSidebar: React.FC<StudentSidebarProps> = ({
  activeTab,
  onTabChange,
  isMobileOpen,
  onCloseMobile,
}) => {
  const navItems: NavItem[] = [
    { key: "dashboard", label: "Dashboard", icon: LayoutGrid },
    { key: "my-courses", label: "My Courses", icon: BookOpen },
    { key: "achievements", label: "Achievements", icon: Award },
    { key: "schedule", label: "Schedule", icon: Calendar },
    { key: "messages", label: "Messages", icon: MessageSquare, badge: "3" },
    { key: "assignments", label: "Assignments", icon: FileCheck },
  ];

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full py-6 px-4">
      <div>
        {/* Category Header */}
        <div className="flex items-center justify-between px-3.5 mb-3">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Main Menu
          </span>
          {isMobileOpen && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  onTabChange(item.key);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-[13px] font-semibold transition-all duration-150 cursor-pointer ${
                  isActive
                    ? "bg-[#EAF5EE] text-[#0D7A53] shadow-2xs font-bold"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/70"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 flex-shrink-0 ${
                      isActive ? "text-[#0D7A53]" : "text-slate-400"
                    }`}
                  />
                  <span>{item.label}</span>
                </div>

                {item.badge && !isActive && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Sidebar Bottom Banner / Streak Info */}
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-50/80 to-teal-50/40 border border-emerald-100/80 text-emerald-950">
        <div className="flex items-center gap-2 mb-1">
          <Sparkles className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span className="text-xs font-bold">Daily Goal Active</span>
        </div>
        <p className="text-[11px] text-emerald-700/90 leading-relaxed">
          Complete 1 more lesson to maintain your streak record.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="w-60 xl:w-64 bg-white border-r border-slate-200/80 hidden lg:block flex-shrink-0 h-[calc(100vh-61px)] sticky top-[61px] overflow-y-auto">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer with Overlay */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />
          <aside className="fixed inset-y-0 left-0 w-64 sm:w-72 bg-white shadow-2xl flex flex-col z-50 animate-in slide-in-from-left duration-200">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
