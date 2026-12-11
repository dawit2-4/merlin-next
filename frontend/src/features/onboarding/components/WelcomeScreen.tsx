"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, GraduationCap, Compass, Sun, Sparkles } from "lucide-react";
import { Logo } from "@/components/shared/Logo";

interface WelcomeScreenProps {
  onGetStarted?: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onGetStarted }) => {
  const [activeSlide, setActiveSlide] = useState(0);

  const slides = [
    {
      title: "Build a brighter future through personalized learning.",
      description:
        "Join AdadiNEXT and get access to quality learning resources, practice, and progress tracking.",
    },
    {
      title: "Interactive practice tailored to your grade.",
      description:
        "Master key concepts with quizzes, video lessons, and step-by-step problem explanations.",
    },
    {
      title: "Empowering students, parents, and educators.",
      description:
        "Stay informed with real-time analytics, progress monitoring, and customized learning paths.",
    },
    {
      title: "Safe, verified, and always accessible.",
      description:
        "One secure account gives you a complete world of personalized educational resources.",
    },
  ];

  const handleStart = () => {
    if (onGetStarted) {
      onGetStarted();
    } else {
      window.location.href = "/register";
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#111625] flex flex-col justify-between overflow-x-hidden selection:bg-primary selection:text-on-primary">
      {/* Upper Hero Section (Full width, dark navy background matching design) */}
      <section className="relative flex-1 w-full flex flex-col justify-between pt-6 sm:pt-10 px-6 sm:px-12 lg:px-20 overflow-hidden">
        {/* Ambient Orange & Golden Radial Lighting */}
        <div className="absolute -top-20 -right-20 w-80 sm:w-96 h-80 sm:h-96 bg-[#FF6000]/25 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/3 left-1/4 w-72 h-72 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-10 right-10 sm:right-32 w-80 h-80 bg-[#FF6000]/20 rounded-full blur-2xl pointer-events-none" />

        {/* Decorative Golden Stars & Doodles */}
        <Sparkles className="absolute top-8 right-12 sm:right-32 w-6 h-6 text-amber-300 opacity-90 animate-pulse" />
        <span className="absolute top-28 right-8 sm:right-64 text-amber-200 text-xl font-bold">✦</span>
        <span className="absolute bottom-16 left-10 sm:left-24 text-orange-400 text-base">✦</span>

        {/* Top Navbar / Brand Identity */}
        <header className="relative z-10 w-full max-w-7xl mx-auto flex items-center justify-between">
          <Logo inverted size="lg" />

          <Link
            href="/login"
            className="text-xs sm:text-sm font-semibold text-slate-300 hover:text-white px-4 py-2 rounded-full border border-slate-700/80 hover:border-slate-500 transition-all"
          >
            Sign in
          </Link>
        </header>

        {/* Hero Content Grid */}
        <div className="relative z-10 w-full max-w-7xl mx-auto py-8 sm:py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center flex-1">
          {/* Left Column: Headline & 3 Features */}
          <div className="lg:col-span-7 space-y-6 sm:space-y-8 text-left">
            <div>
              <p className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-primary-hover mb-2">
                All-In-One Education Ecosystem
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight">
                One Login.<br />
                <span className="text-primary-hover">A World of Learning.</span>
              </h1>
            </div>

            {/* Feature Bullets (matching Screen 1) */}
            <div className="space-y-3.5 sm:space-y-4 max-w-md">
              <div className="flex items-center gap-3.5 group">
                <div className="w-8 h-8 rounded-full border border-amber-400/60 bg-amber-500/10 flex items-center justify-center text-amber-400 flex-shrink-0 group-hover:scale-110 transition-transform">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <span className="text-sm sm:text-base font-semibold text-slate-200">
                  Academic Excellence
                </span>
              </div>

              <div className="flex items-center gap-3.5 group">
                <div className="w-8 h-8 rounded-full border border-amber-400/60 bg-amber-500/10 flex items-center justify-center text-amber-400 flex-shrink-0 group-hover:scale-110 transition-transform">
                  <Compass className="w-4 h-4" />
                </div>
                <span className="text-sm sm:text-base font-semibold text-slate-200">
                  Skills &amp; Interests
                </span>
              </div>

              <div className="flex items-center gap-3.5 group">
                <div className="w-8 h-8 rounded-full border border-amber-400/60 bg-amber-500/10 flex items-center justify-center text-amber-400 flex-shrink-0 group-hover:scale-110 transition-transform">
                  <Sun className="w-4 h-4" />
                </div>
                <span className="text-sm sm:text-base font-semibold text-slate-200">
                  For Every Stage of Life
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Hero Student Cutout Graphic */}
          <div className="lg:col-span-5 relative flex justify-center lg:justify-end">
            <div className="relative w-[280px] sm:w-[340px] lg:w-[420px] aspect-[4/4.2] pointer-events-none">
              {/* Backing Warm Glow Swoosh Ring */}
              <div className="absolute inset-0 bg-gradient-to-tr from-[#FF6000]/30 to-amber-400/20 rounded-full blur-2xl transform scale-90" />
              <Image
                src="/images/hero-student.png"
                alt="AdadiNEXT Student"
                fill
                priority
                className="object-contain object-bottom drop-shadow-[0_20px_40px_rgba(0,0,0,0.6)]"
                sizes="(max-width: 768px) 300px, 420px"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Sheet Card (Full width, white rounded-t-[40px] sheet matching Screen 1) */}
      <section className="relative z-20 w-full bg-white rounded-t-[36px] sm:rounded-t-[48px] shadow-[0_-15px_40px_rgba(0,0,0,0.25)] border-t border-slate-100 px-6 sm:px-12 py-8 sm:py-10">
        <div className="w-full max-w-3xl mx-auto flex flex-col items-center text-center space-y-6">
          {/* Headline & Subtitle */}
          <div className="space-y-3">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight leading-snug">
              {slides[activeSlide].title}
            </h2>
            <p className="text-xs sm:text-sm lg:text-base text-slate-500 max-w-xl mx-auto leading-relaxed">
              {slides[activeSlide].description}
            </p>
          </div>

          {/* 4-Dot Carousel Indicators */}
          <div className="flex items-center justify-center gap-2.5 py-1">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setActiveSlide(i)}
                className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                  activeSlide === i
                    ? "w-8 bg-[#FF6000]"
                    : "w-2.5 bg-slate-200 hover:bg-slate-300"
                }`}
                aria-label={`Slide ${i + 1}`}
              />
            ))}
          </div>

          {/* Primary CTA Button: Get Started -> */}
          <div className="w-full max-w-md pt-2 space-y-3">
            <button
              type="button"
              onClick={handleStart}
              className="w-full py-4 px-8 rounded-2xl bg-primary hover:bg-primary-hover text-on-primary font-bold text-base sm:text-lg shadow-button hover:shadow-orange-400/50 transition-all flex items-center justify-center gap-3 active:scale-[0.99] cursor-pointer"
            >
              <span>Get Started</span>
              <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
            </button>

            <p className="text-xs text-slate-500">
              Already have an account?{" "}
              <Link href="/login" className="text-primary-hover font-semibold hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
