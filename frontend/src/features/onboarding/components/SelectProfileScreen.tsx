"use client";

import React, { useState } from "react";
import { FlowStepper } from "@/components/ui/FlowStepper";
import { GraduationCap, Heart, UserCheck, ChevronRight } from "lucide-react";
import { FlowModalWrapper } from "@/components/ui/FlowModalWrapper";
import { Logo } from "@/components/shared/Logo";

export type ProfileRole = "student" | "parent" | "educator";

interface SelectProfileScreenProps {
  onSelectRole?: (role: ProfileRole) => void;
  onSkip?: () => void;
  onClose?: () => void;
}

export const SelectProfileScreen: React.FC<SelectProfileScreenProps> = ({
  onSelectRole,
  onSkip,
  onClose,
}) => {
  const [selectedRole, setSelectedRole] = useState<ProfileRole | null>("student");

  // Step progression guard: ensure account was created and email verified
  React.useEffect(() => {
    if (typeof window !== "undefined") {
      const email = localStorage.getItem("adadinext_pending_email");
      if (!email) {
        window.location.href = "/register";
      }
    }
  }, []);

  const handleRoleClick = (role: ProfileRole) => {
    setSelectedRole(role);
    if (typeof window !== "undefined") {
      localStorage.setItem("adadinext_selected_role", role);
      localStorage.setItem("adadinext_step_3_completed", "true");
    }
    if (onSelectRole) {
      onSelectRole(role);
    } else {
      window.location.href = `/onboarding/profile-details?role=${role}`;
    }
  };

  const handleSkipClick = () => {
    if (onSkip) {
      onSkip();
    } else {
      window.location.href = "/onboarding/profile-details?role=student";
    }
  };

  return (
    <FlowModalWrapper onClose={onClose} closeHref="/">
      <div className="relative w-full max-w-[420px] bg-white rounded-[32px] shadow-2xl overflow-hidden border border-slate-200/80 flex flex-col min-h-[720px] p-6 sm:p-8">
        {/* Top-left dark corner decorative accent (matching image) */}
        <div className="absolute top-0 left-0 w-24 h-24 bg-gradient-to-br from-slate-950 via-slate-900 to-transparent rounded-br-[60px] pointer-events-none -z-0 opacity-90" />

        {/* Top Header Logo */}
        <div className="text-center pt-2 relative z-10">
          <Logo size="md" className="mx-auto" />
        </div>

        {/* Stepper */}
        <FlowStepper
          currentStep="profile"
          completedSteps={["account", "verify"]}
          className="relative z-10"
        />

        {/* Headline */}
        <div className="mt-2 mb-6 relative z-10">
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Choose Your Profile
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Select the role that best describes you. You can add more profiles later.
          </p>
        </div>

        {/* 3 Profile Role Cards */}
        <div className="space-y-3.5 flex-1 relative z-10">
          {/* 1. As a Student */}
          <button
            type="button"
            onClick={() => handleRoleClick("student")}
            className={`w-full text-left p-4 rounded-2xl border transition-all duration-200 flex items-center justify-between gap-3 group cursor-pointer ${
              selectedRole === "student"
                ? "border-orange-300 bg-orange-50/40 shadow-sm ring-1 ring-[#FF6000]/20"
                : "border-slate-200/90 bg-white hover:border-orange-200 hover:bg-slate-50/60"
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-orange-100 flex items-center justify-center text-[#FF6000] flex-shrink-0 group-hover:scale-105 transition-transform">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div className="space-y-0.5">
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#FF6000] transition-colors">
                  As a Student
                </h3>
                <p className="text-[11px] text-slate-500 leading-snug">
                  Access learning materials, practice problems and track your progress.
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-[#FF6000] flex-shrink-0 group-hover:translate-x-1 transition-transform" />
          </button>

          {/* 2. As a Parent */}
          <button
            type="button"
            onClick={() => handleRoleClick("parent")}
            className={`w-full text-left p-4 rounded-2xl border transition-all duration-200 flex items-center justify-between gap-3 group cursor-pointer ${
              selectedRole === "parent"
                ? "border-blue-300 bg-blue-50/40 shadow-sm ring-1 ring-blue-500/20"
                : "border-slate-200/90 bg-white hover:border-blue-200 hover:bg-slate-50/60"
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-blue-100 flex items-center justify-center text-blue-600 flex-shrink-0 group-hover:scale-105 transition-transform">
                <Heart className="w-6 h-6" />
              </div>
              <div className="space-y-0.5">
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                  As a Parent
                </h3>
                <p className="text-[11px] text-slate-500 leading-snug">
                  Monitor your child&apos;s progress, set goals and stay informed.
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-[#FF6000] flex-shrink-0 group-hover:translate-x-1 transition-transform" />
          </button>

          {/* 3. As an Educator */}
          <button
            type="button"
            onClick={() => handleRoleClick("educator")}
            className={`w-full text-left p-4 rounded-2xl border transition-all duration-200 flex items-center justify-between gap-3 group cursor-pointer ${
              selectedRole === "educator"
                ? "border-emerald-300 bg-emerald-50/40 shadow-sm ring-1 ring-emerald-500/20"
                : "border-slate-200/90 bg-white hover:border-emerald-200 hover:bg-slate-50/60"
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-600 flex-shrink-0 group-hover:scale-105 transition-transform">
                <UserCheck className="w-6 h-6" />
              </div>
              <div className="space-y-0.5">
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
                  As an Educator
                </h3>
                <p className="text-[11px] text-slate-500 leading-snug">
                  Create and manage your content, teach and inspire learners.
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-[#FF6000] flex-shrink-0 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        {/* Skip For Now */}
        <div className="pt-6 pb-2 text-center relative z-10">
          <button
            type="button"
            onClick={handleSkipClick}
            className="text-xs text-slate-400 hover:text-slate-600 font-medium transition-colors"
          >
            Skip for now
          </button>
        </div>
      </div>
    </FlowModalWrapper>
  );
};
