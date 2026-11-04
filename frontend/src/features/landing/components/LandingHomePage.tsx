"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  GraduationCap,
  Heart,
  BookOpen,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  ChevronDown,
  Star,
  ShieldCheck,
  Award,
  Zap,
  BarChart3,
  Clock,
  Compass,
  Layers,
  Globe,
  Menu,
  X,
  Play,
  Atom,
  Binary,
  Calculator,
  FileCheck,
} from "lucide-react";
import { Logo } from "@/components/shared/Logo";

export const LandingHomePage: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeRoleTab, setActiveRoleTab] = useState<"student" | "parent" | "educator">("student");

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-[#FF6000] selection:text-white overflow-x-hidden">
      {/* ========================================================================= */}
      {/* 1. FLOATING ISLAND NAVBAR (matching landingpage.webp)                     */}
      {/* ========================================================================= */}
      <div className="fixed top-4 inset-x-0 z-50 px-4 sm:px-6 max-w-6xl mx-auto pointer-events-none">
        <header className="pointer-events-auto bg-white/95 backdrop-blur-md rounded-full border border-slate-200/90 shadow-md shadow-slate-200/50 px-4 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between transition-all">
          {/* Left: Brand Logo */}
          <div className="flex-shrink-0">
            <Logo size="sm" />
          </div>

          {/* Center: Navigation Links */}
          <nav className="hidden lg:flex items-center space-x-7 text-xs sm:text-sm font-semibold text-slate-600">
            <Link href="#features" className="hover:text-[#FF6000] transition-colors">
              Platform
            </Link>
            <div className="relative group cursor-pointer flex items-center gap-1 hover:text-[#FF6000] transition-colors">
              <span>Solutions</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#FF6000]" />
              <div className="absolute top-full -left-4 pt-3 hidden group-hover:block w-48">
                <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-2 text-xs space-y-1">
                  <Link href="#roles" onClick={() => setActiveRoleTab("student")} className="block px-3 py-2 rounded-xl hover:bg-orange-50 text-slate-700 hover:text-[#FF6000] font-medium">
                    For Students
                  </Link>
                  <Link href="#roles" onClick={() => setActiveRoleTab("parent")} className="block px-3 py-2 rounded-xl hover:bg-rose-50 text-slate-700 hover:text-rose-600 font-medium">
                    For Parents
                  </Link>
                  <Link href="#roles" onClick={() => setActiveRoleTab("educator")} className="block px-3 py-2 rounded-xl hover:bg-blue-50 text-slate-700 hover:text-blue-600 font-medium">
                    For Educators
                  </Link>
                </div>
              </div>
            </div>
            <Link href="#curriculum" className="hover:text-[#FF6000] transition-colors flex items-center gap-1.5">
              <span>Curriculum</span>
              <span className="text-[10px] font-bold text-[#FF6000] bg-orange-50 px-2 py-0.5 rounded-full border border-orange-200/60 uppercase">
                NEW
              </span>
            </Link>
            <Link href="#how-it-works" className="hover:text-[#FF6000] transition-colors">
              How It Works
            </Link>
            <Link href="#testimonials" className="hover:text-[#FF6000] transition-colors">
              Stories
            </Link>
          </nav>

          {/* Right: Action Buttons */}
          <div className="hidden sm:flex items-center space-x-3">
            <Link
              href="/login?tab=signin"
              className="text-xs sm:text-sm font-bold text-slate-600 hover:text-slate-900 px-3.5 py-2 rounded-full hover:bg-slate-100 transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/login?tab=signup"
              className="px-5 py-2 sm:py-2.5 rounded-full bg-[#FF6000] hover:bg-[#E85500] text-white text-xs sm:text-sm font-bold shadow-md shadow-orange-500/25 transition-all active:scale-[0.98]"
            >
              Sign Up
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <div className="sm:hidden flex items-center gap-2">
            <Link
              href="/login?tab=signup"
              className="px-3.5 py-1.5 rounded-full bg-[#FF6000] text-white text-xs font-bold"
            >
              Sign Up
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-1.5 text-slate-600 hover:text-slate-900 rounded-lg"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </header>

        {/* Mobile Dropdown */}
        {mobileMenuOpen && (
          <div className="sm:hidden mt-2 pointer-events-auto bg-white rounded-3xl border border-slate-200/90 shadow-xl p-5 space-y-3 animate-in fade-in slide-in-from-top-2">
            <nav className="flex flex-col space-y-2.5 text-sm font-semibold text-slate-700">
              <Link href="#features" onClick={() => setMobileMenuOpen(false)} className="py-1 hover:text-[#FF6000]">
                Platform Features
              </Link>
              <Link href="#roles" onClick={() => setMobileMenuOpen(false)} className="py-1 hover:text-[#FF6000]">
                Solutions (Students, Parents, Teachers)
              </Link>
              <Link href="#curriculum" onClick={() => setMobileMenuOpen(false)} className="py-1 hover:text-[#FF6000]">
                Curriculum (Grade 1 - 12)
              </Link>
              <Link href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="py-1 hover:text-[#FF6000]">
                How It Works
              </Link>
              <Link href="#testimonials" onClick={() => setMobileMenuOpen(false)} className="py-1 hover:text-[#FF6000]">
                Testimonials
              </Link>
            </nav>
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              <Link
                href="/login?tab=signin"
                className="w-full text-center py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700"
              >
                Sign In
              </Link>
              <Link
                href="/login?tab=signup"
                className="w-full text-center py-2.5 rounded-xl bg-[#FF6000] text-white text-xs font-bold shadow-md shadow-orange-500/20"
              >
                Sign Up
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 2. HERO SECTION WITH CONCENTRIC ORBIT RINGS (matching landingpage.webp)   */}
      {/* ========================================================================= */}
      <section className="relative pt-32 sm:pt-40 pb-20 sm:pb-28 overflow-hidden flex flex-col items-center justify-center text-center">
        {/* Concentric Orbit Rings Background Canvas */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none -z-0 overflow-hidden">
          {/* Subtle Ambient Radial Lighting Glow */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-gradient-to-tr from-orange-100/40 via-amber-50/30 to-blue-50/30 rounded-full blur-3xl" />

          {/* Concentric Orbit Rings (SVG vector matching landingpage.webp) */}
          <svg
            className="w-[980px] sm:w-[1300px] md:w-[1500px] h-[980px] sm:h-[1300px] md:h-[1500px] opacity-75"
            viewBox="0 0 1000 1000"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Orbit Ring 1 (Innermost) */}
            <circle cx="500" cy="500" r="180" stroke="#E2E8F0" strokeWidth="1.2" strokeDasharray="3 3" />
            <path
              d="M 500 320 A 180 180 0 0 1 680 500"
              stroke="#FF6000"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.85"
            />

            {/* Orbit Ring 2 (Middle-Inner) */}
            <circle cx="500" cy="500" r="280" stroke="#E2E8F0" strokeWidth="1.2" />
            <path
              d="M 220 500 A 280 280 0 0 1 360 257"
              stroke="#3B82F6"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.75"
            />

            {/* Orbit Ring 3 (Middle-Outer) */}
            <circle cx="500" cy="500" r="380" stroke="#E2E8F0" strokeWidth="1.2" strokeDasharray="4 4" />
            <path
              d="M 768 232 A 380 380 0 0 1 880 500"
              stroke="#FF6000"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.65"
            />

            {/* Orbit Ring 4 (Outermost) */}
            <circle cx="500" cy="500" r="480" stroke="#F1F5F9" strokeWidth="1.2" />
            <path
              d="M 160 500 A 480 480 0 0 1 500 20"
              stroke="#10B981"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.5"
            />
          </svg>

          {/* ============================================================== */}
          {/* FLOATING ORBIT BADGES (Positioned along concentric rings)      */}
          {/* ============================================================== */}

          {/* Badge 1: Top-Right (Science / Sunburst Badge matching image) */}
          <div className="absolute top-[20%] right-[15%] sm:right-[20%] transform translate-x-1/2 -translate-y-1/2 hidden sm:flex items-center justify-center w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-white shadow-xl shadow-slate-200/80 border border-slate-100 hover:scale-110 transition-transform">
            <Atom className="w-6 h-6 text-[#FF6000]" />
          </div>

          {/* Badge 2: Mid-Right (Cloud & Verified Content) */}
          <div className="absolute top-[42%] right-[6%] sm:right-[10%] transform translate-x-1/2 -translate-y-1/2 hidden md:flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white shadow-xl shadow-slate-200/80 border border-slate-100 hover:scale-110 transition-transform">
            <Globe className="w-5 h-5 text-blue-500" />
          </div>

          {/* Badge 3: Lower-Right (Achievement & Trophy) */}
          <div className="absolute bottom-[28%] right-[10%] sm:right-[16%] transform translate-x-1/2 translate-y-1/2 hidden sm:flex items-center justify-center w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-white shadow-xl shadow-slate-200/80 border border-slate-100 hover:scale-110 transition-transform">
            <Award className="w-6 h-6 text-amber-500" />
          </div>

          {/* Badge 4: Bottom-Right (Curriculum & Lesson Badge) */}
          <div className="absolute bottom-[18%] right-[24%] sm:right-[28%] transform translate-x-1/2 translate-y-1/2 hidden lg:flex items-center justify-center w-10 h-10 rounded-2xl bg-white shadow-lg shadow-slate-200/80 border border-slate-100 hover:scale-110 transition-transform">
            <FileCheck className="w-5 h-5 text-emerald-500" />
          </div>

          {/* Badge 5: Top-Left (AI Tutor Sparkle Badge matching image) */}
          <div className="absolute top-[22%] left-[16%] sm:left-[22%] transform -translate-x-1/2 -translate-y-1/2 hidden sm:flex items-center justify-center w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-white shadow-xl shadow-slate-200/80 border border-slate-100 hover:scale-110 transition-transform">
            <Sparkles className="w-6 h-6 text-[#FF6000]" />
          </div>

          {/* Badge 6: Mid-Left (Mathematics & Geometry Calculator) */}
          <div className="absolute top-[45%] left-[8%] sm:left-[12%] transform -translate-x-1/2 -translate-y-1/2 hidden md:flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white shadow-xl shadow-slate-200/80 border border-slate-100 hover:scale-110 transition-transform">
            <Calculator className="w-5 h-5 text-purple-600" />
          </div>

          {/* Badge 7: Lower-Left (Coding & ICT Computational Badge) */}
          <div className="absolute bottom-[30%] left-[12%] sm:left-[18%] transform -translate-x-1/2 translate-y-1/2 hidden sm:flex items-center justify-center w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-white shadow-xl shadow-slate-200/80 border border-slate-100 hover:scale-110 transition-transform">
            <Binary className="w-6 h-6 text-sky-500" />
          </div>

          {/* Badge 8: Bottom-Left (Parent & Guardian Heart Badge) */}
          <div className="absolute bottom-[18%] left-[26%] sm:left-[30%] transform -translate-x-1/2 translate-y-1/2 hidden lg:flex items-center justify-center w-10 h-10 rounded-2xl bg-white shadow-lg shadow-slate-200/80 border border-slate-100 hover:scale-110 transition-transform">
            <Heart className="w-5 h-5 fill-rose-500 text-rose-500" />
          </div>
        </div>

        {/* Hero Foreground Content */}
        <div className="relative z-10 max-w-4xl mx-auto px-4 flex flex-col items-center">
          {/* Social Proof Pill Badge (matching landingpage.webp top ratings) */}
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white border border-slate-200/80 shadow-sm text-xs font-semibold text-slate-700 mb-6">
            <div className="flex items-center gap-1 text-amber-500">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span className="font-bold text-slate-900">4.9</span>
            </div>
            <span className="text-slate-400">&bull;</span>
            <span className="text-slate-600">Loved by 200,000+ Students, Parents &amp; Teachers</span>
          </div>

          {/* Main Headline (bold typography matching landingpage.webp) */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold text-slate-900 tracking-tight font-heading max-w-3xl leading-[1.1] sm:leading-[1.08]">
            A Platform to stay ahead in learning
          </h1>

          {/* Subtitle */}
          <p className="text-sm sm:text-base md:text-lg text-slate-500 max-w-xl mx-auto mt-4 sm:mt-5 font-normal leading-relaxed">
            From foundational lessons to advanced practice, personalize education for students, support parents with real-time insight, and empower educators in one unified hub.
          </p>

          {/* CTA Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 mt-7 sm:mt-8 w-full max-w-md">
            <Link
              href="/login?tab=signup"
              className="w-full sm:w-auto px-8 py-3.5 sm:py-4 rounded-full bg-[#FF6000] hover:bg-[#E85500] text-white font-bold text-sm sm:text-base shadow-lg shadow-orange-500/25 transition-all flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer"
            >
              <span>Get started free</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="#how-it-works"
              className="w-full sm:w-auto px-6 py-3.5 sm:py-4 rounded-full bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm sm:text-base border border-slate-200 shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 text-slate-500 fill-slate-500" />
              <span>Explore platform</span>
            </Link>
          </div>

          {/* ========================================================================= */}
          {/* FLOATING ACTIVITY / COLLABORATION CARD STACK (matching landingpage.webp)  */}
          {/* ========================================================================= */}
          <div className="relative mt-12 sm:mt-16 w-full max-w-md mx-auto">
            {/* Ambient Backlight Glow */}
            <div className="absolute inset-0 bg-gradient-to-r from-orange-400/25 via-amber-300/20 to-sky-400/25 rounded-3xl blur-2xl transform scale-110 pointer-events-none" />

            {/* Layered Floating Cards */}
            <div className="relative z-10 space-y-2.5">
              {/* Card 1: Top Notification */}
              <div className="bg-white/95 backdrop-blur-md rounded-2xl p-3.5 sm:p-4 shadow-xl shadow-slate-300/40 border border-slate-100 flex items-center justify-between gap-3 text-left animate-in fade-in slide-in-from-bottom-2 duration-500">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-orange-100 text-[#FF6000] font-black text-xs flex items-center justify-center">
                      SP
                    </div>
                    <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-emerald-500 ring-2 ring-white flex items-center justify-center">
                      <CheckCircle2 className="w-2.5 h-2.5 text-white" />
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <span>Sarah Parker</span>
                      <span className="text-[10px] font-semibold text-slate-400 font-normal">passed Linear Equations Quiz</span>
                    </p>
                    <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">
                      Score: 98% &bull; Grade 6 Mathematics
                    </p>
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 shrink-0 font-medium">2m ago</span>
              </div>

              {/* Card 2: Middle Notification */}
              <div className="bg-white/95 backdrop-blur-md rounded-2xl p-3.5 sm:p-4 shadow-xl shadow-slate-300/40 border border-slate-100 flex items-center justify-between gap-3 text-left transform translate-y-[-4px] sm:scale-[0.98]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 font-black text-xs flex items-center justify-center">
                    TD
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      Teacher Daniel <span className="font-normal text-slate-500">posted new coursework</span>
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Natural Science: Photosynthesis Lab &bull; @adadiko-stem
                    </p>
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 shrink-0 font-medium">15m ago</span>
              </div>

              {/* Card 3: Bottom Notification (Parent Milestone) */}
              <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-3 sm:p-3.5 shadow-lg shadow-slate-200/50 border border-slate-100/90 flex items-center justify-between gap-3 text-left transform translate-y-[-8px] sm:scale-[0.95] opacity-90">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center">
                    <Heart className="w-4 h-4 fill-rose-500" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-slate-800">
                      Parent Portal: Weekly Screen Time Goal Met
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Sarah maintained 5-day daily streak 🔥
                    </p>
                  </div>
                </div>
                <span className="text-[10px] text-emerald-600 font-bold shrink-0">Approved</span>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* TRUSTED BY ROW (matching bottom partner row in landingpage.webp)          */}
        {/* ========================================================================= */}
        <div className="relative z-10 mt-16 sm:mt-24 w-full max-w-6xl mx-auto px-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-6">
            Trusted by 200,000+ learners, parents, and schools across Africa &amp; worldwide
          </p>

          <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-14 opacity-60 grayscale hover:grayscale-0 transition-all">
            <span className="text-base sm:text-lg font-extrabold tracking-tight text-slate-700">
              Oxford Curriculum
            </span>
            <span className="text-base sm:text-lg font-bold tracking-tight text-slate-700 flex items-center gap-1">
              <span className="w-3.5 h-3.5 rounded-full bg-slate-700 inline-block" />
              Cambridge Assessment
            </span>
            <span className="text-base sm:text-lg font-black tracking-tight text-slate-700">
              STEM Africa
            </span>
            <span className="text-base sm:text-lg font-extrabold tracking-tight text-slate-700">
              Addis Ababa Academy
            </span>
            <span className="text-base sm:text-lg font-bold tracking-tight text-slate-700">
              Pearson Edexcel
            </span>
            <span className="text-base sm:text-lg font-extrabold tracking-tight text-slate-700">
              Google for Education
            </span>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3. THREE CORE ROLES / PERSONAS SECTION                                    */}
      {/* ========================================================================= */}
      <section id="roles" className="py-20 sm:py-28 bg-slate-50 border-y border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-[#FF6000] bg-orange-100/70 px-3 py-1 rounded-full">
              Tailored For Everyone
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mt-3">
              One Unified Account. Three Specialized Experiences.
            </h2>
            <p className="text-sm sm:text-base text-slate-500 mt-3">
              Whether you are mastering school subjects, guiding your child, or leading a classroom, AdadiNEXT adapts seamlessly.
            </p>

            {/* Role Switcher Tabs */}
            <div className="inline-flex bg-white p-1.5 rounded-2xl shadow-sm border border-slate-200/80 mt-7">
              <button
                type="button"
                onClick={() => setActiveRoleTab("student")}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  activeRoleTab === "student"
                    ? "bg-[#FF6000] text-white shadow-md shadow-orange-500/20"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <GraduationCap className="w-4 h-4" />
                <span>For Students</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveRoleTab("parent")}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  activeRoleTab === "parent"
                    ? "bg-rose-500 text-white shadow-md shadow-rose-500/20"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Heart className="w-4 h-4 fill-current" />
                <span>For Parents</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveRoleTab("educator")}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  activeRoleTab === "educator"
                    ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <BookOpen className="w-4 h-4" />
                <span>For Educators</span>
              </button>
            </div>
          </div>

          {/* Active Tab Content Card */}
          <div className="bg-white rounded-3xl p-6 sm:p-12 border border-slate-200/90 shadow-xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {activeRoleTab === "student" && (
              <>
                <div className="lg:col-span-7 space-y-6 text-left">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-50 text-[#FF6000] text-xs font-bold border border-orange-200/70">
                    <GraduationCap className="w-3.5 h-3.5" />
                    <span>Personalized Student Space</span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                    Learn at your own pace with smart practice and instant feedback
                  </h3>
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Say goodbye to confusing lessons. AdadiNEXT breaks complex concepts down into bite-sized interactive quizzes, guided tutorials, and gamified challenges designed specifically for your grade level.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-3">
                      <Zap className="w-5 h-5 text-[#FF6000] shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">Adaptive Practice</h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">Exercises dynamically match your skill level.</p>
                      </div>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-3">
                      <Award className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">Streaks &amp; XP Rewards</h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">Earn badges and celebrate every milestone.</p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2">
                    <Link
                      href="/login?tab=signup"
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#FF6000] hover:bg-[#E85500] text-white font-bold text-xs shadow-md shadow-orange-500/20"
                    >
                      <span>Join as a Student</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>

                {/* Right Illustration Preview */}
                <div className="lg:col-span-5 bg-gradient-to-br from-orange-50 via-white to-amber-50 rounded-2xl p-6 border border-orange-100 text-left space-y-3">
                  <div className="flex justify-between items-center pb-2 border-b border-orange-100">
                    <span className="text-xs font-bold text-slate-800">Grade 6 Mathematics</span>
                    <span className="text-xs font-bold text-[#FF6000] bg-orange-100 px-2 py-0.5 rounded-full">Level 4</span>
                  </div>
                  <div className="space-y-2">
                    <div className="p-3 rounded-xl bg-white border border-slate-100 shadow-sm flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">Linear Equations Quiz</span>
                      <span className="font-bold text-emerald-600">95% &bull; Mastered</span>
                    </div>
                    <div className="p-3 rounded-xl bg-white border border-slate-100 shadow-sm flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">Fractions &amp; Decimals</span>
                      <span className="font-bold text-[#FF6000]">In Progress (80%)</span>
                    </div>
                    <div className="p-3 rounded-xl bg-white border border-slate-100 shadow-sm flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">Geometry: Angles &amp; Polygons</span>
                      <span className="text-slate-400">Up Next</span>
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeRoleTab === "parent" && (
              <>
                <div className="lg:col-span-7 space-y-6 text-left">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-50 text-rose-600 text-xs font-bold border border-rose-200/70">
                    <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
                    <span>Parent &amp; Guardian Command Center</span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                    Stay connected to your child&apos;s educational milestones
                  </h3>
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Enjoy total transparency into what your child is learning. Monitor weekly screen time, set healthy daily limits, receive weekly digest reports, and easily message educators.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-3">
                      <Clock className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">Screen Time Controls</h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">Set daily time caps and safe learning hours.</p>
                      </div>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-3">
                      <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">100% Safe &amp; Verified</h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">Zero ads, curated educational content only.</p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2">
                    <Link
                      href="/login?tab=signup"
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs shadow-md shadow-rose-500/20"
                    >
                      <span>Join as a Parent</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>

                {/* Right Illustration Preview */}
                <div className="lg:col-span-5 bg-gradient-to-br from-rose-50 via-white to-pink-50 rounded-2xl p-6 border border-rose-100 text-left space-y-3">
                  <div className="flex justify-between items-center pb-2 border-b border-rose-100">
                    <span className="text-xs font-bold text-slate-800">Weekly Learning Summary</span>
                    <span className="text-xs font-bold text-rose-600 bg-rose-100 px-2 py-0.5 rounded-full">4h 25m</span>
                  </div>
                  <div className="space-y-2">
                    <div className="p-3 rounded-xl bg-white border border-slate-100 shadow-sm text-xs">
                      <div className="flex justify-between font-semibold text-slate-700 mb-1">
                        <span>Tasks Completed</span>
                        <span className="text-rose-600">14 / 16 (88%)</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-rose-500 rounded-full w-[88%]" />
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-white border border-slate-100 shadow-sm flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">Daily Screen Limit</span>
                      <span className="font-bold text-slate-800">60 mins / day</span>
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeRoleTab === "educator" && (
              <>
                <div className="lg:col-span-7 space-y-6 text-left">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-xs font-bold border border-blue-200/70">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Educator &amp; School Hub</span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                    Supercharge your teaching with automated grading and classroom analytics
                  </h3>
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Focus on inspiring students while AdadiNEXT handles routine tracking. Build custom modules, assign homework, view real-time class heatmaps, and intervene early when students need support.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-3">
                      <BarChart3 className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">Class Performance Radar</h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">Spot learning gaps instantly across subjects.</p>
                      </div>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-3">
                      <Compass className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">Curriculum Builder</h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">Author and publish customized courses easily.</p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2">
                    <Link
                      href="/login?tab=signup"
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20"
                    >
                      <span>Join as an Educator</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>

                {/* Right Illustration Preview */}
                <div className="lg:col-span-5 bg-gradient-to-br from-blue-50 via-white to-indigo-50 rounded-2xl p-6 border border-blue-100 text-left space-y-3">
                  <div className="flex justify-between items-center pb-2 border-b border-blue-100">
                    <span className="text-xs font-bold text-slate-800">Grade 6 Mathematics</span>
                    <span className="text-xs font-bold text-blue-600 bg-blue-100 px-2 py-0.5 rounded-full">48 Students</span>
                  </div>
                  <div className="space-y-2">
                    <div className="p-3 rounded-xl bg-white border border-slate-100 shadow-sm flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">Average Class Attendance</span>
                      <span className="font-bold text-emerald-600">96%</span>
                    </div>
                    <div className="p-3 rounded-xl bg-white border border-slate-100 shadow-sm flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">Submissions Ready to Grade</span>
                      <span className="font-bold text-amber-600">14 Pending</span>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 4. PLATFORM FEATURES & TOOLS                                              */}
      {/* ========================================================================= */}
      <section id="features" className="py-20 sm:py-28 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-[#FF6000] bg-orange-50 px-3 py-1 rounded-full border border-orange-200/60">
              Powerful Tools
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mt-3">
              Engineered to make learning natural and effective
            </h2>
            <p className="text-sm sm:text-base text-slate-500 mt-3">
              Everything students need to excel, parents need to monitor, and educators need to instruct.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-left">
            {/* Feature 3 */}
            <div className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-sm hover:shadow-xl hover:border-emerald-300 transition-all group">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-600 mb-5 group-hover:scale-110 transition-transform">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Verified Content &amp; Safety</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Curated by certified education specialists. Protected environment without ads or unvetted external distractions.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-sm hover:shadow-xl hover:border-purple-300 transition-all group">
              <div className="w-12 h-12 rounded-2xl bg-purple-100 flex items-center justify-center text-purple-600 mb-5 group-hover:scale-110 transition-transform">
                <Layers className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Multi-Profile Single Sign-On</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Switch effortlessly between student, parent, or educator workspaces on one verified email account without re-logging in.
              </p>
            </div>

            {/* Feature 5 */}
            <div className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-sm hover:shadow-xl hover:border-amber-300 transition-all group">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-600 mb-5 group-hover:scale-110 transition-transform">
                <Clock className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Parental Daily Limits</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Help children build balanced habits with customizable daily screen limits and automated milestone updates.
              </p>
            </div>

            {/* Feature 6 */}
            <div className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-sm hover:shadow-xl hover:border-rose-300 transition-all group">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 flex items-center justify-center text-rose-600 mb-5 group-hover:scale-110 transition-transform">
                <Award className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Gamified Mastery Streaks</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Motivate continuous study with badges, XP levels, and friendly peer challenges that make education genuinely rewarding.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 5. HOW IT WORKS (3 SIMPLE STEPS)                                          */}
      {/* ========================================================================= */}
      <section id="how-it-works" className="py-20 sm:py-28 bg-slate-50 border-t border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center">
          <div className="max-w-2xl mx-auto mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-[#FF6000] bg-orange-100/70 px-3 py-1 rounded-full">
              Simple &amp; Fast
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mt-3">
              Get Started in Three Easy Steps
            </h2>
            <p className="text-sm sm:text-base text-slate-500 mt-3">
              Joining AdadiNEXT takes less than two minutes.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left relative">
            {/* Step 1 */}
            <div className="bg-white rounded-3xl p-8 border border-slate-200/90 shadow-sm relative">
              <span className="text-4xl font-black text-orange-200 block mb-4">01</span>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Sign Up &amp; Verify</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Enter your email address and verify with your 6-digit OTP code to protect your account.
              </p>
            </div>

            {/* Step 2 */}
            <div className="bg-white rounded-3xl p-8 border border-slate-200/90 shadow-sm relative">
              <span className="text-4xl font-black text-orange-200 block mb-4">02</span>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Select Your Role</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Choose to register as a Student, Parent, or Educator, so that you can feel different experiences.
              </p>
            </div>

            {/* Step 3 */}
            <div className="bg-white rounded-3xl p-8 border border-slate-200/90 shadow-sm relative">
              <span className="text-4xl font-black text-orange-200 block mb-4">03</span>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Start Learning &amp; Growing</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Access your personalized dashboard with adaptive curriculum, quizzes, and live progress tracking.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 6. CURRICULUM OVERVIEW                                                    */}
      {/* ========================================================================= */}
      <section id="curriculum" className="py-20 sm:py-28 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-[#FF6000] bg-orange-50 px-3 py-1 rounded-full border border-orange-200/60">
              Complete Coverage
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mt-3">
              Standardized Curriculum for Grades 1 Through 12
            </h2>
            <p className="text-sm sm:text-base text-slate-500 mt-3">
              Aligned with national and international learning standards across foundational STEM, languages, and critical thinking.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 text-center">
            {["Mathematics", "Natural Science", "Coding & ICT", "English Literature", "Social Studies", "Arts & Design"].map((subject, idx) => (
              <div key={idx} className="p-5 rounded-2xl bg-slate-50 hover:bg-orange-50/50 border border-slate-200/80 hover:border-orange-300 transition-all cursor-pointer group">
                <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center text-[#FF6000] mx-auto mb-3 group-hover:scale-110 transition-transform">
                  <BookOpen className="w-5 h-5" />
                </div>
                <h3 className="text-xs font-bold text-slate-800">{subject}</h3>
                <p className="text-[10px] text-slate-400 mt-1">Grade 1 &ndash; 12</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 7. TESTIMONIALS / STORIES                                                 */}
      {/* ========================================================================= */}
      <section id="testimonials" className="py-20 sm:py-28 bg-slate-50 border-t border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-[#FF6000] bg-orange-100/70 px-3 py-1 rounded-full">
              Real Impact
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mt-3">
              Hear What Our Community Has to Say
            </h2>
            <p className="text-sm sm:text-base text-slate-500 mt-3">
              Stories from learners, parents, and educators experiencing the AdadiNEXT difference.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
            {/* Student Story */}
            <div className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex gap-1 text-amber-400 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400" />
                  ))}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed italic">
                  &quot;I used to struggle with Grade 6 Algebra. The step-by-step practice quizzes on AdadiNEXT made it fun. I raised my math score to 95% in just 3 weeks!&quot;
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-orange-100 text-[#FF6000] font-bold text-xs flex items-center justify-center">
                  SP
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Sarah Parker</h4>
                  <p className="text-[10px] text-slate-400">Grade 6 Student &bull; Addis Ababa</p>
                </div>
              </div>
            </div>

            {/* Parent Story */}
            <div className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex gap-1 text-amber-400 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400" />
                  ))}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed italic">
                  &quot;As a working parent, the Parent Portal gives me tremendous peace of mind. I can see my daughter&apos;s daily progress and set screen time limits without arguments.&quot;
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-rose-100 text-rose-600 font-bold text-xs flex items-center justify-center">
                  MK
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Marcus Kebede</h4>
                  <p className="text-[10px] text-slate-400">Parent of two learners</p>
                </div>
              </div>
            </div>

            {/* Educator Story */}
            <div className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex gap-1 text-amber-400 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400" />
                  ))}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed italic">
                  &quot;AdadiNEXT automated our homework grading and gave me real-time class heatmaps. I now know exactly which students need extra help before exam day.&quot;
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-600 font-bold text-xs flex items-center justify-center">
                  TD
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Teacher Daniel</h4>
                  <p className="text-[10px] text-slate-400">Lead Science Educator</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 8. FINAL CALL TO ACTION (CTA)                                             */}
      {/* ========================================================================= */}
      <section className="py-20 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-[32px] sm:rounded-[40px] p-8 sm:p-16 text-center text-white relative overflow-hidden shadow-2xl">
            {/* Ambient Background Lighting */}
            <div className="absolute -top-24 -right-24 w-80 h-80 bg-[#FF6000]/30 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-amber-400/20 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 max-w-2xl mx-auto space-y-6">
              <span className="text-xs font-bold uppercase tracking-wider text-orange-300 bg-white/10 px-3.5 py-1.5 rounded-full backdrop-blur-sm">
                Start Today for Free
              </span>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight font-heading leading-tight">
                Ready to inspire lifelong learning?
              </h2>
              <p className="text-xs sm:text-sm md:text-base text-slate-300 max-w-lg mx-auto">
                Join thousands of students, parents, and educators unlocking their true potential with AdadiNEXT.
              </p>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link
                  href="/login?tab=signup"
                  className="w-full sm:w-auto px-8 py-3.5 sm:py-4 rounded-full bg-[#FF6000] hover:bg-[#E85500] text-white font-bold text-sm sm:text-base shadow-lg shadow-orange-500/30 transition-all cursor-pointer"
                >
                  Create Your Free Account
                </Link>
                <Link
                  href="/login?tab=signin"
                  className="w-full sm:w-auto px-7 py-3.5 sm:py-4 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold text-sm sm:text-base border border-white/20 transition-all cursor-pointer backdrop-blur-sm"
                >
                  Sign In
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 9. COMPLETE FOOTER                                                        */}
      {/* ========================================================================= */}
      <footer className="bg-slate-900 text-slate-400 pt-16 pb-12 border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8 pb-12 border-b border-slate-800 text-left">
            {/* Col 1: Brand */}
            <div className="col-span-2 space-y-3">
              <Logo size="md" inverted />
              <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
                Next-generation adaptive learning platform connecting learners, parents, and educators in a personalized ecosystem.
              </p>
              <p className="text-[11px] text-slate-500 pt-2">
                &copy; {new Date().getFullYear()} AdadiNEXT. All rights reserved.
              </p>
            </div>

            {/* Col 2: Solutions */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Solutions</h4>
              <ul className="space-y-2 text-xs">
                <li><Link href="#roles" className="hover:text-white transition-colors">For Students</Link></li>
                <li><Link href="#roles" className="hover:text-white transition-colors">For Parents</Link></li>
                <li><Link href="#roles" className="hover:text-white transition-colors">For Educators</Link></li>
                <li><Link href="#roles" className="hover:text-white transition-colors">Schools &amp; Districts</Link></li>
              </ul>
            </div>

            {/* Col 3: Curriculum */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Curriculum</h4>
              <ul className="space-y-2 text-xs">
                <li><Link href="#curriculum" className="hover:text-white transition-colors">Mathematics</Link></li>
                <li><Link href="#curriculum" className="hover:text-white transition-colors">Natural Sciences</Link></li>
                <li><Link href="#curriculum" className="hover:text-white transition-colors">Coding &amp; ICT</Link></li>
                <li><Link href="#curriculum" className="hover:text-white transition-colors">Languages</Link></li>
              </ul>
            </div>

            {/* Col 4: Platform */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Platform</h4>
              <ul className="space-y-2 text-xs">
                <li><Link href="/login?tab=signin" className="hover:text-white transition-colors">Sign In</Link></li>
                <li><Link href="/login?tab=signup" className="hover:text-white transition-colors">Sign Up</Link></li>
                <li><Link href="/admin/login" className="hover:text-purple-300 text-purple-400 font-semibold transition-colors">Admin Console</Link></li>
                <li><Link href="#how-it-works" className="hover:text-white transition-colors">How It Works</Link></li>
                <li><Link href="#features" className="hover:text-white transition-colors">Security &amp; Safety</Link></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
            <p>Empowering every learner to imagine, build, and excel.</p>
            <div className="flex gap-6">
              <span className="hover:text-slate-400 cursor-pointer">Privacy Policy</span>
              <span className="hover:text-slate-400 cursor-pointer">Terms of Service</span>
              <span className="hover:text-slate-400 cursor-pointer">Contact Support</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
