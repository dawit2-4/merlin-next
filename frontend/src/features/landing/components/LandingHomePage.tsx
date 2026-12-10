"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  GraduationCap,
  Heart,
  BookOpen,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Award,
  BarChart3,
  Compass,
  Globe,
  Menu,
  X,
  Atom,
  Check,
  Building2,
} from "lucide-react";
import { Logo } from "@/components/shared/Logo";

/**
 * Public landing page — the single canonical landing implementation.
 *
 * Content rules (Phase 1 + refinement): only approved programme copy;
 * Academic Learning is organized by EDUCATIONAL LEVEL (not age);
 * Skills & Interests is organized by AGE-BASED stages (I: 0–8, II: 9–16,
 * III: 17–24, IV: 25+). Academic content enrollment is not available
 * yet — the Academic Learning section and programme cards ARE the
 * exploration; there is no fake academic browse page. Skills &
 * Interests exploration is real: it links to the public /courses
 * catalogue. No invented prices, stats, partners, or outcomes anywhere.
 *
 * Copy rules: short headlines, one or two concise sentences per
 * section, benefits over feature lists. Every sentence earns its place.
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
              Get Started
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <div className="sm:hidden flex items-center gap-2">
            <Link
              href="/login?tab=signup"
              className="px-3.5 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-bold"
            >
              Get Started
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
          <div className="sm:hidden mt-2 pointer-events-auto bg-white rounded-3xl border border-slate-200/90 shadow-xl p-5 space-y-3">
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
                Get Started
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 2. HERO                                                                   */}
      {/* ========================================================================= */}
      <section className="relative pt-32 sm:pt-40 pb-20 sm:pb-24 overflow-hidden flex flex-col items-center justify-center text-center">
        {/* Orbit Rings Background Canvas */}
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
          <div className="absolute top-[22%] left-[16%] sm:left-[22%] transform -translate-x-1/2 -translate-y-1/2 hidden sm:flex items-center justify-center w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-white shadow-xl shadow-slate-200/80 border border-slate-100">
            <Sparkles className="w-6 h-6 text-primary" />
          </div>
        </div>

        {/* Hero Foreground Content */}
        <div className="relative z-10 max-w-4xl mx-auto px-4 flex flex-col items-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-slate-200/80 shadow-sm text-xs font-semibold text-slate-700 mb-6">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span className="text-slate-600">One account. A complete learning journey.</span>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold text-slate-900 tracking-tight font-heading max-w-3xl leading-[1.1] sm:leading-[1.08]">
            Learning that grows with you.
          </h1>

          <p className="text-sm sm:text-base md:text-lg text-slate-500 max-w-2xl mx-auto mt-4 sm:mt-5 font-normal leading-relaxed">
            Explore academic learning and discover skills for your future — all in one place.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 mt-7 sm:mt-8 w-full max-w-lg">
            <Link
              href="/courses"
              className="w-full sm:w-auto px-8 py-3.5 sm:py-4 rounded-lg bg-primary hover:bg-primary-hover hover:text-on-primary-hover text-on-primary font-bold text-sm sm:text-base shadow-lg shadow-primary/25 transition-all flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              <span>Explore Learning</span>
            </Link>
            <Link
              href="/login?tab=signup"
              className="w-full sm:w-auto px-6 py-3.5 sm:py-4 rounded-full bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm sm:text-base border border-slate-200 shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4 text-slate-500" />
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
      {/* 3. TWO PILLARS, ONE ACCOUNT                                               */}
      {/* ========================================================================= */}
      <section id="areas" className="py-16 sm:py-20 bg-slate-50 border-y border-slate-200/80 scroll-mt-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary-tint px-3 py-1 rounded-full">
              Two Pillars, One Account
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mt-3">
              School learning and life skills, side by side
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
            {/* Academic Learning — level-based identity */}
            <div className="bg-white rounded-3xl p-7 sm:p-8 border border-slate-200/90 shadow-sm border-t-4 border-t-primary">
              <div className="w-12 h-12 rounded-2xl bg-primary-tint flex items-center justify-center text-primary mb-5">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">Academic Learning</h3>
              <p className="text-sm text-slate-500 leading-relaxed mt-2">
                Structured learning organized by educational level — from early
                childhood through school and into higher, professional, and
                continuing education.
              </p>
              <p className="mt-4">
                <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                  By level, not by age
                </span>
              </p>
              <Link href="#academic" className="inline-flex items-center gap-1.5 text-sm font-bold text-primary-hover hover:underline mt-5">
                See how it works <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Skills & Interests — age-stage identity */}
            <div className="bg-white rounded-3xl p-7 sm:p-8 border border-slate-200/90 shadow-sm border-t-4 border-t-indigo-accent">
              <div className="w-12 h-12 rounded-2xl bg-indigo-tint flex items-center justify-center text-indigo-accent mb-5">
                <Compass className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">Skills &amp; Interests</h3>
              <p className="text-sm text-slate-500 leading-relaxed mt-2">
                Practical courses by age stage — programming, science, arts,
                business, and more, created by educators and institutions and
                reviewed before publishing.
              </p>
              <p className="mt-4">
                <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                  By age stage, at your own pace
                </span>
              </p>
              <Link href="/courses" className="inline-flex items-center gap-1.5 text-sm font-bold text-primary-hover hover:underline mt-5">
                Browse courses <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <p className="text-center text-sm text-slate-500 mt-8">
            Achievements and Progress connect both pillars — certificates for
            completed courses, and progress you and your parents can see.
          </p>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 4. ACADEMIC LEARNING (pillar 1 — organized by EDUCATIONAL LEVEL)         */}
      {/* ========================================================================= */}
      <section id="academic" className="py-16 sm:py-20 bg-white scroll-mt-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-7">
              <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary-tint px-3 py-1 rounded-full">
                Pillar 1 · Academic Learning
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mt-3">
                Learn by level, not by age
              </h2>
              <p className="text-sm sm:text-base text-slate-500 mt-4 leading-relaxed">
                Academic Learning follows a clear path — Programme, Segment,
                Grade, Subject, Topic, Resource. You follow the level you are
                studying at, from early childhood into higher, professional,
                and continuing education.
              </p>

              <div className="flex flex-wrap items-center gap-2 mt-6" aria-label="Academic Learning structure">
                {["Programme", "Segment", "Grade", "Subject", "Topic", "Resource"].map((step, idx, arr) => (
                  <span key={step} className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200">
                      {step}
                    </span>
                    {idx < arr.length - 1 && <ArrowRight className="w-3.5 h-3.5 text-slate-300" />}
                  </span>
                ))}
              </div>

              <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-left">
                <h3 className="text-sm font-bold text-slate-900">Academic content enrollment is not available yet</h3>
                <p className="text-xs text-slate-600 leading-relaxed mt-1.5">
                  The three programmes below describe what Academic Learning
                  covers. You can already explore Skills &amp; Interests
                  courses today.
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
                <div className="flex flex-wrap gap-2">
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
                    <span key={level} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200">
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      {level}
                    </span>
                  ))}
                </div>
                <p className="text-xs text-slate-500 leading-relaxed mt-5 pt-4 border-t border-slate-200">
                  Levels are educational stages, not age groups. Higher,
                  Professional, and Continuing Education are open to eligible
                  users regardless of age.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 5. SKILLS & INTERESTS (pillar 2 — organized by AGE-BASED stages)         */}
      {/* ========================================================================= */}
      <section id="skills" className="py-16 sm:py-20 bg-slate-50 border-y border-slate-200/80 scroll-mt-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-7">
              <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary-tint px-3 py-1 rounded-full">
                Pillar 2 · Skills &amp; Interests
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mt-3">
                Explore interests. Build real skills.
              </h2>
              <p className="text-sm sm:text-base text-slate-500 mt-4 leading-relaxed">
                A marketplace of courses created by educators and institutions —
                programming, science, creative arts, communication, and practical
                skills. Every course is organized into modules and lessons, and
                reviewed before it is published.
              </p>

              <div className="flex flex-wrap items-center gap-2 mt-6" aria-label="Skills and Interests structure">
                {["Course", "Module", "Lesson", "Materials"].map((step, idx, arr) => (
                  <span key={step} className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-700 bg-white px-3 py-1.5 rounded-full border border-slate-200">
                      {step}
                    </span>
                    {idx < arr.length - 1 && <ArrowRight className="w-3.5 h-3.5 text-slate-300" />}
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
                <h3 className="text-sm font-bold text-slate-900 mb-4">Find your stage</h3>
                <ul className="space-y-2.5">
                  {[
                    { stage: "Stage I", ages: "Ages 0–8" },
                    { stage: "Stage II", ages: "Ages 9–16" },
                    { stage: "Stage III", ages: "Ages 17–24" },
                    { stage: "Stage IV", ages: "Ages 25 and above" },
                  ].map((row) => (
                    <li key={row.stage} className="flex items-center gap-3 rounded-2xl bg-slate-50 border border-slate-100 px-4 py-3">
                      <span className="text-xs font-bold text-primary bg-primary-tint px-2.5 py-1 rounded-full shrink-0">
                        {row.stage}
                      </span>
                      <span className="text-sm font-semibold text-slate-700">{row.ages}</span>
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
      <section id="programmes" className="py-16 sm:py-20 bg-white scroll-mt-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary-tint px-3 py-1 rounded-full">
              Three Programmes
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mt-3">
              One journey, three programmes
            </h2>
            <p className="text-sm sm:text-base text-slate-500 mt-3">
              Academic coverage follows educational level; skills coverage
              follows age.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left items-stretch">
            {/* Programme 1 — Adadi Kids */}
            <article className="bg-white rounded-3xl p-7 sm:p-8 border border-slate-200/90 shadow-sm flex flex-col">
              <div className="w-12 h-12 rounded-2xl bg-primary-tint flex items-center justify-center text-primary mb-5">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">Adadi Kids</h3>
              <p className="text-sm text-slate-500 leading-relaxed mt-3 flex-1">
                Early learning and school readiness — reading, writing,
                mathematics, basic science, languages, shapes, patterns, and
                problem-solving. Children also explore drawing, music, puzzles,
                creativity, early reading, and basic digital interaction.
              </p>
              <div className="mt-6 pt-5 border-t border-slate-100 space-y-3 text-xs">
                <p>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">Academic · by level</span>
                  <span className="font-semibold text-slate-700">Early Childhood and Grades 1–4</span>
                </p>
                <p>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">Skills · by age</span>
                  <span className="font-semibold text-slate-700">Stage I, ages 0–8</span>
                </p>
              </div>
            </article>

            {/* Programme 2 — Adadi Gamme */}
            <article className="bg-white rounded-3xl p-7 sm:p-8 border border-slate-200/90 shadow-sm flex flex-col">
              <div className="w-12 h-12 rounded-2xl bg-indigo-tint flex items-center justify-center text-indigo-accent mb-5">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">Adadi Gamme</h3>
              <p className="text-sm text-slate-500 leading-relaxed mt-3 flex-1">
                Middle and secondary learning across Grades 5–8 and Grades
                9–10 — mathematics, science, languages, social studies, and
                ICT. Beyond school subjects: programming, science, astronomy,
                creative arts, communication, debate, and STEM activities.
              </p>
              <div className="mt-6 pt-5 border-t border-slate-100 space-y-3 text-xs">
                <p>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">Academic · by level</span>
                  <span className="font-semibold text-slate-700">Grades 5–8 and Grades 9–10</span>
                </p>
                <p>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">Skills · by age</span>
                  <span className="font-semibold text-slate-700">Stage II, ages 9–16</span>
                </p>
              </div>
            </article>

            {/* Programme 3 — Adadi Gamme G */}
            <article className="bg-white rounded-3xl p-7 sm:p-8 border border-slate-200/90 shadow-sm flex flex-col">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-600 mb-5">
                <GraduationCap className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">Adadi Gamme G</h3>
              <p className="text-sm text-slate-500 leading-relaxed mt-3 flex-1">
                Advanced learning, exam preparation, higher education, and
                professional development — Grades 11–12, university-level
                subjects, research, and advanced study. Career-focused skills
                too: business, technology, management, leadership, AI, data
                science, and entrepreneurship.
              </p>
              <div className="mt-6 pt-5 border-t border-slate-100 space-y-3 text-xs">
                <p>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">Academic · by level</span>
                  <span className="font-semibold text-slate-700">Grades 11–12, Higher Education, Professional Education, and Continuing Education</span>
                </p>
                <p>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">Skills · by age</span>
                  <span className="font-semibold text-slate-700">Stage III, ages 17–24, and Stage IV, ages 25 and above</span>
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 7. LEARNING JOURNEY (how it works)                                        */}
      {/* ========================================================================= */}
      <section id="how-it-works" className="py-16 sm:py-20 bg-slate-50 border-y border-slate-200/80 scroll-mt-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center">
          <div className="max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary-tint px-3 py-1 rounded-full">
              Simple To Start
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mt-3">
              Start in four steps
            </h2>
            <p className="text-sm sm:text-base text-slate-500 mt-3">
              One unified account carries you across both pillars.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-left">
            {[
              { n: "01", title: "Create your account", text: "Sign up with your email address and a password." },
              { n: "02", title: "Verify your email", text: "Confirm it with the 6-digit code sent to your inbox." },
              { n: "03", title: "Choose your profile", text: "Learner, Parent, Educator, or Institution Representative — you can add more later." },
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
      <section id="roles" className="py-16 sm:py-20 bg-white scroll-mt-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary-tint px-3 py-1 rounded-full">
              Tailored For Everyone
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mt-3">
              One account, for every role
            </h2>
            <p className="text-sm sm:text-base text-slate-500 mt-3">
              Choose yours to start — you can add more profiles later.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-left">
            <div className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-sm flex flex-col">
              <div className="w-12 h-12 rounded-2xl bg-primary-tint flex items-center justify-center text-primary mb-5">
                <GraduationCap className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Learner</h3>
              <p className="text-xs text-slate-500 leading-relaxed flex-1">
                Follow academic learning and skills courses, track progress,
                and earn certificates.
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
                Follow your child&apos;s learning activity, results, and
                achievements.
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
                Create courses for the Skills &amp; Interests marketplace and
                guide learners.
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
                Register your school or organization, invite educators, and
                review their courses.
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
      <section id="parents" className="py-16 sm:py-20 bg-slate-50 border-y border-slate-200/80 scroll-mt-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary-tint px-3 py-1 rounded-full">
              Parents &amp; Progress
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mt-3">
              Stay connected to learning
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
                Parents view the learning activity, results, and achievements
                of children linked to their account through the approved
                linking process. Child linking is not available yet — parents
                can create an account and explore the platform in the meantime.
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
                Progress you can see
              </h3>
              <p className="text-sm text-slate-500 leading-relaxed mt-3">
                Learners review their activity, results, and achievements in
                one place — and parents see the same progress for linked
                children.
              </p>
              <ul className="space-y-2.5 mt-5 text-sm text-slate-600">
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="font-semibold text-slate-800">Certificates are real today:</strong>{" "}
                    learners who complete a marketplace course receive a certificate.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="font-semibold text-slate-800">Achievements, badges, and competitions</strong>{" "}
                    recognize eligible accomplishments through approved awards.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    Content is reviewed before it is published.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 10. LANGUAGES                                                             */}
      {/* ========================================================================= */}
      <section id="languages" className="py-12 sm:py-14 bg-white scroll-mt-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight font-heading">
            Learning in the languages learners speak
          </h2>
          <p className="text-sm text-slate-500 mt-3 max-w-xl mx-auto leading-relaxed">
            AdadiNEXT is planned in five languages. Content is in English
            today, and you can already choose your preferred language in the
            app.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
            {["English", "Amharic", "Afaan Oromo", "Tigrinya", "Arabic"].map((lang) => (
              <span key={lang} className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200">
                <Globe className="w-3.5 h-3.5 text-primary" />
                {lang}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 11. FINAL CALL TO ACTION                                                  */}
      {/* ========================================================================= */}
      <section className="py-16 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-[32px] sm:rounded-[40px] p-8 sm:p-14 text-center text-white relative overflow-hidden shadow-2xl">
            <div className="absolute -top-24 -right-24 w-80 h-80 bg-primary/30 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-amber-400/20 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 max-w-2xl mx-auto space-y-5">
              <span className="text-xs font-bold uppercase tracking-wider text-primary-light bg-white/10 px-3.5 py-1.5 rounded-full backdrop-blur-sm">
                One Account · Two Pillars
              </span>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight font-heading leading-tight">
                Ready to start learning?
              </h2>
              <p className="text-xs sm:text-sm md:text-base text-slate-300 max-w-lg mx-auto">
                Explore Skills &amp; Interests courses today and follow the
                Academic Learning programmes as they open.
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
      <footer className="bg-slate-900 text-slate-400 pt-14 pb-12 border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8 pb-12 border-b border-slate-800 text-left">
            {/* Col 1: Brand */}
            <div className="col-span-2 space-y-3">
              <Logo size="md" inverted />
              <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
                Academic Learning and Skills &amp; Interests in one account.
              </p>
              <p className="text-[11px] text-slate-500 pt-2">
                &copy; {new Date().getFullYear()} AdadiNEXT. All rights reserved.
              </p>
            </div>

            {/* Col 2: Platform */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Platform</h4>
              <ul className="space-y-2 text-xs">
                <li><Link href="#areas" className="hover:text-white transition-colors">Two Pillars</Link></li>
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
