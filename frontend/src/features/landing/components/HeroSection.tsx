"use client";

import React from "react";
import Image from "next/image";
import { ArrowRight, GraduationCap, ShieldCheck, Users } from "lucide-react";

interface HeroSectionProps {
  onGetStartedClick?: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onGetStartedClick }) => {
  return (
    <section id="home" className="relative overflow-hidden pt-8 pb-16 md:py-20 lg:py-24 bg-gradient-to-b from-white via-orange-50/20 to-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Column: Headline, Copy & CTAs */}
          <div className="lg:col-span-6 space-y-8 text-center lg:text-left">
            <div className="space-y-4">
              <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-black tracking-tight text-slate-900 leading-[1.12]">
                Personalized Learning.{" "}
                <span className="text-primary block mt-1">Brighter Futures.</span>
              </h1>
              <p className="text-base sm:text-lg text-slate-600 max-w-xl mx-auto lg:mx-0 leading-relaxed font-normal">
                <strong className="font-semibold text-slate-800">AdadiNEXT</strong> is a next-generation learning platform that connects learners, parents, educators, and institutions with high-quality educational content, tools, and resources.
              </p>
            </div>

            {/* Primary Action Button */}
            <div>
              <button
                type="button"
                onClick={onGetStartedClick}
                className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-lg bg-primary text-on-primary text-base font-semibold hover:bg-primary-hover hover:text-on-primary-hover shadow-button hover:shadow-orange-300/40 transition-all active:scale-[0.98] cursor-pointer"
              >
                <span>Get Started for Free</span>
                <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
              </button>
            </div>

            {/* Trust Badges */}
            <div className="pt-4 grid grid-cols-3 gap-4 border-t border-slate-100 max-w-lg mx-auto lg:mx-0">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-700 shadow-sm flex-shrink-0">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div className="text-left text-xs font-semibold text-slate-800 leading-tight">
                  Quality<br />Content
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-700 shadow-sm flex-shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="text-left text-xs font-semibold text-slate-800 leading-tight">
                  Safe & Secure<br />Learning
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-700 shadow-sm flex-shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div className="text-left text-xs font-semibold text-slate-800 leading-tight">
                  Flexible<br />Access
                </div>
              </div>
            </div>

          </div>

          {/* Right Column: Visual Composition with Doodles */}
          <div className="lg:col-span-6 relative flex justify-center lg:justify-end">
            <div className="relative w-full max-w-[550px] aspect-[550/350]">
              <Image
                src="/images/hero-student.png"
                alt="AdadiNEXT Learner"
                fill
                priority
                className="object-contain"
                sizes="(max-width: 768px) 100vw, 550px"
              />
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};
