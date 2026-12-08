"use client";

import React, { useState, useEffect } from "react";
import {
  GraduationCap,
  Heart,
  BookOpen,
  ArrowRight,
  Plus,
  LogOut,
  Sparkles,
  ShieldCheck,
  Layers,
  Building2,
} from "lucide-react";
import { authService, User } from "@/features/auth/services/authService";
import { institutionService } from "@/features/institution/services/institutionService";
import { InstitutionOnboardingModal } from "@/features/institution/components/InstitutionOnboardingModal";
import { Logo } from "@/components/shared/Logo";

interface SelectProfileAuthScreenProps {
  onSelectRole?: (role: "student" | "parent" | "educator") => void;
  onClose?: () => void;
}

interface UserProfileData {
  student?: { name: string; grade: string };
  parent?: { name: string; relation?: string };
  educator?: { name: string; specialty?: string };
  institution_representative?: { name?: string; title?: string };
}

export const SelectProfileAuthScreen: React.FC<SelectProfileAuthScreenProps> = ({
  onSelectRole,
}) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userScopedProfiles, setUserScopedProfiles] = useState<UserProfileData>({});
  const [studentName, setStudentName] = useState("Learner");
  const [studentGrade, setStudentGrade] = useState("Grade 6");
  const [parentName, setParentName] = useState("Parent / Guardian");
  const [educatorName, setEducatorName] = useState("Instructor / Teacher");
  const [hasInstitutionProfile, setHasInstitutionProfile] = useState(false);
  const [institutionName, setInstitutionName] = useState("Institution");
  const [showInstModal, setShowInstModal] = useState(false);
  const [modalInitialStep, setModalInitialStep] = useState<1 | 2>(1);
  const [modalInstId, setModalInstId] = useState<string>("");
  const [activeRole, setActiveRole] = useState<string>("student");
  const [selectingRole, setSelectingRole] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      institutionService
        .getMyInstitution()
        .then((inst) => {
          if (inst) {
            setHasInstitutionProfile(true);
            if (inst.name) setInstitutionName(inst.name);
          }
        })
        .catch(() => {
          if (localStorage.getItem("adadinext_has_institution_profile") === "true") {
            setHasInstitutionProfile(true);
          }
        });

      // 1. Purge legacy unscoped keys that previously bled across accounts
      localStorage.removeItem("adadinext_has_student_profile");
      localStorage.removeItem("adadinext_has_parent_profile");
      localStorage.removeItem("adadinext_has_educator_profile");
      localStorage.removeItem("adadinext_educator_name");
      localStorage.removeItem("adadinext_parent_name");
      localStorage.removeItem("adadinext_student_name");
      localStorage.removeItem("adadinext_student_grade");
      localStorage.removeItem("adadinext_created_profiles");

      const session = authService.getStoredSession();
      const user = session.user;
      if (user) {
        setCurrentUser(user);

        // Fetch fresh profile state from backend if user has an ID
        if (user.id) {
          authService.getUser(user.id).then((freshUser) => {
            if (freshUser) {
              setCurrentUser(freshUser);
            }
          }).catch(() => {
            // silent fallback
          });
        }
      }

      // 2. Load profiles scoped strictly to this user's identity
      const userKey = user?.id || user?.email || "guest";
      const profilesStr = localStorage.getItem(`adadinext_profiles_${userKey}`);
      let scoped: UserProfileData = {};
      if (profilesStr) {
        try {
          scoped = JSON.parse(profilesStr);
        } catch {
          scoped = {};
        }
      }
      setUserScopedProfiles(scoped);

      const savedRole = localStorage.getItem("adadinext_active_role") || "student";
      setActiveRole(savedRole);

      // Student name & grade for this user
      if (user?.learner_profile) {
        setStudentName(`${user.learner_profile.first_name} ${user.learner_profile.last_name}`);
        setStudentGrade(user.learner_profile.grade_level || "Grade 6");
      } else if (scoped.student?.name) {
        setStudentName(scoped.student.name);
        setStudentGrade(scoped.student.grade || "Grade 6");
      } else if (user?.email) {
        const localPart = user.email.split("@")[0];
        setStudentName(localPart.charAt(0).toUpperCase() + localPart.slice(1));
      }

      // Parent name for this user
      if (scoped.parent?.name) {
        setParentName(scoped.parent.name);
      } else if (user?.email) {
        const localPart = user.email.split("@")[0];
        setParentName(`${localPart.charAt(0).toUpperCase() + localPart.slice(1)} (Parent)`);
      }

      // Educator name for this user
      if (user?.educator_profile?.display_name) {
        setEducatorName(user.educator_profile.display_name);
      } else if (scoped.educator?.name) {
        setEducatorName(scoped.educator.name);
      } else if (user?.email) {
        const localPart = user.email.split("@")[0];
        setEducatorName(`${localPart.charAt(0).toUpperCase() + localPart.slice(1)} (Educator)`);
      }
    }
  }, []);

  // Strict ownership check: Only show profile if THIS user has created it
  const hasStudentProfile = Boolean(
    currentUser?.learner_profile || userScopedProfiles.student
  );
  const hasParentProfile = Boolean(
    currentUser?.parent_profile || userScopedProfiles.parent
  );
  const hasEducatorProfile = Boolean(
    currentUser?.educator_profile || userScopedProfiles.educator
  );

  const handleChooseProfile = (
    role: "student" | "parent" | "educator",
    dashboardUrl: string
  ) => {
    setSelectingRole(role);
    if (typeof window !== "undefined") {
      localStorage.setItem("adadinext_active_role", role);
    }

    setTimeout(() => {
      if (onSelectRole) {
        onSelectRole(role);
      } else {
        window.location.href = dashboardUrl;
      }
    }, 350);
  };

  const handleCreateProfile = (role: "student" | "parent" | "educator") => {
    window.location.href = `/account-setup?role=${role}`;
  };

  const handleSetUpInstitution = async () => {
    // Check if personal profile is complete
    const userKey = currentUser?.id || currentUser?.email || "user";
    let scoped: UserProfileData = {};
    if (typeof window !== "undefined") {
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
      currentUser?.learner_profile ||
      currentUser?.educator_profile ||
      currentUser?.parent_profile ||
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
      // Ignored if already exists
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
  };

  const handleSignOut = () => {
    authService.logout();
    window.location.href = "/login";
  };

  const studentInitials = studentName
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "SP";

  return (
    <div className="min-h-screen w-full bg-white flex flex-col justify-between font-sans selection:bg-primary selection:text-on-primary relative overflow-x-hidden">
      {/* Decorative Canvas Background Shapes */}
      <div className="absolute top-1/4 -left-40 w-96 h-96 bg-orange-100/40 rounded-full blur-3xl pointer-events-none -z-0" />
      <div className="absolute bottom-12 -right-32 w-96 h-96 bg-blue-100/30 rounded-full blur-3xl pointer-events-none -z-0" />

      {/* Top Header Bar */}
      <header className="w-full max-w-6xl mx-auto px-6 py-6 flex items-center justify-between z-10">
        <Logo size="md" />

        <div className="flex items-center gap-3">
          {currentUser?.email && (
            <span className="hidden sm:inline-block text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200/80">
              {currentUser.email}
            </span>
          )}

          <button
            type="button"
            onClick={handleSignOut}
            className="text-xs font-semibold text-slate-500 hover:text-red-600 flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-red-50 border border-slate-200/70 transition-all cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Selection Area */}
      <main className="w-full max-w-5xl mx-auto px-4 py-6 sm:py-10 z-10 flex-1 flex flex-col justify-center">
        {/* Headline & Subtitle */}
        <div className="text-center mb-8 sm:mb-12">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-primary-hover bg-orange-50 px-3 py-1 rounded-full mb-3 border border-orange-200/60">
            <Sparkles className="w-3 h-3" />
            <span>Profile Selection</span>
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading">
            Which Expreience would you like today?
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-2 max-w-md mx-auto">
            Select an active profile to enter your personalized dashboard, or set up an additional profile.
          </p>
        </div>

        {/* 4 Profile Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 max-w-6xl mx-auto w-full">
          {/* ============================================================== */}
          {/* 1. STUDENT PROFILE CARD                                       */}
          {/* ============================================================== */}
          {hasStudentProfile ? (
            /* CONFIGURED STUDENT CARD */
            <div
              onClick={() => handleChooseProfile("student", "/dashboard/student")}
              className={`group bg-white rounded-3xl p-6 border-2 transition-all duration-200 flex flex-col justify-between cursor-pointer relative shadow-lg ${
                activeRole === "student"
                  ? "border-[#FF6000] ring-4 ring-[#FF6000]/10 shadow-orange-500/10"
                  : "border-slate-200/90 hover:border-orange-300 hover:shadow-xl hover:-translate-y-0.5"
              }`}
            >
              {activeRole === "student" && (
                <span className="absolute -top-3 right-6 bg-primary text-on-primary text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-sm">
                  Last Active
                </span>
              )}

              <div>
                {/* Header Row */}
                <div className="flex items-center justify-between mb-4">
                  <div className="w-14 h-14 rounded-2xl bg-orange-100 flex items-center justify-center text-primary-hover font-black text-lg group-hover:scale-105 transition-transform shadow-sm">
                    {studentInitials}
                  </div>
                  <div className="w-8 h-8 rounded-full bg-orange-50 flex items-center justify-center text-primary-hover">
                    <GraduationCap className="w-4 h-4" />
                  </div>
                </div>

                {/* Title & Info */}
                <h2 className="text-lg font-bold text-slate-900 group-hover:text-primary-hover transition-colors">
                  {studentName}
                </h2>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-primary-hover bg-orange-50 px-2 py-0.5 rounded-full">
                    Student
                  </span>
                  <span className="text-xs text-slate-500 font-medium">{studentGrade}</span>
                </div>

                <p className="text-xs text-slate-500 mt-3 leading-relaxed">
                  Personalized lessons, practice exercises, quizzes, and earned achievement badges.
                </p>
              </div>

              {/* Action Button */}
              <div className="mt-6 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  disabled={selectingRole !== null}
                  className="w-full py-2.5 px-4 rounded-xl bg-primary group-hover:bg-primary-hover text-on-primary font-semibold text-xs shadow-md shadow-orange-500/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>
                    {selectingRole === "student" ? "Entering..." : "Student Dashboard"}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>
            </div>
          ) : (
            /* UNCONFIGURED STUDENT CARD */
            <div className="group bg-slate-50/70 rounded-3xl p-6 border-2 border-dashed border-orange-200/90 transition-all duration-200 flex flex-col justify-between hover:bg-white hover:border-orange-300 hover:shadow-lg">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-14 h-14 rounded-2xl bg-orange-100/50 flex items-center justify-center text-orange-400 group-hover:scale-105 transition-transform">
                    <GraduationCap className="w-7 h-7" />
                  </div>
                  <span className="text-[10px] font-semibold text-slate-400 bg-slate-200/60 px-2 py-0.5 rounded-full">
                    Not Set Up
                  </span>
                </div>

                <h2 className="text-lg font-bold text-slate-800">Student Profile</h2>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                  Join as a student to explore lessons, complete quizzes, and level up your skills.
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-200/60">
                <button
                  type="button"
                  onClick={() => handleCreateProfile("student")}
                  className="w-full py-2.5 px-4 rounded-xl border-2 border-[#FF6000] hover:bg-primary-hover text-primary-hover hover:text-on-primary-hover font-semibold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Student Profile</span>
                </button>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 2. PARENT PROFILE CARD                                        */}
          {/* ============================================================== */}
          {hasParentProfile ? (
            /* CONFIGURED PARENT CARD */
            <div
              onClick={() => handleChooseProfile("parent", "/dashboard/parent")}
              className={`group bg-white rounded-3xl p-6 border-2 transition-all duration-200 flex flex-col justify-between cursor-pointer relative shadow-lg ${
                activeRole === "parent"
                  ? "border-rose-400 ring-4 ring-rose-500/10 shadow-rose-500/10"
                  : "border-slate-200/90 hover:border-rose-300 hover:shadow-xl hover:-translate-y-0.5"
              }`}
            >
              {activeRole === "parent" && (
                <span className="absolute -top-3 right-6 bg-rose-500 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-sm">
                  Last Active
                </span>
              )}

              <div>
                {/* Header Row */}
                <div className="flex items-center justify-between mb-4">
                  <div className="w-14 h-14 rounded-2xl bg-rose-100 flex items-center justify-center text-rose-600 group-hover:scale-105 transition-transform shadow-sm">
                    <Heart className="w-7 h-7 fill-rose-500" />
                  </div>
                  <div className="w-8 h-8 rounded-full bg-rose-50 flex items-center justify-center text-rose-500">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                </div>

                {/* Title & Info */}
                <h2 className="text-lg font-bold text-slate-900 group-hover:text-rose-600 transition-colors">
                  {parentName}
                </h2>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full">
                    Guardian
                  </span>
                  <span className="text-xs text-slate-500 font-medium">1 Learner</span>
                </div>

                <p className="text-xs text-slate-500 mt-3 leading-relaxed">
                  Monitor {studentName}&apos;s progress, manage screen time limits, and communicate with teachers.
                </p>
              </div>

              {/* Action Button */}
              <div className="mt-6 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  disabled={selectingRole !== null}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-900 group-hover:bg-slate-800 text-white font-semibold text-xs shadow-md shadow-slate-900/10 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>
                    {selectingRole === "parent" ? "Entering..." : "Parent Dashboard"}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>
            </div>
          ) : (
            /* UNCONFIGURED PARENT CARD */
            <div className="group bg-slate-50/70 rounded-3xl p-6 border-2 border-dashed border-rose-200/90 transition-all duration-200 flex flex-col justify-between hover:bg-white hover:border-rose-300 hover:shadow-lg">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-14 h-14 rounded-2xl bg-rose-100/50 flex items-center justify-center text-rose-400 group-hover:scale-105 transition-transform">
                    <Heart className="w-7 h-7" />
                  </div>
                  <span className="text-[10px] font-semibold text-slate-400 bg-slate-200/60 px-2 py-0.5 rounded-full">
                    Not Set Up
                  </span>
                </div>

                <h2 className="text-lg font-bold text-slate-800">Parent Profile</h2>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                  Connect with your child&apos;s learning journey, set daily limits, and celebrate achievements.
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-200/60">
                <button
                  type="button"
                  onClick={() => handleCreateProfile("parent")}
                  className="w-full py-2.5 px-4 rounded-xl border-2 border-rose-400 hover:bg-rose-500 text-rose-600 hover:text-white font-semibold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Parent Profile</span>
                </button>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 3. EDUCATOR PROFILE CARD                                      */}
          {/* ============================================================== */}
          {hasEducatorProfile ? (
            /* CONFIGURED EDUCATOR CARD */
            <div
              onClick={() => handleChooseProfile("educator", "/dashboard/educator")}
              className={`group bg-white rounded-3xl p-6 border-2 transition-all duration-200 flex flex-col justify-between cursor-pointer relative shadow-lg ${
                activeRole === "educator"
                  ? "border-blue-400 ring-4 ring-blue-500/10 shadow-blue-500/10"
                  : "border-slate-200/90 hover:border-blue-300 hover:shadow-xl hover:-translate-y-0.5"
              }`}
            >
              {activeRole === "educator" && (
                <span className="absolute -top-3 right-6 bg-blue-600 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-sm">
                  Last Active
                </span>
              )}

              <div>
                {/* Header Row */}
                <div className="flex items-center justify-between mb-4">
                  <div className="w-14 h-14 rounded-2xl bg-blue-100 flex items-center justify-center text-blue-600 group-hover:scale-105 transition-transform shadow-sm">
                    <BookOpen className="w-7 h-7" />
                  </div>
                  <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
                    <Sparkles className="w-4 h-4" />
                  </div>
                </div>

                {/* Title & Info */}
                <h2 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                  {educatorName}
                </h2>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">
                    Instructor
                  </span>
                  <span className="text-xs text-slate-500 font-medium">STEM Classes</span>
                </div>

                <p className="text-xs text-slate-500 mt-3 leading-relaxed">
                  Manage your classrooms, publish curriculum lessons, and review student quiz submissions.
                </p>
              </div>

              {/* Action Button */}
              <div className="mt-6 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  disabled={selectingRole !== null}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-900 group-hover:bg-slate-800 text-white font-semibold text-xs shadow-md shadow-slate-900/10 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>
                    {selectingRole === "educator" ? "Entering..." : "Educator Dashboard"}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>
            </div>
          ) : (
            /* UNCONFIGURED EDUCATOR CARD */
            <div className="group bg-slate-50/70 rounded-3xl p-6 border-2 border-dashed border-blue-200/90 transition-all duration-200 flex flex-col justify-between hover:bg-white hover:border-blue-300 hover:shadow-lg">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-14 h-14 rounded-2xl bg-blue-100/50 flex items-center justify-center text-blue-400 group-hover:scale-105 transition-transform">
                    <BookOpen className="w-7 h-7" />
                  </div>
                  <span className="text-[10px] font-semibold text-slate-400 bg-slate-200/60 px-2 py-0.5 rounded-full">
                    Not Set Up
                  </span>
                </div>

                <h2 className="text-lg font-bold text-slate-800">Educator Profile</h2>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                  Create curricula, publish interactive modules, and mentor student classrooms.
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-200/60">
                <button
                  type="button"
                  onClick={() => handleCreateProfile("educator")}
                  className="w-full py-2.5 px-4 rounded-xl border-2 border-blue-400 hover:bg-blue-600 text-blue-600 hover:text-white font-semibold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Educator Profile</span>
                </button>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 4. INSTITUTION REPRESENTATIVE PROFILE CARD                    */}
          {/* ============================================================== */}
          {hasInstitutionProfile ? (
            /* CONFIGURED INSTITUTION CARD */
            <div
              onClick={() => {
                if (typeof window !== "undefined") {
                  localStorage.setItem("adadinext_active_role", "institution");
                }
                window.location.href = "/dashboard/institution";
              }}
              className={`group bg-white rounded-3xl p-6 border-2 transition-all duration-200 flex flex-col justify-between cursor-pointer relative shadow-lg ${
                activeRole === "institution"
                  ? "border-purple-400 ring-4 ring-purple-500/10 shadow-purple-500/10"
                  : "border-slate-200/90 hover:border-purple-300 hover:shadow-xl hover:-translate-y-0.5"
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-14 h-14 rounded-2xl bg-purple-100 flex items-center justify-center text-purple-600 group-hover:scale-105 transition-transform shadow-sm">
                    <Building2 className="w-7 h-7" />
                  </div>
                  <div className="w-8 h-8 rounded-full bg-purple-50 flex items-center justify-center text-purple-600">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                </div>

                <h2 className="text-lg font-bold text-slate-900 group-hover:text-purple-600 transition-colors">
                  {institutionName}
                </h2>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full">
                    Institution
                  </span>
                  <span className="text-xs text-slate-500 font-medium">Representative</span>
                </div>

                <p className="text-xs text-slate-500 mt-3 leading-relaxed">
                  Manage your institution profile, oversee curriculum, learners, and educators.
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  className="w-full py-2.5 px-4 rounded-xl bg-purple-600 group-hover:bg-purple-700 text-white font-semibold text-xs shadow-md shadow-purple-600/10 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Institution Dashboard</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>
            </div>
          ) : (
            /* UNCONFIGURED INSTITUTION CARD */
            <div className="group bg-slate-50/70 rounded-3xl p-6 border-2 border-dashed border-purple-200/90 transition-all duration-200 flex flex-col justify-between hover:bg-white hover:border-purple-300 hover:shadow-lg">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-14 h-14 rounded-2xl bg-purple-100/50 flex items-center justify-center text-purple-400 group-hover:scale-105 transition-transform">
                    <Building2 className="w-7 h-7" />
                  </div>
                  <span className="text-[10px] font-semibold text-slate-400 bg-slate-200/60 px-2 py-0.5 rounded-full">
                    Not Set Up
                  </span>
                </div>

                <h2 className="text-lg font-bold text-slate-800">Institution Representative</h2>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                  Register your school or academy, submit legal credentials, and oversee organization operations.
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-200/60">
                <button
                  type="button"
                  onClick={handleSetUpInstitution}
                  className="w-full py-2.5 px-4 rounded-xl border-2 border-purple-400 hover:bg-purple-600 text-purple-600 hover:text-white font-semibold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Set Up Institution</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Help Tip */}
        <div className="mt-10 text-center">
          <p className="text-xs text-slate-400 inline-flex items-center gap-1.5 bg-slate-50 px-4 py-2 rounded-full border border-slate-200/60">
            <Layers className="w-3.5 h-3.5 text-slate-400" />
            <span>You can hold any combination of student, parent, educator, and institution profiles on a single account.</span>
          </p>
        </div>
      </main>

      {/* Institution Onboarding Wizard Modal */}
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

      {/* Bottom Footer */}
      <footer className="w-full max-w-md mx-auto px-6 py-6 text-center text-[11px] text-slate-400 leading-relaxed z-10">
        AdadiNEXT Learning Platform &bull; Empowering every learner to imagine, build, and become.
      </footer>
    </div>
  );
};
