"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Bell,
  ChevronDown,
  Home,
  BookOpen,
  Code2,
  FileQuestion,
  TrendingUp,
  Calendar,
  MessageSquare,
  Settings,
  ArrowRight,
  Play,
  CheckCircle2,
  Lock,
  Sparkles,
  LogOut,
  Clock,
  AlertCircle,
} from "lucide-react";
import { authService } from "@/features/auth/services/authService";
import { Logo } from "@/components/shared/Logo";

interface StudentDashboardScreenProps {
  onLogout?: () => void;
}

export const StudentDashboardScreen: React.FC<StudentDashboardScreenProps> = ({
  onLogout,
}) => {
  const [studentName, setStudentName] = useState("Sarah Parker");
  const [studentGrade, setStudentGrade] = useState("Grade 6");
  const [activeTab, setActiveTab] = useState("home");
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isVerified, setIsVerified] = useState<boolean>(true);
  const [verificationStatus, setVerificationStatus] = useState<string>("approved");
  const [verificationNote, setVerificationNote] = useState<string>("");
  const [docType, setDocType] = useState<string>("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedName = localStorage.getItem("adadinext_student_name");
      const savedGrade = localStorage.getItem("adadinext_student_grade");
      if (savedName) setStudentName(savedName);
      if (savedGrade) setStudentGrade(savedGrade);
    }

    const session = authService.getStoredSession();
    if (session.user) {
      authService
        .getUser(session.user.id)
        .then((u) => {
          if (u.learner_profile) {
            const lp = u.learner_profile;
            if (lp.first_name && lp.last_name) {
              setStudentName(`${lp.first_name} ${lp.last_name}`);
            }
            if (lp.grade_level) {
              setStudentGrade(lp.grade_level);
            }
            setIsVerified(!!lp.grade_level_verified);
            setVerificationStatus(
              lp.verification_status || (lp.grade_level_verified ? "approved" : "pending")
            );
            setVerificationNote(lp.verification_notes || "");
            setDocType(lp.verification_document_type || "Certificate");
          }
        })
        .catch(() => {
          // Fallback to defaults
        });
    }
  }, []);

  const firstName = studentName.split(" ")[0] || "Sarah";
  const initials = studentName
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "SP";

  const handleSignOut = () => {
    authService.logout();
    if (onLogout) {
      onLogout();
    } else {
      window.location.href = "/login";
    }
  };

  const navItems = [
    { key: "home", label: "Home", icon: Home },
    { key: "my-learning", label: "My Learning", icon: BookOpen },
    { key: "practice", label: "Practice", icon: Code2 },
    { key: "quizzes", label: "Quizzes", icon: FileQuestion },
    { key: "progress", label: "Progress", icon: TrendingUp },
    { key: "calendar", label: "Calendar", icon: Calendar },
    { key: "messages", label: "Messages", icon: MessageSquare },
    { key: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* 1. Top Navigation Bar (matching image) */}
      <header className="bg-white border-b border-slate-200/80 sticky top-0 z-30 px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <Logo size="md" />

        {/* Right Header Icons */}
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
              <div className="w-7 h-7 rounded-full bg-slate-900 text-white text-[11px] font-bold flex items-center justify-center">
                {initials}
              </div>
              <div className="text-left text-xs leading-tight">
                <span className="font-semibold text-slate-800 block truncate max-w-[90px]">
                  {studentName}
                </span>
                <span className="text-[10px] text-slate-500">
                  {studentGrade}
                </span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {/* Profile Dropdown Menu */}
            {isProfileMenuOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in slide-in-from-top-2">
                <div className="px-4 py-2 border-b border-slate-100">
                  <p className="text-xs font-semibold text-slate-900">{studentName}</p>
                  <p className="text-[10px] text-slate-500">{studentGrade} • Student</p>
                </div>
                <Link
                  href="/select-profile"
                  className="block px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 font-medium"
                >
                  Switch Profile
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full text-left px-4 py-2 text-xs text-red-600 hover:bg-red-50 font-medium flex items-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Container with Sidebar + Content */}
      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        {/* Left Sidebar (matching Screen 8) */}
        <aside className="w-56 sm:w-60 bg-white border-r border-slate-200/80 p-4 hidden md:flex flex-col justify-between flex-shrink-0">
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer ${
                    isActive
                      ? "bg-[#FF6000] text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                  }`}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Quick Support / Version */}
          <div className="pt-4 border-t border-slate-100 text-[11px] text-slate-400">
            AdadiNEXT v1.0 • Grade 6
          </div>
        </aside>

        {/* Dashboard Main Content */}
        <main className="flex-1 p-4 sm:p-8 space-y-6 overflow-y-auto">
          {/* Verification Status Banner */}
          {!isVerified && verificationStatus === "pending" && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-amber-900 shadow-sm animate-in fade-in">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0 text-amber-600 mt-0.5 sm:mt-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                    <span>Grade Level Verification Pending</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-200/70 text-amber-800">
                      Under Admin Review
                    </span>
                  </h4>
                  <p className="text-[11px] text-amber-700 mt-0.5 leading-relaxed">
                    Your {docType || "certificate"} has been submitted and is awaiting administrator verification. Full interactive courses and quizzes will unlock automatically once approved.
                  </p>
                </div>
              </div>
            </div>
          )}

          {!isVerified && verificationStatus === "rejected" && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-red-900 shadow-sm animate-in fade-in">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0 text-red-600 mt-0.5 sm:mt-0">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-red-950 flex items-center gap-1.5">
                    <span>Verification Document Rejected</span>
                  </h4>
                  <p className="text-[11px] text-red-700 mt-0.5 leading-relaxed">
                    {verificationNote || "Your certificate was not approved by the administrator. Please re-upload your document to access all platform content."}
                  </p>
                </div>
              </div>
            </div>
          )}

          {isVerified && (
            <div className="p-3 px-4 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-between text-emerald-900 text-xs shadow-2xs">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span className="font-semibold">
                  Verified Student &bull; Full Content Unlocked ({studentGrade})
                </span>
              </div>
              <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                All Access Enabled
              </span>
            </div>
          )}

          {/* Top Greeting Headline */}
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Welcome back, {firstName}!
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Keep going! You&apos;re making great progress.
            </p>
          </div>

          {/* Hero Banner: Continue Learning (matching Screen 8) */}
          <div className="relative rounded-3xl bg-gradient-to-r from-[#FF6000] via-[#FF6E00] to-amber-500 text-white p-6 sm:p-8 shadow-card overflow-hidden">
            {/* Background Decorative Sparkles */}
            <div className="absolute top-4 left-1/3 opacity-30 pointer-events-none">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
            <div className="absolute -bottom-8 -right-8 w-44 h-44 bg-white/10 rounded-full blur-2xl pointer-events-none" />

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center relative z-10">
              <div className="sm:col-span-8 space-y-4">
                {/* Pill Badge */}
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm text-white text-[11px] font-semibold">
                  <Play className="w-3 h-3 fill-current" />
                  <span>Continue Learning</span>
                </div>

                <div>
                  <p className="text-xs text-orange-100 font-medium">
                    Mathematics • {studentGrade}
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-0.5">
                    Fractions and Decimals
                  </h2>
                </div>

                {/* Continue CTA Button */}
                <button
                  type="button"
                  onClick={() => {
                    if (!isVerified) {
                      alert("Your account is awaiting administrator approval. Platform content will be fully unlocked as soon as your document is verified!");
                    } else {
                      alert("Launching Mathematics lesson: Fractions and Decimals");
                    }
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#FF6000] hover:bg-orange-50 font-bold text-xs sm:text-sm shadow-sm transition-all active:scale-[0.98] cursor-pointer"
                >
                  <span>{isVerified ? "Continue" : "Pending Approval"}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* Student Visual on Right Side */}
              <div className="sm:col-span-4 hidden sm:flex justify-end relative h-36">
                <Image
                  src="/images/hero-student.png"
                  alt="Student Learning"
                  fill
                  className="object-contain object-bottom scale-110"
                />
              </div>
            </div>
          </div>

          {/* Quick Access Section */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900 tracking-tight">
              Quick Access
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {/* Practice */}
              <div className="p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-blue-300 hover:shadow-sm transition-all flex items-center gap-3.5 cursor-pointer group">
                <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Code2 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                    Practice
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Build your skills
                  </p>
                </div>
              </div>

              {/* Quizzes */}
              <div className="p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-orange-300 hover:shadow-sm transition-all flex items-center gap-3.5 cursor-pointer group">
                <div className="w-11 h-11 rounded-xl bg-orange-50 border border-orange-100 text-[#FF6000] flex items-center justify-center group-hover:scale-105 transition-transform">
                  <FileQuestion className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 group-hover:text-[#FF6000] transition-colors">
                    Quizzes
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Test your knowledge
                  </p>
                </div>
              </div>

              {/* Progress */}
              <div className="p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-emerald-300 hover:shadow-sm transition-all flex items-center gap-3.5 cursor-pointer group">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
                    Progress
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    View your progress
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Your Learning Path Section */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900 tracking-tight">
              Your Learning Path
            </h3>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm">
              <div className="relative flex items-center justify-between">
                {/* Stepper Connecting Background Line */}
                <div className="absolute top-4 left-6 right-6 h-[2px] bg-slate-200 -z-0" />

                {/* Lesson 1: Completed */}
                <div className="relative z-10 flex flex-col items-center space-y-1.5 text-center">
                  <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-sm">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">Lesson 1</p>
                    <p className="text-[10px] text-emerald-600 font-semibold">Completed</p>
                  </div>
                </div>

                {/* Lesson 2: In Progress */}
                <div className="relative z-10 flex flex-col items-center space-y-1.5 text-center">
                  <div className="w-8 h-8 rounded-full bg-[#FF6000] text-white flex items-center justify-center ring-4 ring-orange-100 shadow-sm">
                    <span className="w-2.5 h-2.5 rounded-full bg-white animate-pulse" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">Lesson 2</p>
                    <p className="text-[10px] text-[#FF6000] font-semibold">In Progress</p>
                  </div>
                </div>

                {/* Lesson 3: Locked */}
                <div className="relative z-10 flex flex-col items-center space-y-1.5 text-center">
                  <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-400 flex items-center justify-center">
                    <Lock className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-400">Lesson 3</p>
                    <p className="text-[10px] text-slate-400 font-medium">Locked</p>
                  </div>
                </div>

                {/* Lesson 4: Locked */}
                <div className="relative z-10 flex flex-col items-center space-y-1.5 text-center">
                  <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-400 flex items-center justify-center">
                    <Lock className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-400">Lesson 4</p>
                    <p className="text-[10px] text-slate-400 font-medium">Locked</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
