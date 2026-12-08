"use client";

import React from "react";
import {
  LayoutDashboard,
  Mail,
  Users,
  GraduationCap,
  UserCheck,
  FileText,
  BookOpen,
  CalendarDays,
  BarChart3,
  Settings,
  Sparkles,
  ArrowRight,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  School,
  ShieldCheck,
  FileCheck,
} from "lucide-react";
import { InstitutionNavKey } from "./types";

// Same initials helper as AppShell: first letters of the first and last
// words, or the first two letters of a single word.
function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

interface InstitutionSidebarProps {
  activeNav: InstitutionNavKey;
  onNavSelect: (key: InstitutionNavKey) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenWhatsNew: () => void;
  institutionName?: string;
}

export const InstitutionSidebar: React.FC<InstitutionSidebarProps> = ({
  activeNav,
  onNavSelect,
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
  onOpenWhatsNew,
  institutionName = "Institution",
}) => {
  const navItems = [
    { key: "dashboard" as InstitutionNavKey, label: "Dashboard", icon: LayoutDashboard },
    { key: "invitations" as InstitutionNavKey, label: "Invitations", icon: Mail },
    { key: "educator" as InstitutionNavKey, label: "Educators", icon: Users },
    { key: "roles" as InstitutionNavKey, label: "Roles & Permissions", icon: ShieldCheck },
    { key: "learners" as InstitutionNavKey, label: "Learners", icon: GraduationCap },
    { key: "course-review" as InstitutionNavKey, label: "Course Review", icon: FileCheck },
    { key: "parent" as InstitutionNavKey, label: "Parent", icon: UserCheck },
    { key: "applications" as InstitutionNavKey, label: "Applications", icon: FileText },
    { key: "academic" as InstitutionNavKey, label: "Academic", icon: BookOpen },
    { key: "calendar" as InstitutionNavKey, label: "Calendar", icon: CalendarDays },
    { key: "reports" as InstitutionNavKey, label: "Reports", icon: BarChart3 },
  ];

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-300"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed lg:static top-0 bottom-0 left-0 z-50 flex flex-col bg-white border-r border-slate-200/80 transition-all duration-300 ease-in-out ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        } ${isCollapsed ? "lg:w-[84px]" : "w-64 lg:w-64"}`}
      >
        {/* Header / Brand */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-slate-100 flex-shrink-0">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-orange to-amber-500 text-white flex items-center justify-center font-bold shadow-sm flex-shrink-0">
              <School className="w-5 h-5" />
            </div>
            {!isCollapsed && (
              <div className="flex flex-col min-w-0">
                <span className="font-heading font-extrabold text-base tracking-tight text-slate-900 truncate">
                  {institutionName}
                </span>
                <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
                  Management
                </span>
              </div>
            )}
          </div>

          {/* Desktop Collapse Toggle */}
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>

          {/* Mobile Close Button */}
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation List */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  onNavSelect(item.key);
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-200 group text-left ${
                  isActive
                    ? "bg-[#E0EDFF] text-[#2563EB] shadow-xs font-semibold"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                } ${isCollapsed ? "justify-center px-2" : ""}`}
                title={isCollapsed ? item.label : undefined}
              >
                <Icon
                  className={`w-5 h-5 flex-shrink-0 transition-colors ${
                    isActive ? "text-[#2563EB]" : "text-slate-400 group-hover:text-slate-600"
                  }`}
                />
                {!isCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </div>

        {/* Bottom Section */}
        <div className="p-3 border-t border-slate-100 space-y-2 flex-shrink-0">
          {/* "What's New" Promotional Card - Only shown when expanded */}
          {!isCollapsed && (
            <div className="relative rounded-2xl bg-gradient-to-br from-amber-100/90 via-[#FEF3C7] to-amber-50 p-4 border border-amber-200/70 shadow-sm overflow-hidden group">
              {/* Avatars row (decorative): initials of the institution,
                  same pattern as the AppShell profile avatar — no photos
                  of people who do not exist. */}
              <div className="flex items-center -space-x-2 mb-3" aria-hidden="true">
                <span className="w-7 h-7 rounded-full border-2 border-white bg-indigo-tint text-on-indigo-tint text-[10px] font-semibold flex items-center justify-center shadow-xs">
                  {getInitials(institutionName)}
                </span>
                <span className="w-7 h-7 rounded-full border-2 border-white bg-success-tint text-on-success-tint text-[10px] font-semibold flex items-center justify-center shadow-xs">
                  {getInitials(institutionName)}
                </span>
                <span className="w-7 h-7 rounded-full border-2 border-white bg-warning-tint text-on-warning-tint text-[10px] font-semibold flex items-center justify-center shadow-xs">
                  {getInitials(institutionName)}
                </span>
              </div>

              {/* Card Title with sparkle */}
              <div className="flex items-center gap-1.5 mb-1.5">
                <Sparkles className="w-4 h-4 text-amber-700" />
                <h4 className="font-heading font-bold text-sm text-amber-950">
                  What&apos;s New
                </h4>
              </div>

              {/* Description */}
              <p className="text-xs text-amber-900/80 leading-relaxed mb-3 font-normal">
                New reports, application tracking, and academic updates are now available
              </p>

              {/* Action Button */}
              <button
                type="button"
                onClick={onOpenWhatsNew}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white hover:bg-amber-50 text-slate-800 text-xs font-semibold shadow-xs border border-amber-200/50 transition-all active:scale-[0.98]"
              >
                <span>See updates</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-600" />
              </button>
            </div>
          )}

          {/* Settings Link */}
          <button
            type="button"
            onClick={() => {
              onNavSelect("settings");
              onCloseMobile();
            }}
            className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-200 group text-left ${
              activeNav === "settings"
                ? "bg-[#E0EDFF] text-[#2563EB] font-semibold"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            } ${isCollapsed ? "justify-center px-2" : ""}`}
            title={isCollapsed ? "Settings" : undefined}
          >
            <Settings
              className={`w-5 h-5 flex-shrink-0 transition-colors ${
                activeNav === "settings"
                  ? "text-[#2563EB]"
                  : "text-slate-400 group-hover:text-slate-600"
              }`}
            />
            {!isCollapsed && <span>Settings</span>}
          </button>
        </div>
      </aside>
    </>
  );
};
