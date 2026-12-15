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
import { useTranslation, type LanguageCode } from "@/i18n/LanguageContext";
import { LANGUAGES } from "@/i18n/translate";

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
  const { language, setLanguage, t } = useTranslation();

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-primary selection:text-on-primary overflow-x-hidden">
      {/* ========================================================================= */}
      {/* 1. FLOATING ISLAND NAVBAR                                                 */}
      {/* ========================================================================= */}
      <div className="fixed top-4 inset-x-0 z-50 px-4 sm:px-6 max-w-7xl mx-auto pointer-events-none">
        <header className="pointer-events-auto bg-white/95 backdrop-blur-md rounded-full border border-slate-200/90 shadow-md shadow-slate-200/50 px-4 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-4 transition-all">
          {/* Left: Brand Logo */}
          <div className="flex-shrink-0">
            <Logo size="sm" />
          </div>

          {/* Center: Navigation Links. Full nav only from xl up: six links
              plus logo and actions cannot fit one line below ~1280px, so
              narrower widths use the menu button instead of wrapping. */}
          <nav className="hidden xl:flex items-center gap-5 2xl:gap-7 text-[13px] 2xl:text-sm font-semibold text-slate-600">
            <Link href="#areas" className="whitespace-nowrap hover:text-primary transition-colors">{t("landing.nav.platform")}</Link>
            <Link href="#academic" className="whitespace-nowrap hover:text-primary transition-colors">{t("nav.academicLearning")}</Link>
            <Link href="#skills" className="whitespace-nowrap hover:text-primary transition-colors">{t("nav.skillsInterests")}</Link>
            <Link href="#programmes" className="whitespace-nowrap hover:text-primary transition-colors">{t("landing.nav.programmes")}</Link>
            <Link href="#how-it-works" className="whitespace-nowrap hover:text-primary transition-colors">{t("landing.nav.howItWorks")}</Link>
            <Link href="#parents" className="whitespace-nowrap hover:text-primary transition-colors">{t("landing.nav.forParents")}</Link>
          </nav>

          {/* Right: Action Buttons */}
          <div className="hidden xl:flex items-center gap-2 flex-shrink-0">
            <label htmlFor="landing-language" className="sr-only">
              {t("common.selectLanguage")}
            </label>
            <select
              id="landing-language"
              value={language}
              onChange={(event) =>
                setLanguage(event.target.value as LanguageCode)
              }
              className="cursor-pointer whitespace-nowrap rounded-full border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 focus:border-primary focus:outline-none"
            >
              {LANGUAGES.map((option) => (
                <option key={option.code} value={option.code}>
                  {option.label}
                </option>
              ))}
            </select>
            <Link
              href="/login?tab=signin"
              className="whitespace-nowrap text-[13px] 2xl:text-sm font-bold text-slate-600 hover:text-slate-900 px-3 py-2 rounded-full hover:bg-slate-100 transition-colors"
            >{t("common.signIn")}</Link>
            <Link
              href="/login?tab=signup"
              className="whitespace-nowrap px-4 2xl:px-5 py-2.5 rounded-lg bg-primary hover:bg-primary-hover hover:text-on-primary-hover text-on-primary text-[13px] 2xl:text-sm font-bold shadow-md shadow-primary/25 transition-all active:scale-[0.98]"
            >{t("common.getStarted")}</Link>
          </div>

          {/* Menu Button (below xl, where the full nav cannot fit) */}
          <div className="xl:hidden flex items-center gap-2 flex-shrink-0">
            <Link
              href="/login?tab=signup"
              className="whitespace-nowrap px-3.5 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-bold"
            >{t("common.getStarted")}</Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-1.5 text-slate-600 hover:text-slate-900 rounded-lg"
              aria-label={t("landing.nav.toggleMenu")}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </header>

        {/* Mobile Dropdown */}
        {mobileMenuOpen && (
          <div className="xl:hidden mt-2 pointer-events-auto bg-white rounded-3xl border border-slate-200/90 shadow-xl p-5 space-y-3">
            <nav className="flex flex-col space-y-2.5 text-sm font-semibold text-slate-700">
              <Link href="#areas" onClick={() => setMobileMenuOpen(false)} className="py-1 hover:text-primary">{t("landing.nav.platform")}</Link>
              <Link href="#academic" onClick={() => setMobileMenuOpen(false)} className="py-1 hover:text-primary">{t("nav.academicLearning")}</Link>
              <Link href="#skills" onClick={() => setMobileMenuOpen(false)} className="py-1 hover:text-primary">{t("nav.skillsInterests")}</Link>
              <Link href="#programmes" onClick={() => setMobileMenuOpen(false)} className="py-1 hover:text-primary">{t("landing.nav.programmes")}</Link>
              <Link href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="py-1 hover:text-primary">{t("landing.nav.howItWorks")}</Link>
              <Link href="#parents" onClick={() => setMobileMenuOpen(false)} className="py-1 hover:text-primary">{t("landing.nav.forParents")}</Link>
              <Link href="/courses" onClick={() => setMobileMenuOpen(false)} className="py-1 hover:text-primary">{t("common.browseCourses")}</Link>
            </nav>
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              <label htmlFor="landing-language-mobile" className="sr-only">
                {t("common.selectLanguage")}
              </label>
              <select
                id="landing-language-mobile"
                value={language}
                onChange={(event) =>
                  setLanguage(event.target.value as LanguageCode)
                }
                className="w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 focus:border-primary focus:outline-none"
              >
                {LANGUAGES.map((option) => (
                  <option key={option.code} value={option.code}>
                    {option.label}
                  </option>
                ))}
              </select>
              <Link
                href="/login?tab=signin"
                className="w-full text-center py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700"
              >{t("common.signIn")}</Link>
              <Link
                href="/login?tab=signup"
                className="w-full text-center py-2.5 rounded-lg bg-primary text-on-primary text-xs font-bold shadow-md shadow-primary/20"
              >{t("common.getStarted")}</Link>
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
            <span className="text-slate-600">{t("landing.hero.badge")}</span>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold text-slate-900 tracking-tight font-heading max-w-3xl leading-[1.1] sm:leading-[1.08]">{t("landing.hero.title")}</h1>

          <p className="text-sm sm:text-base md:text-lg text-slate-500 max-w-2xl mx-auto mt-4 sm:mt-5 font-normal leading-relaxed">{t("landing.hero.subtitle")}</p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 mt-7 sm:mt-8 w-full max-w-lg">
            <Link
              href="/courses"
              className="w-full sm:w-auto px-8 py-3.5 sm:py-4 rounded-lg bg-primary hover:bg-primary-hover hover:text-on-primary-hover text-on-primary font-bold text-sm sm:text-base shadow-lg shadow-primary/25 transition-all flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              <span>{t("landing.hero.exploreLearning")}</span>
            </Link>
            <Link
              href="/login?tab=signup"
              className="w-full sm:w-auto px-6 py-3.5 sm:py-4 rounded-full bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm sm:text-base border border-slate-200 shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{t("common.getStarted")}</span>
              <ArrowRight className="w-4 h-4 text-slate-500" />
            </Link>
          </div>
          <p className="text-xs text-slate-400 mt-4">
            {t("landing.hero.haveAccount")}{" "}
            <Link href="/login?tab=signin" className="font-semibold text-primary-hover hover:underline">{t("landing.hero.signIn")}</Link>
          </p>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3. TWO PILLARS, ONE ACCOUNT                                               */}
      {/* ========================================================================= */}
      <section id="areas" className="py-16 sm:py-20 bg-slate-50 border-y border-slate-200/80 scroll-mt-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary-tint px-3 py-1 rounded-full">{t("landing.pillars.eyebrow")}</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mt-3">{t("landing.pillars.title")}</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
            {/* Academic Learning — level-based identity */}
            <div className="bg-white rounded-3xl p-7 sm:p-8 border border-slate-200/90 shadow-sm border-t-4 border-t-primary">
              <div className="w-12 h-12 rounded-2xl bg-primary-tint flex items-center justify-center text-primary mb-5">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">{t("nav.academicLearning")}</h3>
              <p className="text-sm text-slate-500 leading-relaxed mt-2">{t("landing.pillars.academicDesc")}</p>
              <p className="mt-4">
                <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">{t("landing.pillars.academicChip")}</span>
              </p>
              <Link href="#academic" className="inline-flex items-center gap-1.5 text-sm font-bold text-primary-hover hover:underline mt-5">{t("landing.pillars.seeHowItWorks")}<ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Skills & Interests — age-stage identity */}
            <div className="bg-white rounded-3xl p-7 sm:p-8 border border-slate-200/90 shadow-sm border-t-4 border-t-indigo-accent">
              <div className="w-12 h-12 rounded-2xl bg-indigo-tint flex items-center justify-center text-indigo-accent mb-5">
                <Compass className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">{t("nav.skillsInterests")}</h3>
              <p className="text-sm text-slate-500 leading-relaxed mt-2">{t("landing.pillars.skillsDesc")}</p>
              <p className="mt-4">
                <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">{t("landing.pillars.skillsChip")}</span>
              </p>
              <Link href="/courses" className="inline-flex items-center gap-1.5 text-sm font-bold text-primary-hover hover:underline mt-5">{t("landing.pillars.browseCourses")}<ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <p className="text-center text-sm text-slate-500 mt-8">{t("landing.pillars.footer")}</p>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 4. ACADEMIC LEARNING (pillar 1 — organized by EDUCATIONAL LEVEL)         */}
      {/* ========================================================================= */}
      <section id="academic" className="py-16 sm:py-20 bg-white scroll-mt-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-7">
              <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary-tint px-3 py-1 rounded-full">{t("landing.academic.eyebrow")}</span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mt-3">{t("landing.academic.title")}</h2>
              <p className="text-sm sm:text-base text-slate-500 mt-4 leading-relaxed">{t("landing.academic.body")}</p>

              <div className="flex flex-wrap items-center gap-2 mt-6" aria-label={t("landing.academic.structureLabel")}>
                {([
                    "landing.academic.step.programme",
                    "landing.academic.step.segment",
                    "landing.academic.step.grade",
                    "landing.academic.step.subject",
                    "landing.academic.step.topic",
                    "landing.academic.step.resource",
                  ] as const).map((step, idx, arr) => (
                  <span key={step} className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200">
                      {t(step)}
                    </span>
                    {idx < arr.length - 1 && <ArrowRight className="w-3.5 h-3.5 text-slate-300" />}
                  </span>
                ))}
              </div>

              <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-left">
                <h3 className="text-sm font-bold text-slate-900">{t("landing.academic.noticeTitle")}</h3>
                <p className="text-xs text-slate-600 leading-relaxed mt-1.5">{t("landing.academic.noticeBody")}</p>
                <Link
                  href="/courses"
                  className="inline-flex items-center gap-2 px-5 py-2.5 mt-4 rounded-lg bg-primary hover:bg-primary-hover hover:text-on-primary-hover text-on-primary font-bold text-xs shadow-md shadow-primary/20"
                >
                  <span>{t("landing.academic.noticeCta")}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="bg-slate-50 rounded-3xl p-6 sm:p-8 border border-slate-200/90">
                <h3 className="text-sm font-bold text-slate-900 mb-4">{t("landing.academic.levelsTitle")}</h3>
                <div className="flex flex-wrap gap-2">
                  {([
                    "landing.level.earlyChildhood",
                    "landing.level.grades1to4",
                    "landing.level.grades5to8",
                    "landing.level.grades9to10",
                    "landing.level.grades11to12",
                    "landing.level.higher",
                    "landing.level.professional",
                    "landing.level.continuing",
                  ] as const).map((level) => (
                    <span key={level} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200">
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      {t(level)}
                    </span>
                  ))}
                </div>
                <p className="text-xs text-slate-500 leading-relaxed mt-5 pt-4 border-t border-slate-200">{t("landing.academic.levelsNote")}</p>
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
              <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary-tint px-3 py-1 rounded-full">{t("landing.skills.eyebrow")}</span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mt-3">{t("landing.skills.title")}</h2>
              <p className="text-sm sm:text-base text-slate-500 mt-4 leading-relaxed">{t("landing.skills.body")}</p>

              <div className="flex flex-wrap items-center gap-2 mt-6" aria-label={t("landing.skills.structureLabel")}>
                {([
                    "landing.skills.step.course",
                    "landing.skills.step.module",
                    "landing.skills.step.lesson",
                    "landing.skills.step.materials",
                  ] as const).map((step, idx, arr) => (
                  <span key={step} className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-700 bg-white px-3 py-1.5 rounded-full border border-slate-200">
                      {t(step)}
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
                  <span>{t("landing.skills.cta")}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-sm">
                <h3 className="text-sm font-bold text-slate-900 mb-4">{t("landing.skills.findStage")}</h3>
                <ul className="space-y-2.5">
                  {([
                    { stage: "landing.stage.1", ages: "landing.stage.ages1" },
                    { stage: "landing.stage.2", ages: "landing.stage.ages2" },
                    { stage: "landing.stage.3", ages: "landing.stage.ages3" },
                    { stage: "landing.stage.4", ages: "landing.stage.ages4" },
                  ] as const).map((row) => (
                    <li key={t(row.stage)} className="flex items-center gap-3 rounded-2xl bg-slate-50 border border-slate-100 px-4 py-3">
                      <span className="text-xs font-bold text-primary bg-primary-tint px-2.5 py-1 rounded-full shrink-0">
                        {row.stage}
                      </span>
                      <span className="text-sm font-semibold text-slate-700">{t(row.ages)}</span>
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
            <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary-tint px-3 py-1 rounded-full">{t("landing.programmes.eyebrow")}</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mt-3">{t("landing.programmes.title")}</h2>
            <p className="text-sm sm:text-base text-slate-500 mt-3">{t("landing.programmes.subtitle")}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left items-stretch">
            {/* Programme 1 — Adadi Kids */}
            <article className="bg-white rounded-3xl p-7 sm:p-8 border border-slate-200/90 shadow-sm flex flex-col">
              <div className="w-12 h-12 rounded-2xl bg-primary-tint flex items-center justify-center text-primary mb-5">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">Adadi Kids</h3>
              <p className="text-sm text-slate-500 leading-relaxed mt-3 flex-1">{t("landing.programmes.kidsDesc")}</p>
              <div className="mt-6 pt-5 border-t border-slate-100 space-y-3 text-xs">
                <p>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">{t("landing.programmes.academicByLevel")}</span>
                  <span className="font-semibold text-slate-700">{t("landing.programmes.kidsAcademic")}</span>
                </p>
                <p>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">{t("landing.programmes.skillsByAge")}</span>
                  <span className="font-semibold text-slate-700">{t("landing.programmes.kidsSkills")}</span>
                </p>
              </div>
            </article>

            {/* Programme 2 — Adadi Gamme */}
            <article className="bg-white rounded-3xl p-7 sm:p-8 border border-slate-200/90 shadow-sm flex flex-col">
              <div className="w-12 h-12 rounded-2xl bg-indigo-tint flex items-center justify-center text-indigo-accent mb-5">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">Adadi Gamme</h3>
              <p className="text-sm text-slate-500 leading-relaxed mt-3 flex-1">{t("landing.programmes.gammeDesc")}</p>
              <div className="mt-6 pt-5 border-t border-slate-100 space-y-3 text-xs">
                <p>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">{t("landing.programmes.academicByLevel")}</span>
                  <span className="font-semibold text-slate-700">{t("landing.programmes.gammeAcademic")}</span>
                </p>
                <p>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">{t("landing.programmes.skillsByAge")}</span>
                  <span className="font-semibold text-slate-700">{t("landing.programmes.gammeSkills")}</span>
                </p>
              </div>
            </article>

            {/* Programme 3 — Adadi Gamme G */}
            <article className="bg-white rounded-3xl p-7 sm:p-8 border border-slate-200/90 shadow-sm flex flex-col">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-600 mb-5">
                <GraduationCap className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">Adadi Gamme G</h3>
              <p className="text-sm text-slate-500 leading-relaxed mt-3 flex-1">{t("landing.programmes.gammeGDesc")}</p>
              <div className="mt-6 pt-5 border-t border-slate-100 space-y-3 text-xs">
                <p>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">{t("landing.programmes.academicByLevel")}</span>
                  <span className="font-semibold text-slate-700">{t("landing.programmes.gammeGAcademic")}</span>
                </p>
                <p>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">{t("landing.programmes.skillsByAge")}</span>
                  <span className="font-semibold text-slate-700">{t("landing.programmes.gammeGSkills")}</span>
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
            <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary-tint px-3 py-1 rounded-full">{t("landing.how.eyebrow")}</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mt-3">{t("landing.how.title")}</h2>
            <p className="text-sm sm:text-base text-slate-500 mt-3">{t("landing.how.subtitle")}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-left">
            {([
              { n: "01", title: "landing.how.step1Title", text: "landing.how.step1Text" },
              { n: "02", title: "landing.how.step2Title", text: "landing.how.step2Text" },
              { n: "03", title: "landing.how.step3Title", text: "landing.how.step3Text" },
              { n: "04", title: "landing.how.step4Title", text: "landing.how.step4Text" },
            ] as const).map((step) => (
              <div key={step.n} className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-sm">
                <span className="text-4xl font-black text-primary-light block mb-4">{step.n}</span>
                <h3 className="text-base font-bold text-slate-900 mb-2">{t(step.title)}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{t(step.text)}</p>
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
            <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary-tint px-3 py-1 rounded-full">{t("landing.roles.eyebrow")}</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mt-3">{t("landing.roles.title")}</h2>
            <p className="text-sm sm:text-base text-slate-500 mt-3">{t("landing.roles.subtitle")}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-left">
            <div className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-sm flex flex-col">
              <div className="w-12 h-12 rounded-2xl bg-primary-tint flex items-center justify-center text-primary mb-5">
                <GraduationCap className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">{t("role.learner")}</h3>
              <p className="text-xs text-slate-500 leading-relaxed flex-1">{t("landing.roles.learnerDesc")}</p>
              <Link
                href="/login?tab=signup&role=student"
                className="inline-flex items-center gap-2 px-5 py-2.5 mt-5 rounded-lg bg-primary hover:bg-primary-hover hover:text-on-primary-hover text-on-primary font-bold text-xs shadow-md shadow-primary/20 w-fit"
              >
                <span>{t("landing.roles.learnerCta")}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-sm flex flex-col">
              <div className="w-12 h-12 rounded-2xl bg-indigo-tint flex items-center justify-center text-indigo-accent mb-5">
                <Heart className="w-6 h-6 fill-indigo-accent" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">{t("role.parent")}</h3>
              <p className="text-xs text-slate-500 leading-relaxed flex-1">{t("landing.roles.parentDesc")}</p>
              <Link
                href="/login?tab=signup&role=parent"
                className="inline-flex items-center gap-2 px-5 py-2.5 mt-5 rounded-lg border border-slate-300 bg-white text-slate-800 font-bold text-xs hover:bg-slate-50 w-fit"
              >
                <span>{t("landing.roles.parentCta")}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-sm flex flex-col">
              <div className="w-12 h-12 rounded-2xl bg-indigo-tint flex items-center justify-center text-indigo-accent mb-5">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">{t("role.educator")}</h3>
              <p className="text-xs text-slate-500 leading-relaxed flex-1">{t("landing.roles.educatorDesc")}</p>
              <Link
                href="/login?tab=signup&role=educator"
                className="inline-flex items-center gap-2 px-5 py-2.5 mt-5 rounded-lg border border-slate-300 bg-white text-slate-800 font-bold text-xs hover:bg-slate-50 w-fit"
              >
                <span>{t("landing.roles.educatorCta")}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-sm flex flex-col">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-600 mb-5">
                <Building2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">{t("landing.roles.institutionTitle")}</h3>
              <p className="text-xs text-slate-500 leading-relaxed flex-1">{t("landing.roles.institutionDesc")}</p>
              <Link
                href="/login?tab=signup&role=institution_representative"
                className="inline-flex items-center gap-2 px-5 py-2.5 mt-5 rounded-lg border border-slate-300 bg-white text-slate-800 font-bold text-xs hover:bg-slate-50 w-fit"
              >
                <span>{t("landing.roles.institutionCta")}</span>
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
            <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary-tint px-3 py-1 rounded-full">{t("landing.parents.eyebrow")}</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading mt-3">{t("landing.parents.title")}</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-left">
            {/* Parent experience */}
            <div className="bg-white rounded-3xl p-7 sm:p-10 border border-slate-200/90 shadow-sm">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-tint text-indigo-accent text-xs font-bold border border-indigo-tint">
                <Heart className="w-3.5 h-3.5 fill-indigo-accent text-indigo-accent" />
                <span>{t("landing.parents.badge")}</span>
              </div>
              <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-4">{t("landing.parents.heading")}</h3>
              <p className="text-sm text-slate-500 leading-relaxed mt-3">{t("landing.parents.body")}</p>
              <div className="pt-4">
                <Link
                  href="/login?tab=signup&role=parent"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-slate-300 bg-white text-slate-800 font-bold text-xs hover:bg-slate-50"
                >
                  <span>{t("landing.roles.parentCta")}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Learner progress + achievements */}
            <div id="progress" className="bg-white rounded-3xl p-7 sm:p-10 border border-slate-200/90 shadow-sm scroll-mt-32">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-tint text-primary text-xs font-bold border border-primary-tint">
                <BarChart3 className="w-3.5 h-3.5" />
                <span>{t("landing.progress.badge")}</span>
              </div>
              <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-4">{t("landing.progress.heading")}</h3>
              <p className="text-sm text-slate-500 leading-relaxed mt-3">{t("landing.progress.body")}</p>
              <ul className="space-y-2.5 mt-5 text-sm text-slate-600">
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="font-semibold text-slate-800">{t("landing.progress.certificatesLead")}</strong>{" "}
                    {t("landing.progress.certificatesText")}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="font-semibold text-slate-800">{t("landing.progress.awardsLead")}</strong>{" "}
                    {t("landing.progress.awardsText")}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{t("landing.progress.reviewed")}</span>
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
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight font-heading">{t("landing.languages.title")}</h2>
          <p className="text-sm text-slate-500 mt-3 max-w-xl mx-auto leading-relaxed">{t("landing.languages.body")}</p>
          <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
            {([
              "landing.languages.english",
              "landing.languages.amharic",
              "landing.languages.oromo",
              "landing.languages.tigrinya",
              "landing.languages.arabic",
            ] as const).map((lang) => (
              <span key={lang} className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200">
                <Globe className="w-3.5 h-3.5 text-primary" />
                {t(lang)}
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
              <span className="text-xs font-bold uppercase tracking-wider text-primary-light bg-white/10 px-3.5 py-1.5 rounded-full backdrop-blur-sm">{t("landing.cta.eyebrow")}</span>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight font-heading leading-tight">{t("landing.cta.title")}</h2>
              <p className="text-xs sm:text-sm md:text-base text-slate-300 max-w-lg mx-auto">{t("landing.cta.body")}</p>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link
                  href="/login?tab=signup"
                  className="w-full sm:w-auto px-8 py-3.5 sm:py-4 rounded-lg bg-primary hover:bg-primary-hover hover:text-on-primary-hover text-on-primary font-bold text-sm sm:text-base shadow-lg shadow-primary/30 transition-all cursor-pointer"
                >{t("landing.cta.createAccount")}</Link>
                <Link
                  href="/courses"
                  className="w-full sm:w-auto px-7 py-3.5 sm:py-4 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold text-sm sm:text-base border border-white/20 transition-all cursor-pointer backdrop-blur-sm"
                >{t("common.browseCourses")}</Link>
                <Link
                  href="/login?tab=signin"
                  className="w-full sm:w-auto px-7 py-3.5 sm:py-4 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold text-sm sm:text-base border border-white/20 transition-all cursor-pointer backdrop-blur-sm"
                >{t("common.signIn")}</Link>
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
              <p className="text-xs text-slate-400 max-w-xs leading-relaxed">{t("landing.footer.blurb")}</p>
              <p className="text-[11px] text-slate-500 pt-2">
                {t("landing.footer.copyright", { year: new Date().getFullYear() })}
              </p>
            </div>

            {/* Col 2: Platform */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">{t("landing.nav.platform")}</h4>
              <ul className="space-y-2 text-xs">
                <li><Link href="#areas" className="hover:text-white transition-colors">{t("landing.footer.twoPillars")}</Link></li>
                <li><Link href="#academic" className="hover:text-white transition-colors">{t("nav.academicLearning")}</Link></li>
                <li><Link href="#skills" className="hover:text-white transition-colors">{t("nav.skillsInterests")}</Link></li>
                <li><Link href="#programmes" className="hover:text-white transition-colors">{t("landing.nav.programmes")}</Link></li>
              </ul>
            </div>

            {/* Col 3: Explore */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">{t("landing.footer.explore")}</h4>
              <ul className="space-y-2 text-xs">
                <li><Link href="/courses" className="hover:text-white transition-colors">{t("common.browseCourses")}</Link></li>
                <li><Link href="#how-it-works" className="hover:text-white transition-colors">{t("landing.nav.howItWorks")}</Link></li>
                <li><Link href="#parents" className="hover:text-white transition-colors">{t("landing.nav.forParents")}</Link></li>
                <li><Link href="#languages" className="hover:text-white transition-colors">{t("landing.footer.languages")}</Link></li>
              </ul>
            </div>

            {/* Col 4: Account */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">{t("landing.footer.account")}</h4>
              <ul className="space-y-2 text-xs">
                <li><Link href="/login?tab=signin" className="hover:text-white transition-colors">{t("common.signIn")}</Link></li>
                <li><Link href="/login?tab=signup" className="hover:text-white transition-colors">{t("common.signUp")}</Link></li>
                <li><Link href="/admin/login" className="hover:text-purple-300 text-purple-400 font-semibold transition-colors">{t("landing.footer.adminConsole")}</Link></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
            <p>{t("landing.footer.tagline")}</p>
            {/* Privacy / Terms / Contact are plain text, not links: no such
                pages exist yet, and they must not look clickable. */}
            <div className="flex gap-6">
              <span>{t("landing.footer.privacy")}</span>
              <span>{t("landing.footer.terms")}</span>
              <span>{t("landing.footer.contact")}</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
