"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  GraduationCap,
  Heart,
  BookOpen,
  Sparkles,
  ArrowRight,
  ChevronDown,
  ShieldCheck,
  Award,
  BarChart3,
  Compass,
  Layers,
  Globe,
  Menu,
  X,
  Atom,
  Binary,
  Calculator,
  FileCheck,
  Building2,
  Check,
} from "lucide-react";
import { Logo } from "@/components/shared/Logo";

/**
 * Public landing page — the single canonical landing implementation.
 *
 * Content rules (Phase 1): only approved programme copy; Academic Learning
 * is organized by EDUCATIONAL LEVEL (not age); Skills & Interests is
 * organized by AGE-BASED stages (I: 0–8, II: 9–16, III: 17–24, IV: 25+).
 * Academic content enrollment is not available yet — the Academic Learning
 * section and programme cards ARE the exploration; there is no fake
 * academic browse page. Skills & Interests exploration is real: it links
 * to the public /courses catalogue. No invented prices, stats, partners,
 * or outcomes anywhere on this page.
 */
export const LandingHomePage: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-primary selection:text-on-primary overflow-x-hidden">
      {/* ========================================================================= */}
      {/* 1. FLOATING ISLAND NAVBAR                                                 */}
      {/* ========================================================================= */}
      <div className="fixed top-4 inset-x-0 z-50 px-4 sm:px-6 max-w-6xl mx-auto pointer-events-none">
        <header className="pointer-events-auto bg-white/95 backdrop-blur-md rounded-full border border-slate-200/90 shadow-md shadow-slate-200/50 px-4 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between transition-all">
          {/* Left: Brand Logo */}
          <div className="flex-shrink-0">
            <Logo size="sm" />
          </div>

          {/* Center: Navigation Links */}
          <nav className="hidden lg:flex items-center space-x-7 text-xs sm:text-sm font-semibold text-slate-600">
            <Link href="#areas" className="hover:text-primary transition-colors">
              Platform
            </Link>
            <Link href="#academic" className="hover:text-primary transition-colors">
              Academic Learning
            </Link>
            <Link href="#skills" className="hover:text-primary transition-colors">
              Skills &amp; Interests
            </Link>
            <Link href="#programmes" className="hover:text-primary transition-colors">
              Programmes
            </Link>
            <Link href="#how-it-works" className="hover:text-primary transition-colors">
              How It Works
            </Link>
            <Link href="#parents" className="hover:text-primary transition-colors">
              For Parents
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
              className="px-5 py-2 sm:py-2.5 rounded-lg bg-primary hover:bg-primary-hover hover:text-on-primary-hover text-on-primary text-xs sm:text-sm font-bold shadow-md shadow-primary/25 transition-all active:scale-[0.98]"
            >
              Sign Up
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <div className="sm:hidden flex items-center gap-2">
            <Link
              href="/login?tab=signup"
              className="px-3.5 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-bold"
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
              <Link href="#areas" onClick={() => setMobileMenuOpen(false)} className="py-1 hover:text-primary">
                Platform
              </Link>
              <Link href="#academic" onClick={() => setMobileMenuOpen(false)} className="py-1 hover:text-primary">
                Academic Learning
              </Link>
              <Link href="#skills" onClick={() => setMobileMenuOpen(false)} className="py-1 hover:text-primary">
                Skills &amp; Interests
              </Link>
              <Link href="#programmes" onClick={() => setMobileMenuOpen(false)} className="py-1 hover:text-primary">
                Programmes
              </Link>
              <Link href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="py-1 hover:text-primary">
                How It Works
              </Link>
              <Link href="#parents" onClick={() => setMobileMenuOpen(false)} className="py-1 hover:text-primary">
                For Parents
              </Link>
              <Link href="/courses" onClick={() => setMobileMenuOpen(false)} className="py-1 hover:text-primary">
                Browse Courses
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
                className="w-full text-center py-2.5 rounded-lg bg-primary text-on-primary text-xs font-bold shadow-md shadow-primary/20"
              >
                Sign Up
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 2. HERO                                                                   */}
      {/* ========================================================================= */}
      <section className="relative pt-32 sm:pt-40 pb-20 sm:pb-28 overflow-hidden flex flex-col items-center justify-center text-center">
        {/* Concentric Orbit Rings Background Canvas */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none -z-0 overflow-hidden">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-gradient-to-tr from-orange-100/40 via-amber-50/30 to-blue-50/30 rounded-full blur-3xl" />
          <svg
            className="w-[980px] sm:w-[1300px] md:w-[1500px] h-[980px] sm:h-[1300px] md:h-[1500px] opacity-75"
            viewBox="0 0 1000 1000"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle cx="500" cy="500" r="180" stroke="#E2E8F0" strokeWidth="1.2" strokeDasharray="3 3" />
            <path
              d="M 500 320 A 180 180 0 0 1 680 500"
              stroke="#FF7A00"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.85"
            />
            <circle cx="500" cy="500" r="280" stroke="#E2E8F0" strokeWidth="1.2" />
            <path
              d="M 220 500 A 280 280 0 0 1 360 257"
              stroke="#3B82F6"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.75"
            />
            <circle cx="500" cy="500" r="380" stroke="#E2E8F0" strokeWidth="1.2" strokeDasharray="4 4" />
            <path
              d="M 768 232 A 380 380 0 0 1 880 500"
              stroke="#FF7A00"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.65"
            />
            <circle cx="500" cy="500" r="480" stroke="#F1F5F9" strokeWidth="1.2" />
            <path
              d="M 160 500 A 480 480 0 0 1 500 20"
              stroke="#10B981"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.5"
            />
          </svg>

          {/* Floating Orbit Badges (decorative only) */}
          <div className="absolute top-[20%] right-[15%] sm:right-[20%] transform translate-x-1/2 -translate-y-1/2 hidden sm:flex items-center justify-center w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-white shadow-xl shadow-slate-200/80 border border-slate-100">
            <Atom className="w-6 h-6 text-primary" />
          </div>
          <div className="absolute top-[42%] right-[6%] sm:right-[10%] transform translate-x-1/2 -translate-y-1/2 hidden md:flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white shadow-xl shadow-slate-200/80 border border-slate-100">
            <Globe className="w-5 h-5 text-blue-500" />
          </div>
          <div className="absolute bottom-[28%] right-[10%] sm:right-[16%] transform translate-x-1/2 translate-y-1/2 hidden sm:flex items-center justify-center w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-white shadow-xl shadow-slate-200/80 border border-slate-100">
            <Award className="w-6 h-6 text-amber-500" />
          </div>
          <div className="absolute bottom-[18%] right-[24%] sm:right-[28%] transform translate-x-1/2 translate-y-1/2 hidden lg:flex items-center justify-center w-10 h-10 rounded-2xl bg-white shadow-lg shadow-slate-200/80 border border-slate-100">
            <FileCheck className="w-5 h-5 text-emerald-500" />
          </div>
          <div className="absolute top-[22%] left-[16%] sm:left-[22%] transform -translate-x-1/2 -translate-y-1/2 hidden sm:flex items-center justify-center w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-white shadow-xl shadow-slate-200/80 border border-slate-100">
            <Sparkles className="w-6 h-6 text-primary" />
          </div>
          <div className="absolute top-[45%] left-[8%] sm:left-[12%] transform -translate-x-1/2 -translate-y-1/2 hidden md:flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white shadow-xl shadow-slate-200/80 border border-slate-100">
            <Calculator className="w-5 h-5 text-purple-600" />
          </div>
          <div className="absolute bottom-[30%] left-[12%] sm:left-[18%] transform -translate-x-1/2 translate-y-1/2 hidden sm:flex items-center justify-center w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-white shadow-xl shadow-slate-200/80 border border-slate-100">
            <Binary className="w-6 h-6 text-sky-500" />
          </div>
          <div className="absolute bottom-[18%] left-[26%] sm:left-[30%] transform -translate-x-1/2 translate-y-1/2 hidden lg:flex items-center justify-center w-10 h-10 rounded-2xl bg-white shadow-lg shadow-slate-200/80 border border-slate-100">
            <Heart className="w-5 h-5 fill-indigo-accent text-indigo-accent" />
          </div>
        </div>

        {/* Hero Foreground Content */}
        <div className="relative z-10 max-w-4xl mx-auto px-4 flex flex-col items-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-slate-200/80 shadow-sm text-xs font-semibold text-slate-700 mb-6">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span className="text-slate-600">One account. A complete learning journey.</span>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold text-slate-900 tracking-tight font-heading max-w-3xl leading-[1.1] sm:leading-[1.08]">
            One platform for the whole learning journey
          </h1>

          <p className="text-sm sm:text-base md:text-lg text-slate-500 max-w-2xl mx-auto mt-4 sm:mt-5 font-normal leading-relaxed">
            AdadiNEXT is a unified digital learning and academic journey platform — structured
            academic learning from early childhood through higher education and continuing
            education, alongside practical, creative, digital, and personal skills.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 mt-7 sm:mt-8 w-full max-w-lg">
            <Link
              href="/login?tab=signup"
              className="w-full sm:w-auto px-8 py-3.5 sm:py-4 rounded-lg bg-primary hover:bg-primary-hover hover:text-on-primary-hover text-on-primary font-bold text-sm sm:text-base shadow-lg shadow-primary/25 transition-all flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer"
            >
              <span>Create your account</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/courses"
              className="w-full sm:w-auto px-6 py-3.5 sm:py-4 rounded-full bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm sm:text-base border border-slate-200 shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Compass className="w-4 h-4 text-slate-500" />
              <span>Explore courses</span>
            </Link>
          </div>
          <p className="text-xs text-slate-400 mt-4">
            Already have an account?{" "}
            <Link href="/login?tab=signin" className="font-semibold text-primary-hover hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3. FOUR CONNECTED AREAS                                                   */}
      {/* ========================================================================= */}
      <section id="areas" className="py-20 sm:py-28 bg-slate-50 border-y border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary-tint px-3 py-1 rounded-full">
              One Platform, Four Connected Areas
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mt-3">
              Academic Learning and Skills &amp; Interests, in one place
            </h2>
            <p className="text-sm sm:text-base text-slate-500 mt-3">
              Academic Learning and Skills &amp; Interests are two distinct pillars in one
              platform, connected with Achievements and Progress under a single account.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-left">
            <div className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-sm">
              <div className="w-12 h-12 rounded-2xl bg-primary-tint flex items-center justify-center text-primary mb-5">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Academic Learning</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Structured learning across educational levels, from early childhood through
                higher education and continuing education.
              </p>
              <Link href="#academic" className="inline-flex items-center gap-1.5 text-xs font-bold text-primary-hover hover:underline mt-4">
                Learn more <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-sm">
              <div className="w-12 h-12 rounded-2xl bg-indigo-tint flex items-center justify-center text-indigo-accent mb-5">
                <Compass className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Skills &amp; Interests</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Explore interests and develop practical, creative, digital, and personal
                skills, at your own pace.
              </p>
              <Link href="/courses" className="inline-flex items-center gap-1.5 text-xs font-bold text-primary-hover hover:underline mt-4">
                Browse courses <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-sm">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-600 mb-5">
                <Award className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Achievements</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Recognition of eligible accomplishments through approved achievements,
                badges, certificates, and competitions.
              </p>
              <Link href="#progress" className="inline-flex items-center gap-1.5 text-xs font-bold text-primary-hover hover:underline mt-4">
                How recognition works <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-sm">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-600 mb-5">
                <BarChart3 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Progress</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Learners review learning activity, results, development, and achievements,
                with appropriate parent visibility.
              </p>
              <Link href="#progress" className="inline-flex items-center gap-1.5 text-xs font-bold text-primary-hover hover:underline mt-4">
                See how progress works <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 4. ACADEMIC LEARNING (pillar 1 — organized by EDUCATIONAL LEVEL)         */}
      {/* ========================================================================= */}
      <section id="academic" className="py-20 sm:py-28 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-7">
              <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary-tint px-3 py-1 rounded-full">
                Pillar 1 · Academic Learning
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mt-3">
                Structured learning, organized by educational level
              </h2>
              <p className="text-sm sm:text-base text-slate-500 mt-4 leading-relaxed">
                Academic Learning follows a clear structure — Programme, then Segment, then
                Grade, then Subject, then Topic, then learning resources. Learners follow
                the level they are studying at, from early childhood through school and
                into higher, professional, and continuing education.
              </p>
              <p className="text-sm sm:text-base text-slate-500 mt-3 leading-relaxed">
                Academic Learning is organized by <strong className="font-semibold text-slate-800">educational level</strong>,
                not by age. Higher Education, Professional Education, and Continuing
                Education are open to eligible users regardless of age.
              </p>

              <div className="flex flex-wrap items-center gap-2 mt-6" aria-label="Academic Learning structure">
                {["Programme", "Segment", "Grade", "Subject", "Topic", "Resource"].map((step, idx, arr) => (
                  <span key={step} className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200">
                      {step}
                    </span>
                    {idx < arr.length - 1 && <ChevronDown className="w-3.5 h-3.5 text-slate-300 rotate-[-90deg]" />}
                  </span>
                ))}
              </div>

              <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-left">
                <h3 className="text-sm font-bold text-slate-900">Academic content enrollment is not available yet</h3>
                <p className="text-xs text-slate-600 leading-relaxed mt-1.5">
                  The three programmes below describe what Academic Learning covers. Subjects,
                  topics, and resources will appear here once academic content is published.
                  You can already explore Skills &amp; Interests courses today.
                </p>
                <Link
                  href="/courses"
                  className="inline-flex items-center gap-2 px-5 py-2.5 mt-4 rounded-lg bg-primary hover:bg-primary-hover hover:text-on-primary-hover text-on-primary font-bold text-xs shadow-md shadow-primary/20"
                >
                  <span>Browse Skills &amp; Interests courses</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="bg-slate-50 rounded-3xl p-6 sm:p-8 border border-slate-200/90">
                <h3 className="text-sm font-bold text-slate-900 mb-4">Educational levels covered</h3>
                <ul className="space-y-2.5 text-sm text-slate-600">
                  {[
                    "Early Childhood",
                    "Grades 1–4",
                    "Grades 5–8",
                    "Grades 9–10",
                    "Grades 11–12",
                    "Higher Education",
                    "Professional Education",
                    "Continuing Education",
                  ].map((level) => (
                    <li key={level} className="flex items-center gap-2.5">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{level}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-slate-500 leading-relaxed mt-5 pt-4 border-t border-slate-200">
                  Levels are educational stages, not age groups. A learner follows the
                  level they are studying at — age does not decide academic placement.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 5. SKILLS & INTERESTS (pillar 2 — organized by AGE-BASED stages)         */}
      {/* ========================================================================= */}
      <section id="skills" className="py-20 sm:py-28 bg-slate-50 border-y border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-7">
              <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary-tint px-3 py-1 rounded-full">
                Pillar 2 · Skills &amp; Interests
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mt-3">
                Explore interests, build real skills
              </h2>
              <p className="text-sm sm:text-base text-slate-500 mt-4 leading-relaxed">
                Skills &amp; Interests is a marketplace of courses created by educators and
                institutions — from programming and science to creative arts, communication,
                and practical skills. Each course is organized into modules, lessons, and
                learning materials, and every course is reviewed before it is published.
                Learn at your own pace, anywhere.
              </p>
              <p className="text-sm sm:text-base text-slate-500 mt-3 leading-relaxed">
                Skills &amp; Interests is organized by <strong className="font-semibold text-slate-800">age-based stages</strong> —
                different from Academic Learning, which is organized by educational level.
              </p>

              <div className="flex flex-wrap items-center gap-2 mt-6" aria-label="Skills and Interests structure">
                {["Course", "Module", "Lesson", "Materials"].map((step, idx, arr) => (
                  <span key={step} className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-700 bg-white px-3 py-1.5 rounded-full border border-slate-200">
                      {step}
                    </span>
                    {idx < arr.length - 1 && <ChevronDown className="w-3.5 h-3.5 text-slate-300 rotate-[-90deg]" />}
                  </span>
                ))}
              </div>

              <div className="pt-6">
                <Link
                  href="/courses"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary hover:bg-primary-hover hover:text-on-primary-hover text-on-primary font-bold text-sm shadow-md shadow-primary/20"
                >
                  <span>Explore Skills &amp; Interests</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-sm">
                <h3 className="text-sm font-bold text-slate-900 mb-1.5">Age-based stages</h3>
                <p className="text-xs text-slate-500 leading-relaxed mb-4">
                  Skills &amp; Interests activities are grouped by age stage, so learners
                  find activities suited to their stage of life.
                </p>
                <ul className="space-y-3 text-sm">
                  {[
                    { stage: "Stage I", ages: "Ages 0–8", note: "Early exploration and creativity" },
                    { stage: "Stage II", ages: "Ages 9–16", note: "Building interests and foundations" },
                    { stage: "Stage III", ages: "Ages 17–24", note: "Career and advanced skills" },
                    { stage: "Stage IV", ages: "Ages 25 and above", note: "Professional and lifelong learning" },
                  ].map((row) => (
                    <li key={row.stage} className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100">
                      <span className="text-xs font-bold text-primary bg-primary-tint px-2.5 py-1 rounded-full shrink-0">
                        {row.stage}
                      </span>
                      <span>
                        <span className="block text-xs font-bold text-slate-800">{row.ages}</span>
                        <span className="block text-xs text-slate-500 mt-0.5">{row.note}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 6. THE THREE PROGRAMMES                                                   */}
      {/* ========================================================================= */}
      <section id="programmes" className="py-20 sm:py-28 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary-tint px-3 py-1 rounded-full">
              Three Programmes
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mt-3">
              One journey, three programmes
            </h2>
            <p className="text-sm sm:text-base text-slate-500 mt-3">
              Each programme covers specific educational levels in Academic Learning and
              matching age stages in Skills &amp; Interests. The two pillars stay distinct:
              academic coverage follows educational level, skills coverage follows age.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left items-stretch">
            {/* Programme 1 — Adadiko Kids Program */}
            <article className="bg-white rounded-3xl p-7 sm:p-8 border border-slate-200/90 shadow-sm flex flex-col">
              <div className="w-12 h-12 rounded-2xl bg-primary-tint flex items-center justify-center text-primary mb-5">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">Adadiko Kids Program</h3>
              <p className="text-sm text-slate-500 leading-relaxed mt-3 flex-1">
                Supports early learning, school readiness, and foundational primary
                education. Covers Early Childhood and Grades 1–4, helping young learners
                build essential knowledge through reading, writing, mathematics, basic
                science, languages, shapes, patterns, and problem-solving. Alongside
                academic learning, children can explore age-appropriate interests through
                drawing, music, puzzles, creativity, early reading, and basic digital
                interaction.
              </p>
              <div className="mt-6 pt-5 border-t border-slate-100 space-y-3 text-xs">
                <p>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">Academic coverage · by level</span>
                  <span className="font-semibold text-slate-700">Early Childhood and Grades 1–4</span>
                </p>
                <p>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">Skills &amp; Interests · by age</span>
                  <span className="font-semibold text-slate-700">Stage I, ages 0–8</span>
                </p>
              </div>
            </article>

            {/* Programme 2 — Adadiko Gamme Program */}
            <article className="bg-white rounded-3xl p-7 sm:p-8 border border-slate-200/90 shadow-sm flex flex-col">
              <div className="w-12 h-12 rounded-2xl bg-indigo-tint flex items-center justify-center text-indigo-accent mb-5">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">Adadiko Gamme Program</h3>
              <p className="text-sm text-slate-500 leading-relaxed mt-3 flex-1">
                Supports middle and secondary academic development across Grades 5–8 and
                Grades 9–10. Learners strengthen understanding of mathematics, science,
                languages, social studies, and ICT while developing the knowledge and
                confidence needed for continued education. Also encourages exploration
                beyond school subjects through programming, science, astronomy, creative
                arts, communication, debate, presentation, logical problem-solving, and
                STEM activities.
              </p>
              <div className="mt-6 pt-5 border-t border-slate-100 space-y-3 text-xs">
                <p>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">Academic coverage · by level</span>
                  <span className="font-semibold text-slate-700">Grades 5–8 and Grades 9–10</span>
                </p>
                <p>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">Skills &amp; Interests · by age</span>
                  <span className="font-semibold text-slate-700">Stage II, ages 9–16</span>
                </p>
              </div>
            </article>

            {/* Programme 3 — Adadiko Gamme G Program */}
            <article className="bg-white rounded-3xl p-7 sm:p-8 border border-slate-200/90 shadow-sm flex flex-col">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-600 mb-5">
                <GraduationCap className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">Adadiko Gamme G Program</h3>
              <p className="text-sm text-slate-500 leading-relaxed mt-3 flex-1">
                Supports advanced academic learning, examination preparation, higher
                education, professional development, and lifelong learning. Covers Grades
                11–12 and extends into university-level subjects, academic preparation,
                research, and advanced study. Also supports career-focused development in
                business, technology, management, and leadership, alongside continuing
                education, upskilling, and reskilling. Skills &amp; Interests opportunities
                include programming, artificial intelligence, data science,
                entrepreneurship, research, digital marketing, and other professional and
                creative skills.
              </p>
              <div className="mt-6 pt-5 border-t border-slate-100 space-y-3 text-xs">
                <p>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">Academic coverage · by level</span>
                  <span className="font-semibold text-slate-700">Grades 11–12, Higher Education, Professional Education, and Continuing Education</span>
                </p>
                <p>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">Skills &amp; Interests · by age</span>
                  <span className="font-semibold text-slate-700">Stage III, ages 17–24, and Stage IV, ages 25 and above</span>
                </p>
              </div>
            </article>
          </div>

          <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6 text-left max-w-4xl mx-auto">
            <p className="text-sm text-slate-600 leading-relaxed">
              <strong className="font-bold text-slate-900">How to read the coverage above: </strong>
              Academic Learning is organized by educational level — not by age. Skills &amp;
              Interests is organized by age-based stages. Higher Education, Professional
              Education, and Continuing Education are open to eligible users regardless of
              age, and Stage IV is specifically the Skills &amp; Interests stage for ages 25
              and above.
            </p>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 7. LEARNING JOURNEY (how it works)                                        */}
      {/* ========================================================================= */}
      <section id="how-it-works" className="py-20 sm:py-28 bg-slate-50 border-y border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center">
          <div className="max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary-tint px-3 py-1 rounded-full">
              Simple To Start
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mt-3">
              Your learning journey in four steps
            </h2>
            <p className="text-sm sm:text-base text-slate-500 mt-3">
              One unified account carries you across both pillars — no separate
              accounts for Academic Learning and Skills &amp; Interests.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-left">
            {[
              { n: "01", title: "Create your account", text: "Sign up with your email address and a password." },
              { n: "02", title: "Verify your email", text: "Confirm your email with the 6-digit code sent to your inbox." },
              { n: "03", title: "Choose your profile", text: "Register as a Learner, Parent, Educator, or Institution Representative. You can add more profiles later." },
              { n: "04", title: "Start exploring", text: "Browse Skills & Interests courses today, and explore the Academic Learning programmes above." },
            ].map((step) => (
              <div key={step.n} className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-sm">
                <span className="text-4xl font-black text-primary-light block mb-4">{step.n}</span>
                <h3 className="text-base font-bold text-slate-900 mb-2">{step.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 8. WHO IT IS FOR (role entry points — ?role= preselection only)           */}
      {/* ========================================================================= */}
      <section id="roles" className="py-20 sm:py-28 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary-tint px-3 py-1 rounded-full">
              Tailored For Everyone
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mt-3">
              One unified account. Experiences for every role.
            </h2>
            <p className="text-sm sm:text-base text-slate-500 mt-3">
              Whether you are learning, guiding a child, teaching, or representing an
              institution, AdadiNEXT adapts to your role. Choose yours to start — you
              can add more profiles later.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-left">
            <div className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-sm flex flex-col">
              <div className="w-12 h-12 rounded-2xl bg-primary-tint flex items-center justify-center text-primary mb-5">
                <GraduationCap className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Learner</h3>
              <p className="text-xs text-slate-500 leading-relaxed flex-1">
                Follow structured academic learning and explore skills courses, track your
                progress, and earn certificates for courses you complete.
              </p>
              <Link
                href="/login?tab=signup&role=student"
                className="inline-flex items-center gap-2 px-5 py-2.5 mt-5 rounded-lg bg-primary hover:bg-primary-hover hover:text-on-primary-hover text-on-primary font-bold text-xs shadow-md shadow-primary/20 w-fit"
              >
                <span>Join as a Learner</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-sm flex flex-col">
              <div className="w-12 h-12 rounded-2xl bg-indigo-tint flex items-center justify-center text-indigo-accent mb-5">
                <Heart className="w-6 h-6 fill-indigo-accent" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Parent</h3>
              <p className="text-xs text-slate-500 leading-relaxed flex-1">
                Follow your child&apos;s learning activity, results, and achievements, and
                stay connected to their progress.
              </p>
              <Link
                href="/login?tab=signup&role=parent"
                className="inline-flex items-center gap-2 px-5 py-2.5 mt-5 rounded-lg border border-slate-300 bg-white text-slate-800 font-bold text-xs hover:bg-slate-50 w-fit"
              >
                <span>Join as a Parent</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-sm flex flex-col">
              <div className="w-12 h-12 rounded-2xl bg-indigo-tint flex items-center justify-center text-indigo-accent mb-5">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Educator</h3>
              <p className="text-xs text-slate-500 leading-relaxed flex-1">
                Create courses for the Skills &amp; Interests marketplace, guide learners,
                and see how your courses are doing.
              </p>
              <Link
                href="/login?tab=signup&role=educator"
                className="inline-flex items-center gap-2 px-5 py-2.5 mt-5 rounded-lg border border-slate-300 bg-white text-slate-800 font-bold text-xs hover:bg-slate-50 w-fit"
              >
                <span>Join as an Educator</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-sm flex flex-col">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-600 mb-5">
                <Building2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Partner Institution</h3>
              <p className="text-xs text-slate-500 leading-relaxed flex-1">
                Register your school or organization, invite educators, and review courses
                your educators create before they reach learners.
              </p>
              <Link
                href="/login?tab=signup&role=institution_representative"
                className="inline-flex items-center gap-2 px-5 py-2.5 mt-5 rounded-lg border border-slate-300 bg-white text-slate-800 font-bold text-xs hover:bg-slate-50 w-fit"
              >
                <span>Register an Institution</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 9. PARENT EXPERIENCE + LEARNER PROGRESS + ACHIEVEMENTS                   */}
      {/* ========================================================================= */}
      <section id="parents" className="py-20 sm:py-28 bg-slate-50 border-y border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary-tint px-3 py-1 rounded-full">
              Parents &amp; Progress
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mt-3">
              Stay connected to learning, every step of the way
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-left">
            {/* Parent experience */}
            <div className="bg-white rounded-3xl p-7 sm:p-10 border border-slate-200/90 shadow-sm">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-tint text-indigo-accent text-xs font-bold border border-indigo-tint">
                <Heart className="w-3.5 h-3.5 fill-indigo-accent text-indigo-accent" />
                <span>For Parents &amp; Guardians</span>
              </div>
              <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-4">
                See how your child is learning
              </h3>
              <p className="text-sm text-slate-500 leading-relaxed mt-3">
                Parents view the learning activity, results, development, and achievements
                of children linked to their account through the approved linking process.
              </p>
              <p className="text-sm text-slate-500 leading-relaxed mt-3">
                Child linking is not available yet — the approved process for linking a
                child to a parent account is still being set up. Until then, parents can
                create an account and explore the platform.
              </p>
              <div className="pt-4">
                <Link
                  href="/login?tab=signup&role=parent"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-slate-300 bg-white text-slate-800 font-bold text-xs hover:bg-slate-50"
                >
                  <span>Join as a Parent</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Learner progress + achievements */}
            <div id="progress" className="bg-white rounded-3xl p-7 sm:p-10 border border-slate-200/90 shadow-sm scroll-mt-32">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-tint text-primary text-xs font-bold border border-primary-tint">
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Progress &amp; Achievements</span>
              </div>
              <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-4">
                Progress you can see, achievements that count
              </h3>
              <p className="text-sm text-slate-500 leading-relaxed mt-3">
                Learners review their learning activity, results, development, and
                achievements in one place — and parents see the same progress for children
                linked to their account.
              </p>
              <ul className="space-y-2.5 mt-5 text-sm text-slate-600">
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="font-semibold text-slate-800">Certificates are real today:</strong>{" "}
                    learners who complete a marketplace course receive a certificate for that course.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="font-semibold text-slate-800">Achievements, badges, and competitions</strong>{" "}
                    are part of the platform&apos;s recognition area: eligible accomplishments are
                    recognized through approved achievements, badges, certificates, and competitions.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    Learning content is reviewed before it is published, and learner accounts
                    stay separate from educator and institution workspaces.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 10. LANGUAGES & ACCESSIBILITY                                             */}
      {/* ========================================================================= */}
      <section id="languages" className="py-20 sm:py-28 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-7">
              <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary-tint px-3 py-1 rounded-full">
                Languages
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mt-3">
                Learning in the languages learners speak
              </h2>
              <p className="text-sm sm:text-base text-slate-500 mt-4 leading-relaxed">
                AdadiNEXT is planned in five languages — English, Amharic, Afaan Oromo,
                Tigrinya, and Arabic. Which languages launch first is still being decided,
                and translations are still being prepared, so content is in English today.
                Once you are signed in, you can already choose your preferred language in
                the app — your choice is saved for your next visit.
              </p>
              <p className="text-sm sm:text-base text-slate-500 mt-3 leading-relaxed">
                The platform is built to work on desktop, tablet, and mobile, and its
                typography supports Ethiopic and Arabic scripts alongside Latin text.
              </p>
            </div>
            <div className="lg:col-span-5">
              <div className="bg-slate-50 rounded-3xl p-6 sm:p-8 border border-slate-200/90">
                <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <Globe className="w-4 h-4 text-primary" />
                  Planned languages
                </h3>
                <ul className="space-y-2.5 text-sm text-slate-600">
                  {[
                    "English",
                    "Amharic",
                    "Afaan Oromo",
                    "Tigrinya",
                    "Arabic",
                  ].map((lang) => (
                    <li key={lang} className="flex items-center gap-2.5">
                      <Layers className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>{lang}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-slate-500 leading-relaxed mt-5 pt-4 border-t border-slate-200">
                  Planned — not all languages are live yet. The launch set will be
                  confirmed as translations are completed.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 11. FINAL CALL TO ACTION                                                  */}
      {/* ========================================================================= */}
      <section className="py-20 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-[32px] sm:rounded-[40px] p-8 sm:p-16 text-center text-white relative overflow-hidden shadow-2xl">
            <div className="absolute -top-24 -right-24 w-80 h-80 bg-primary/30 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-amber-400/20 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 max-w-2xl mx-auto space-y-6">
              <span className="text-xs font-bold uppercase tracking-wider text-primary-light bg-white/10 px-3.5 py-1.5 rounded-full backdrop-blur-sm">
                One Account · Two Pillars
              </span>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight font-heading leading-tight">
                Ready to start your learning journey?
              </h2>
              <p className="text-xs sm:text-sm md:text-base text-slate-300 max-w-lg mx-auto">
                Join learners, parents, educators, and institutions on AdadiNEXT — explore
                Skills &amp; Interests courses today and follow the Academic Learning
                programmes as they open.
              </p>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link
                  href="/login?tab=signup"
                  className="w-full sm:w-auto px-8 py-3.5 sm:py-4 rounded-lg bg-primary hover:bg-primary-hover hover:text-on-primary-hover text-on-primary font-bold text-sm sm:text-base shadow-lg shadow-primary/30 transition-all cursor-pointer"
                >
                  Create Your Account
                </Link>
                <Link
                  href="/courses"
                  className="w-full sm:w-auto px-7 py-3.5 sm:py-4 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold text-sm sm:text-base border border-white/20 transition-all cursor-pointer backdrop-blur-sm"
                >
                  Browse Courses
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
      {/* 12. FOOTER                                                                */}
      {/* ========================================================================= */}
      <footer className="bg-slate-900 text-slate-400 pt-16 pb-12 border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8 pb-12 border-b border-slate-800 text-left">
            {/* Col 1: Brand */}
            <div className="col-span-2 space-y-3">
              <Logo size="md" inverted />
              <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
                A unified digital learning and academic journey platform — Academic
                Learning and Skills &amp; Interests in one account.
              </p>
              <p className="text-[11px] text-slate-500 pt-2">
                &copy; {new Date().getFullYear()} AdadiNEXT. All rights reserved.
              </p>
            </div>

            {/* Col 2: Platform */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Platform</h4>
              <ul className="space-y-2 text-xs">
                <li><Link href="#areas" className="hover:text-white transition-colors">Four Areas</Link></li>
                <li><Link href="#academic" className="hover:text-white transition-colors">Academic Learning</Link></li>
                <li><Link href="#skills" className="hover:text-white transition-colors">Skills &amp; Interests</Link></li>
                <li><Link href="#programmes" className="hover:text-white transition-colors">Programmes</Link></li>
              </ul>
            </div>

            {/* Col 3: Explore */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Explore</h4>
              <ul className="space-y-2 text-xs">
                <li><Link href="/courses" className="hover:text-white transition-colors">Browse Courses</Link></li>
                <li><Link href="#how-it-works" className="hover:text-white transition-colors">How It Works</Link></li>
                <li><Link href="#parents" className="hover:text-white transition-colors">For Parents</Link></li>
                <li><Link href="#languages" className="hover:text-white transition-colors">Languages</Link></li>
              </ul>
            </div>

            {/* Col 4: Account */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Account</h4>
              <ul className="space-y-2 text-xs">
                <li><Link href="/login?tab=signin" className="hover:text-white transition-colors">Sign In</Link></li>
                <li><Link href="/login?tab=signup" className="hover:text-white transition-colors">Sign Up</Link></li>
                <li><Link href="/admin/login" className="hover:text-purple-300 text-purple-400 font-semibold transition-colors">Admin Console</Link></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
            <p>Empowering every learner to imagine, build, and excel.</p>
            {/* Privacy / Terms / Contact are plain text, not links: no such
                pages exist yet, and they must not look clickable. */}
            <div className="flex gap-6">
              <span>Privacy Policy</span>
              <span>Terms of Service</span>
              <span>Contact Support</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
