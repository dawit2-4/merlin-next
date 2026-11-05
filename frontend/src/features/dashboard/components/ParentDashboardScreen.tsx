"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Heart,
  Bell,
  ChevronDown,
  Users,
  TrendingUp,
  Clock,
  ShieldCheck,
  CheckCircle2,
  MessageSquare,
  Settings,
  LogOut,
  Award,
  Menu,
  X,
} from "lucide-react";
import { authService } from "@/features/auth/services/authService";
import { Logo } from "@/components/shared/Logo";

interface ParentDashboardScreenProps {
  onLogout?: () => void;
}

export const ParentDashboardScreen: React.FC<ParentDashboardScreenProps> = ({
  onLogout,
}) => {
  const [studentName, setStudentName] = useState("Sarah Parker");
  const [studentGrade, setStudentGrade] = useState("Grade 6");
  const [activeTab, setActiveTab] = useState("overview");
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [dailyLimitMinutes, setDailyLimitMinutes] = useState(60);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedName = localStorage.getItem("adadinext_student_name");
      const savedGrade = localStorage.getItem("adadinext_student_grade");
      if (savedName) setStudentName(savedName);
      if (savedGrade) setStudentGrade(savedGrade);
    }
  }, []);

  const handleSignOut = () => {
    authService.logout();
    if (onLogout) {
      onLogout();
    } else {
      window.location.href = "/login";
    }
  };

  const navItems = [
    { key: "overview", label: "Overview", icon: Users },
    { key: "progress", label: "Learner Progress", icon: TrendingUp },
    { key: "limits", label: "Screen Time & Limits", icon: Clock },
    { key: "messages", label: "Teacher Messages", icon: MessageSquare },
    { key: "safety", label: "Safety & Controls", icon: ShieldCheck },
    { key: "settings", label: "Settings", icon: Settings },
  ];

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full py-6 px-4">
      <div>
        <div className="flex items-center justify-between px-3.5 mb-3">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Navigation
          </span>
          {isMobileMenuOpen && (
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(false)}
              className="lg:hidden p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setActiveTab(item.key);
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-[13px] font-semibold transition-all cursor-pointer ${
                  isActive
                    ? "bg-[#FF6000] text-white shadow-md shadow-orange-500/20 font-bold"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-100 text-rose-950">
        <div className="flex items-center gap-2 mb-1">
          <Heart className="w-4 h-4 fill-rose-500 text-rose-500 flex-shrink-0" />
          <span className="text-xs font-bold">Family Connected</span>
        </div>
        <p className="text-[11px] text-rose-700/90 leading-relaxed">
          Linked with {studentName} ({studentGrade})
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* 1. Top Navigation Bar */}
      <header className="bg-white border-b border-slate-200/80 sticky top-0 z-30 px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            className="p-2 -ml-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 lg:hidden transition-colors"
            aria-label="Open sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>
          <Logo size="md" />
          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-rose-700 bg-rose-50 border border-rose-200/70 px-2.5 py-1 rounded-full">
            <Heart className="w-3 h-3 fill-rose-500 text-rose-500" />
            <span>Parent Portal</span>
          </span>
        </div>

        {/* Right Header Navigation */}
        <div className="flex items-center gap-4">
          {/* Notification Bell */}
          <button
            type="button"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 relative transition-colors cursor-pointer"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#FF6000] ring-2 ring-white" />
          </button>

          {/* User Profile Chip */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200/80 transition-colors cursor-pointer"
            >
              <div className="w-7 h-7 rounded-full bg-rose-500 text-white text-xs font-bold flex items-center justify-center shadow-sm">
                <Heart className="w-3.5 h-3.5 fill-white" />
              </div>
              <div className="text-left text-xs leading-tight hidden sm:block">
                <span className="font-bold text-slate-800 block truncate max-w-[120px]">
                  Parent / Guardian
                </span>
                <span className="text-[10px] text-slate-500">
                  Managing {studentName}
                </span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {/* Profile Dropdown */}
            {isProfileMenuOpen && (
              <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in slide-in-from-top-2">
                <div className="px-4 py-2 border-b border-slate-100">
                  <p className="text-xs font-bold text-slate-900">Parent Account</p>
                  <p className="text-[10px] text-slate-500">Learner: {studentName}</p>
                </div>
                <Link
                  href="/select-profile"
                  className="block px-4 py-2 text-xs text-[#FF6000] hover:bg-orange-50 font-semibold transition-colors"
                >
                  Switch Profile
                </Link>
                <Link
                  href="/account-setup"
                  className="block px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 font-medium transition-colors"
                >
                  + Add New Profile
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full text-left px-4 py-2 text-xs text-red-600 hover:bg-red-50 font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Layout Container */}
      <div className="flex-1 flex w-full">
        {/* Desktop Sidebar Nav */}
        <aside className="w-60 xl:w-64 bg-white border-r border-slate-200/80 hidden lg:block shrink-0 h-[calc(100vh-61px)] sticky top-[61px] overflow-y-auto">
          {sidebarContent}
        </aside>

        {/* Mobile Sidebar Drawer */}
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <aside className="fixed inset-y-0 left-0 w-64 sm:w-72 bg-white shadow-2xl flex flex-col z-50 animate-in slide-in-from-left duration-200">
              {sidebarContent}
            </aside>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-6 sm:space-y-7 w-full overflow-y-auto">
          {/* Active Learner Banner */}
          <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-xl">
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-orange-300 backdrop-blur-sm mb-3">
                  <Heart className="w-3 h-3 fill-orange-300 text-orange-300" />
                  Active Learner
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  {studentName}&apos;s Progress
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  Enrolled in {studentGrade} • Adaptive Learning Curriculum
                </p>
              </div>

              <div className="flex items-center gap-3">
                <Link
                  href="/select-profile"
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition-all cursor-pointer backdrop-blur-sm"
                >
                  Switch Profile
                </Link>
                <button
                  type="button"
                  onClick={() => alert("Weekly PDF report sent to your email!")}
                  className="px-4 py-2.5 rounded-xl bg-[#FF6000] hover:bg-[#E85500] text-white text-xs font-bold shadow-lg shadow-orange-500/30 transition-all cursor-pointer"
                >
                  Download Report
                </button>
              </div>
            </div>

            {/* Quick Metrics Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-white/10">
              <div className="bg-white/5 rounded-2xl p-3 border border-white/10">
                <p className="text-[10px] text-slate-400 font-medium">Weekly Screen Time</p>
                <p className="text-base sm:text-lg font-bold text-white mt-0.5">4h 25m</p>
                <p className="text-[10px] text-emerald-400 mt-0.5 flex items-center gap-0.5">
                  <CheckCircle2 className="w-2.5 h-2.5" />
                  Within target
                </p>
              </div>
              <div className="bg-white/5 rounded-2xl p-3 border border-white/10">
                <p className="text-[10px] text-slate-400 font-medium">Tasks Completed</p>
                <p className="text-base sm:text-lg font-bold text-white mt-0.5">14 / 16</p>
                <p className="text-[10px] text-orange-300 mt-0.5">88% rate</p>
              </div>
              <div className="bg-white/5 rounded-2xl p-3 border border-white/10">
                <p className="text-[10px] text-slate-400 font-medium">Avg Quiz Score</p>
                <p className="text-base sm:text-lg font-bold text-white mt-0.5">92%</p>
                <p className="text-[10px] text-emerald-400 mt-0.5">Top 10% in grade</p>
              </div>
              <div className="bg-white/5 rounded-2xl p-3 border border-white/10">
                <p className="text-[10px] text-slate-400 font-medium">Daily Streak</p>
                <p className="text-base sm:text-lg font-bold text-white mt-0.5">5 Days 🔥</p>
                <p className="text-[10px] text-amber-300 mt-0.5">Best: 12 days</p>
              </div>
            </div>
          </div>

          {/* Subject Mastery & Progress */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Subject Mastery Breakdown (2 cols) */}
            <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Subject Performance</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Real-time mastery across subjects</p>
                </div>
                <span className="text-xs font-bold text-[#FF6000] bg-orange-50 px-2.5 py-1 rounded-full">
                  Overall: 90%
                </span>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1.5">
                    <span>Mathematics (Algebra & Geometry)</span>
                    <span className="text-[#FF6000]">88%</span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#FF6000] rounded-full" style={{ width: "88%" }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1.5">
                    <span>Natural Sciences (Ecology & Forces)</span>
                    <span className="text-emerald-600">92%</span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: "92%" }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1.5">
                    <span>Reading & Comprehension</span>
                    <span className="text-blue-600">85%</span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full" style={{ width: "85%" }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1.5">
                    <span>Coding & Computational Thinking</span>
                    <span className="text-purple-600">96%</span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-purple-500 rounded-full" style={{ width: "96%" }} />
                  </div>
                </div>
              </div>
            </div>

            {/* Parent Screen Controls */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 rounded-xl bg-orange-100 text-[#FF6000] flex items-center justify-center">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Daily Screen Limit</h3>
                    <p className="text-[11px] text-slate-500">Parental balance control</p>
                  </div>
                </div>

                <div className="mt-4 p-4 rounded-2xl bg-slate-50 border border-slate-100 text-center">
                  <p className="text-2xl font-black text-slate-900">{dailyLimitMinutes} min / day</p>
                  <p className="text-xs text-slate-500 mt-1">Used today: 42 mins</p>
                  <input
                    type="range"
                    min="30"
                    max="180"
                    step="15"
                    value={dailyLimitMinutes}
                    onChange={(e) => setDailyLimitMinutes(Number(e.target.value))}
                    className="w-full mt-3 accent-[#FF6000] cursor-pointer"
                  />
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-700">
                  <span className="font-medium">Weekend bonus hours</span>
                  <input type="checkbox" defaultChecked className="accent-[#FF6000] rounded" />
                </div>
                <div className="flex items-center justify-between text-xs text-slate-700">
                  <span className="font-medium">Safe search & chat</span>
                  <span className="text-emerald-600 font-bold text-[10px]">Active</span>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Activity Feed */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 mb-4">Recent Learning Milestones</h2>
            <div className="divide-y divide-slate-100">
              <div className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0">
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">Linear Equations Mastery Quiz</p>
                    <p className="text-[11px] text-slate-500">Scored 95% • Earned &quot;Math Wizard&quot; badge</p>
                  </div>
                </div>
                <span className="text-[11px] text-slate-400 font-medium">2 hours ago</span>
              </div>

              <div className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center flex-shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">Completed 45m Practice Session</p>
                    <p className="text-[11px] text-slate-500">Photosynthesis & Plant Ecosystems</p>
                  </div>
                </div>
                <span className="text-[11px] text-slate-400 font-medium">Yesterday</span>
              </div>

              <div className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center flex-shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">Weekly Assignment Submitted</p>
                    <p className="text-[11px] text-slate-500">Reviewed by Teacher Sarah</p>
                  </div>
                </div>
                <span className="text-[11px] text-slate-400 font-medium">2 days ago</span>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
