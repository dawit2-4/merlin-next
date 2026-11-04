"use client";

import React from "react";
import Image from "next/image";
import { ArrowRight, Users, Building2, Check, UserCheck, HeartHandshake, GraduationCap } from "lucide-react";

interface ChoosePathSectionProps {
  onCreateAccountClick?: () => void;
}

export const ChoosePathSection: React.FC<ChoosePathSectionProps> = ({ onCreateAccountClick }) => {
  return (
    <section id="choose-path" className="py-16 md:py-24 bg-white border-t border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Heading */}
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Choose Your Path
          </h2>
          <p className="text-base sm:text-lg text-slate-600 font-normal">
            Whether you&apos;re an individual or an organization, AdadiNEXT has something for you.
          </p>
        </div>

        {/* 2 Split Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* CARD 1: For Individuals */}
          <div className="rounded-3xl border border-orange-100/80 bg-gradient-to-br from-[#FFFDF9] via-[#FFF9F2] to-[#FFF3E6]/40 p-8 sm:p-10 flex flex-col justify-between shadow-soft hover:shadow-card transition-all">
            <div>
              {/* Header with Icon */}
              <div className="flex items-center gap-3.5 mb-5">
                <div className="w-12 h-12 rounded-2xl bg-orange-100/70 text-brand-orange flex items-center justify-center flex-shrink-0">
                  <Users className="w-6 h-6 stroke-[2.2]" />
                </div>
                <div>
                  <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                    For Individuals
                  </h3>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    Students, Parents &amp; Educators
                  </p>
                </div>
              </div>

              {/* Description & Image Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center mb-8">
                <div className="sm:col-span-7 space-y-6">
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-normal">
                    Access personalized learning experiences, track progress, and achieve your goals — all in one place.
                  </p>

                  <button
                    type="button"
                    onClick={onCreateAccountClick}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-brand-orange text-white text-sm font-semibold hover:bg-brand-orange-hover shadow-button hover:shadow-orange-200 transition-all active:scale-[0.98] cursor-pointer"
                  >
                    <span>Create Your Account</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="sm:col-span-5 flex justify-center">
                  <div className="relative w-full max-w-[240px] aspect-[255/205] rounded-2xl overflow-hidden shadow-sm">
                    <Image
                      src="/images/individuals-group.png"
                      alt="Students, Parents and Educators"
                      fill
                      className="object-contain"
                      sizes="(max-width: 640px) 100vw, 240px"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Sub-Roles Bottom Badges */}
            <div className="pt-6 border-t border-orange-100/70 grid grid-cols-3 gap-2 sm:gap-4">
              <div className="flex items-center gap-2 p-2 rounded-xl bg-white/80 border border-orange-50/50">
                <div className="w-7 h-7 rounded-lg bg-orange-50 text-brand-orange flex items-center justify-center flex-shrink-0">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800 leading-tight">Students</div>
                  <div className="text-[10px] text-slate-500 hidden sm:block">Learn and grow</div>
                </div>
              </div>

              <div className="flex items-center gap-2 p-2 rounded-xl bg-white/80 border border-orange-50/50">
                <div className="w-7 h-7 rounded-lg bg-orange-50 text-brand-orange flex items-center justify-center flex-shrink-0">
                  <HeartHandshake className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800 leading-tight">Parents</div>
                  <div className="text-[10px] text-slate-500 hidden sm:block">Track and support</div>
                </div>
              </div>

              <div className="flex items-center gap-2 p-2 rounded-xl bg-white/80 border border-orange-50/50">
                <div className="w-7 h-7 rounded-lg bg-orange-50 text-brand-orange flex items-center justify-center flex-shrink-0">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800 leading-tight">Educators</div>
                  <div className="text-[10px] text-slate-500 hidden sm:block">Teach and inspire</div>
                </div>
              </div>
            </div>
          </div>

          {/* CARD 2: For Institutions */}
          <div className="rounded-3xl border border-blue-100/80 bg-gradient-to-br from-[#F8FAFF] via-[#F1F6FF] to-[#E9F1FF]/50 p-8 sm:p-10 flex flex-col justify-between shadow-soft hover:shadow-card transition-all">
            <div>
              {/* Header with Icon */}
              <div className="flex items-center gap-3.5 mb-5">
                <div className="w-12 h-12 rounded-2xl bg-blue-100/70 text-blue-600 flex items-center justify-center flex-shrink-0">
                  <Building2 className="w-6 h-6 stroke-[2.2]" />
                </div>
                <div>
                  <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                    For Institutions
                  </h3>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    Schools, Colleges &amp; Learning Centers
                  </p>
                </div>
              </div>

              {/* Description & Image Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center mb-8">
                <div className="sm:col-span-7 space-y-6">
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-normal">
                    Manage your learning programs, create custom content, and provide a structured learning environment for your community.
                  </p>

                  <button
                    type="button"
                    onClick={onCreateAccountClick}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-brand-orange text-white text-sm font-semibold hover:bg-brand-orange-hover shadow-button hover:shadow-orange-200 transition-all active:scale-[0.98] cursor-pointer"
                  >
                    <span>Create Your Institution</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="sm:col-span-5 flex justify-center">
                  <div className="relative w-full max-w-[215px] aspect-[215/160] rounded-2xl overflow-hidden shadow-sm">
                    <Image
                      src="/images/institution-building.png"
                      alt="Educational Institution Campus"
                      fill
                      className="object-contain"
                      sizes="(max-width: 640px) 100vw, 215px"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Checklist Bottom Items */}
            <div className="pt-6 border-t border-blue-100/70 flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-slate-700">
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center">
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                </div>
                <span>Manage Members</span>
              </div>

              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center">
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                </div>
                <span>Create &amp; Publish Content</span>
              </div>

              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center">
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                </div>
                <span>Track Performance</span>
              </div>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
