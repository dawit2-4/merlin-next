"use client";

import React, { useState } from "react";
import { FlowStepper } from "@/components/ui/FlowStepper";
import { GraduationCap, Heart, UserCheck, ChevronRight, Building2 } from "lucide-react";
import { FlowModalWrapper } from "@/components/ui/FlowModalWrapper";
import { Logo } from "@/components/shared/Logo";
import { User } from "@/features/auth/services/authService";
import { institutionService } from "@/features/institution/services/institutionService";
import { InstitutionOnboardingModal } from "@/features/institution/components/InstitutionOnboardingModal";

export type ProfileRole = "student" | "parent" | "educator" | "institution_representative";

interface ScopedProfiles {
  student?: { name?: string; grade?: string };
  parent?: { name?: string; relation?: string };
  educator?: { name?: string; specialty?: string };
  institution_representative?: { name?: string; title?: string };
}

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
  const [showInstModal, setShowInstModal] = useState(false);
  const [modalInitialStep, setModalInitialStep] = useState<1 | 2>(1);
  const [modalInstId, setModalInstId] = useState<string>("");

  // Step progression guard: ensure account was created and email verified
  React.useEffect(() => {
    if (typeof window !== "undefined") {
      const email = localStorage.getItem("adadinext_pending_email");
      if (!email) {
        window.location.href = "/register";
      }
    }
  }, []);

  const handleRoleClick = async (role: ProfileRole) => {
    setSelectedRole(role);
    if (typeof window !== "undefined") {
      localStorage.setItem("adadinext_selected_role", role);
      localStorage.setItem("adadinext_step_3_completed", "true");
    }

    if (role === "institution_representative") {
      // Check personal profile completion
      let u: User | null = null;
      let scoped: ScopedProfiles = {};
      if (typeof window !== "undefined") {
        const userStr = localStorage.getItem("adadinext_user");
        if (userStr) {
          try {
            u = JSON.parse(userStr);
          } catch {
            u = null;
          }
        }
        const userKey = u?.id || u?.email || "user";
        const profilesStr = localStorage.getItem(`adadinext_profiles_${userKey}`);
        if (profilesStr) {
          try {
            scoped = JSON.parse(profilesStr);
          } catch {
            scoped = {};
          }
        }
      }

      const hasPersonalProfile = Boolean(
        (typeof window !== "undefined" && localStorage.getItem("adadinext_profile_completed") === "true") ||
        u?.learner_profile ||
        u?.educator_profile ||
        u?.parent_profile ||
        scoped.institution_representative?.name ||
        (scoped.student?.name && scoped.student.name !== "Learner") ||
        scoped.educator?.name ||
        scoped.parent?.name
      );

      if (!hasPersonalProfile) {
        window.location.href = "/account-setup?role=institution_representative";
        return;
      }

      // Personal profile is complete! Ensure representative profile exists on backend
      try {
        await institutionService.createRepresentativeProfile();
      } catch {
        // Ignored if exists
      }

      // Check institution status for returning user
      try {
        const inst = await institutionService.getMyInstitution();
        if (inst?.id) {
          const verRequests = inst.verification_requests || [];
          const status = inst.profile?.verification_status;
          if (verRequests.length > 0 || (status && status !== "unverified")) {
            window.location.href = "/dashboard/institution";
            return;
          }
          setModalInstId(inst.id);
          setModalInitialStep(2);
          setShowInstModal(true);
          return;
        }
      } catch {
        // not registered yet
      }

      setModalInstId("");
      setModalInitialStep(1);
      setShowInstModal(true);
      return;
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
              <div className="w-12 h-12 rounded-2xl bg-orange-100 flex items-center justify-center text-primary-hover flex-shrink-0 group-hover:scale-105 transition-transform">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div className="space-y-0.5">
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-primary-hover transition-colors">
                  As a Student
                </h3>
                <p className="text-[11px] text-slate-500 leading-snug">
                  Access learning materials, practice problems and track your progress.
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-primary-hover flex-shrink-0 group-hover:translate-x-1 transition-transform" />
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
            <ChevronRight className="w-5 h-5 text-primary-hover flex-shrink-0 group-hover:translate-x-1 transition-transform" />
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
            <ChevronRight className="w-5 h-5 text-primary-hover flex-shrink-0 group-hover:translate-x-1 transition-transform" />
          </button>

          {/* 4. As an Institution Representative */}
          <button
            type="button"
            onClick={() => handleRoleClick("institution_representative")}
            className={`w-full text-left p-4 rounded-2xl border transition-all duration-200 flex items-center justify-between gap-3 group cursor-pointer ${
              selectedRole === "institution_representative"
                ? "border-purple-300 bg-purple-50/40 shadow-sm ring-1 ring-purple-500/20"
                : "border-slate-200/90 bg-white hover:border-purple-200 hover:bg-slate-50/60"
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-purple-100 flex items-center justify-center text-purple-600 flex-shrink-0 group-hover:scale-105 transition-transform">
                <Building2 className="w-6 h-6" />
              </div>
              <div className="space-y-0.5">
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-purple-600 transition-colors">
                  Institution Representative
                </h3>
                <p className="text-[11px] text-slate-500 leading-snug">
                  Register and verify your institution, manage staff and learners.
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-primary-hover flex-shrink-0 group-hover:translate-x-1 transition-transform" />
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

      {showInstModal && (
        <InstitutionOnboardingModal
          initialStep={modalInitialStep}
          institutionId={modalInstId}
          onClose={() => setShowInstModal(false)}
          onSuccess={() => {
            setShowInstModal(false);
            window.location.href = "/dashboard/institution";
          }}
        />
      )}
    </FlowModalWrapper>
  );
};
