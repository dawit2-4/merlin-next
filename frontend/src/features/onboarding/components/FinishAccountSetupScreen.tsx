"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  User,
  SlidersHorizontal,
  GraduationCap,
  Heart,
  BookOpen,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  Upload,
  X,
  Building2,
} from "lucide-react";
import { Logo } from "@/components/shared/Logo";
import { authService, CreateLearnerProfilePayload } from "@/features/auth/services/authService";
import { institutionService } from "@/features/institution/services/institutionService";
import { getRequiredCertificate } from "@/utils/verification";
import { isValidDateOfBirth } from "@/utils/dateOfBirth";
import { InstitutionOnboardingModal } from "@/features/institution/components/InstitutionOnboardingModal";
import { useTranslation } from "@/i18n/LanguageContext";
import type { TranslationKey } from "@/i18n/en";

export type ProfileRole = "student" | "parent" | "educator" | "institution_representative";

interface FinishAccountSetupScreenProps {
  initialRole?: ProfileRole;
  onSuccess?: () => void;
  onClose?: () => void;
}

const GRADE_LEVELS = [
  "Grade 1",
  "Grade 2",
  "Grade 3",
  "Grade 4",
  "Grade 5",
  "Grade 6",
  "Grade 7",
  "Grade 8",
  "Grade 9",
  "Grade 10",
  "Grade 11",
  "Grade 12",
];

const STUDENT_INTERESTS = [
  "Mathematics",
  "Science",
  "Technology",
  "Reading",
  "Arts",
  "Sports",
  "History",
  "Coding",
];

const PARENT_RELATIONS = [
  "Mother",
  "Father",
  "Guardian",
  "Elder Sibling / Mentor",
];

const EDUCATOR_SUBJECTS = [
  "Mathematics",
  "Natural Science",
  "English & Literature",
  "Computer Science & ICT",
  "Social Studies",
  "Art & Design",
];

const REPRESENTATIVE_TITLES = [
  "Principal / Head of Institution",
  "School Director / President",
  "Academic Dean / Administrator",
  "Registrar / Official Representative",
  "Executive Board Member",
  "Managing Director / Officer",
];

const INTEREST_LABEL_KEYS: Record<string, TranslationKey> = {
  Mathematics: "setup.interest.mathematics",
  Science: "setup.interest.science",
  Technology: "setup.interest.technology",
  Reading: "setup.interest.reading",
  Arts: "setup.interest.arts",
  Sports: "setup.interest.sports",
  History: "setup.interest.history",
  Coding: "setup.interest.coding",
};

const RELATION_LABEL_KEYS: Record<string, TranslationKey> = {
  Mother: "setup.relation.mother",
  Father: "setup.relation.father",
  Guardian: "setup.relation.guardian",
  "Elder Sibling / Mentor": "setup.relation.elderSibling",
};

const SUBJECT_LABEL_KEYS: Record<string, TranslationKey> = {
  Mathematics: "setup.subject.mathematics",
  "Natural Science": "setup.subject.naturalScience",
  "English & Literature": "setup.subject.englishLiterature",
  "Computer Science & ICT": "setup.subject.computerScience",
  "Social Studies": "setup.subject.socialStudies",
  "Art & Design": "setup.subject.artDesign",
};

const TITLE_LABEL_KEYS: Record<string, TranslationKey> = {
  "Principal / Head of Institution": "setup.title.principal",
  "School Director / President": "setup.title.director",
  "Academic Dean / Administrator": "setup.title.dean",
  "Registrar / Official Representative": "setup.title.registrar",
  "Executive Board Member": "setup.title.board",
  "Managing Director / Officer": "setup.title.managingDirector",
};

export const FinishAccountSetupScreen: React.FC<FinishAccountSetupScreenProps> = ({
  initialRole = "student",
  onSuccess,
  onClose,
}) => {
  const { t } = useTranslation();
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedRole, setSelectedRole] = useState<ProfileRole>(initialRole);
  const [showInstModal, setShowInstModal] = useState(false);
  const [modalInitialStep, setModalInitialStep] = useState<1 | 2>(1);
  const [modalInstId, setModalInstId] = useState<string>("");

  // Form Fields (inspired by finish_profile.webp)
  // All fields start empty: no invented personal data may be submitted
  // if the user does not fill the form in.
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [gradeLevel, setGradeLevel] = useState("");
  const [parentRelation, setParentRelation] = useState("");
  const [educatorSubject, setEducatorSubject] = useState("");
  const [repTitle, setRepTitle] = useState("");
  const [cityAddress, setCityAddress] = useState("");
  const [postalCode, setPostalCode] = useState("");

  // Date of Birth: MM / DD / YYYY (matching finish_profile.webp)
  // Starts blank — no fake or default date. It is required for a learner
  // profile: the backend rejects createLearnerProfile without it
  // (binding:"required"), so submit is blocked until a real date is entered.
  const [birthMonth, setBirthMonth] = useState("");
  const [birthDay, setBirthDay] = useState("");
  const [birthYear, setBirthYear] = useState("");

  const [selectedInterests, setSelectedInterests] = useState<string[]>([
    "Mathematics",
    "Science",
  ]);

  // Verification document for Student Profile
  const [docUrl, setDocUrl] = useState<string>("");
  const [docName, setDocName] = useState<string>("");
  const [docType, setDocType] = useState<string>("");
  const [uploadingDoc, setUploadingDoc] = useState<boolean>(false);

  const certificateDisplayName = (name: string): string => {
    if (name === "Prior Grade Completion Certificate") {
      return t("setup.cert.priorGrade");
    }
    if (name === "Kindergarten / Early Childhood Certificate") {
      return t("setup.cert.kindergarten");
    }
    const grade = name.match(/^Grade (\d+) Certificate$/);
    if (grade) return t("setup.cert.grade", { n: grade[1] });
    const prereq = name.match(/^(.+) Prerequisite Certificate$/);
    if (prereq) return t("setup.cert.prerequisite", { grade: prereq[1] });
    return name;
  };

  const handleDocFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploadingDoc(true);
    try {
      const res = await authService.uploadDocument(file);
      setDocUrl(res.file_url);
      setDocName(res.file_name || file.name);
      setDocType(getRequiredCertificate(gradeLevel).certificateName);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t("setup.error.uploadFailed");
      setError(msg);
    } finally {
      setUploadingDoc(false);
    }
  };

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const checkPersonalProfileComplete = (): boolean => {
    if (typeof window === "undefined") return false;
    const session = authService.getStoredSession();
    let u = session.user;
    if (!u?.id) {
      const stored = localStorage.getItem("adadinext_user");
      if (stored) {
        try {
          u = JSON.parse(stored);
        } catch {
          u = null;
        }
      }
    }
    if (u?.learner_profile || u?.educator_profile || u?.parent_profile) {
      return true;
    }
    const userKey = u?.id || u?.email || "user";
    const profilesStr = localStorage.getItem(`adadinext_profiles_${userKey}`);
    if (profilesStr) {
      try {
        const scoped = JSON.parse(profilesStr);
        if (
          scoped.institution_representative?.name ||
          (scoped.institution_representative?.firstName && scoped.institution_representative?.lastName) ||
          scoped.student?.name ||
          scoped.educator?.name ||
          scoped.parent?.name
        ) {
          return true;
        }
      } catch {
        // ignore
      }
    }
    const profileCompleted = localStorage.getItem("adadinext_profile_completed") === "true";
    const repName = localStorage.getItem("adadinext_representative_name");
    return Boolean(profileCompleted && repName);
  };

  const handleProceedToInstitutionRepresentative = async () => {
    setLoading(true);
    setError(null);
    try {
      // Step 3: Ensure representative profile exists on backend
      await institutionService.createRepresentativeProfile();

      // Step 4: Check if institution already registered & verification status
      try {
        const myInst = await institutionService.getMyInstitution();
        if (myInst?.id) {
          const verRequests = myInst.verification_requests || [];
          const status = myInst.profile?.verification_status;
          if (verRequests.length > 0 || (status && status !== "unverified")) {
            // Already submitted verification or verified -> direct to dashboard
            window.location.href = "/dashboard/institution";
            return;
          }
          // Institution registered but verification not submitted -> Step 2 of modal
          setModalInstId(myInst.id);
          setModalInitialStep(2);
          setShowInstModal(true);
          return;
        }
      } catch {
        // Institution not yet registered -> Step 1 of modal
      }

      setModalInstId("");
      setModalInitialStep(1);
      setShowInstModal(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t("setup.error.repProfile");
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  // Load existing saved details or URL role param if available
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlRole = params.get("role") as ProfileRole | null;

      if (urlRole && ["student", "parent", "educator", "institution_representative"].includes(urlRole)) {
        setSelectedRole(urlRole);
        if (urlRole === "institution_representative") {
          if (checkPersonalProfileComplete()) {
            handleProceedToInstitutionRepresentative();
          } else {
            setStep(2);
          }
        } else {
          setStep(2); // Jump directly to Profile Details for this role
        }
      } else {
        const savedRole = localStorage.getItem("adadinext_selected_role") as ProfileRole | null;
        if (savedRole && (savedRole === "student" || savedRole === "parent" || savedRole === "educator" || savedRole === "institution_representative")) {
          setSelectedRole(savedRole);
        }
      }

      // Prefill from the signed-in user's real learner profile, if one
      // exists — never from invented defaults. The stored session is
      // applied first, then refreshed from authService.getUser(); the
      // refresh only fills fields that are still empty, so it can never
      // overwrite something the user has typed.
      const applyLearnerProfile = (lp?: {
        first_name?: string;
        last_name?: string;
        grade_level?: string;
      } | null) => {
        if (!lp) return;
        if (lp.first_name) setFirstName((prev) => prev || lp.first_name || "");
        if (lp.last_name) setLastName((prev) => prev || lp.last_name || "");
        if (lp.grade_level) setGradeLevel((prev) => prev || lp.grade_level || "");
      };
      const storedUser = authService.getStoredSession().user;
      applyLearnerProfile(storedUser?.learner_profile);
      if (storedUser?.id) {
        authService
          .getUser(storedUser.id)
          .then((refreshed) => applyLearnerProfile(refreshed?.learner_profile))
          .catch(() => {
            // Profile refresh is best-effort; stored values (if any) stand.
          });
      }

      const savedName = localStorage.getItem("adadinext_student_name");
      if (savedName) {
        const parts = savedName.trim().split(" ");
        if (parts[0]) setFirstName(parts[0]);
        if (parts[1]) setLastName(parts.slice(1).join(" "));
      }

      const savedRepName = localStorage.getItem("adadinext_representative_name");
      if (savedRepName) {
        const parts = savedRepName.trim().split(" ");
        if (parts[0]) setFirstName(parts[0]);
        if (parts[1]) setLastName(parts.slice(1).join(" "));
      }

      const savedGrade = localStorage.getItem("adadinext_student_grade");
      if (savedGrade) setGradeLevel(savedGrade);
    }
  }, []);

  const toggleInterest = (interest: string) => {
    setSelectedInterests((prev) =>
      prev.includes(interest)
        ? prev.filter((item) => item !== interest)
        : [...prev, interest]
    );
  };

  const handleNextStep = () => {
    setError(null);
    if (!selectedRole) {
      setError(t("setup.error.chooseProfile"));
      return;
    }
    if (typeof window !== "undefined") {
      localStorage.setItem("adadinext_selected_role", selectedRole);
      localStorage.setItem("adadinext_step_3_completed", "true");
    }

    if (selectedRole === "institution_representative") {
      if (checkPersonalProfileComplete()) {
        handleProceedToInstitutionRepresentative();
      } else {
        setStep(2);
      }
      return;
    }

    setStep(2);
  };

  const handleFinishSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!firstName.trim()) {
      setError(t("setup.error.firstName"));
      return;
    }
    if (!lastName.trim()) {
      setError(t("setup.error.lastName"));
      return;
    }

    if (selectedRole === "student" && !gradeLevel) {
      setError(t("setup.error.gradeLevel"));
      return;
    }
    if (selectedRole === "parent" && !parentRelation) {
      setError(t("setup.error.relationship"));
      return;
    }
    if (selectedRole === "educator" && !educatorSubject) {
      setError(t("setup.error.specialty"));
      return;
    }

    // Date of birth is required for a learner profile: the backend
    // rejects createLearnerProfile without it (binding:"required"), so a
    // blank or partial date blocks submit. For other roles it stays
    // optional, but a partial or invalid date still blocks submit — never
    // an invented fallback year/month/day.
    const dobParts = [birthMonth.trim(), birthDay.trim(), birthYear.trim()];
    const dobFilledCount = dobParts.filter(Boolean).length;
    let dobFormatted: string | undefined;
    if (selectedRole === "student" && dobFilledCount === 0) {
      setError(t("setup.error.dob"));
      return;
    }
    if (dobFilledCount > 0) {
      if (dobFilledCount < 3) {
        setError(t("setup.error.dobComplete"));
        return;
      }
      if (
        birthYear.trim().length !== 4 ||
        !isValidDateOfBirth(Number(birthYear), Number(birthMonth), Number(birthDay))
      ) {
        setError(t("setup.error.dobValid"));
        return;
      }
      dobFormatted = `${birthYear.trim()}-${birthMonth.trim().padStart(2, "0")}-${birthDay.trim().padStart(2, "0")}`;
    }

    if (selectedRole === "institution_representative") {
      if (!cityAddress.trim()) {
        setError(t("setup.error.city"));
        return;
      }
      if (!repTitle.trim()) {
        setError(t("setup.error.repTitle"));
        return;
      }
    }

    // Require document upload for Student profile
    if (selectedRole === "student" && !docUrl) {
      const reqDoc = getRequiredCertificate(gradeLevel).certificateName;
      setError(t("setup.error.uploadDoc", { name: certificateDisplayName(reqDoc) }));
      return;
    }

    setLoading(true);

    try {
      const fullName = `${firstName.trim()} ${lastName.trim()}`;

      const session = authService.getStoredSession();
      let currentUser = session.user;
      if (!currentUser?.id && typeof window !== "undefined") {
        const storedUser = localStorage.getItem("adadinext_user");
        if (storedUser) {
          try {
            currentUser = JSON.parse(storedUser);
          } catch {
            currentUser = null;
          }
        }
      }
      const userKey = currentUser?.id || currentUser?.email || "user";

      if (typeof window !== "undefined") {
        localStorage.setItem("adadinext_selected_role", selectedRole);
        localStorage.setItem("adadinext_active_role", selectedRole === "institution_representative" ? "institution" : selectedRole);
        localStorage.setItem("adadinext_profile_completed", "true");
        localStorage.setItem("adadinext_step_4_completed", "true");

        // User-scoped profile storage
        const userProfilesKey = `adadinext_profiles_${userKey}`;
        let userProfiles: Record<string, unknown> = {};
        try {
          const existing = localStorage.getItem(userProfilesKey);
          userProfiles = existing ? JSON.parse(existing) : {};
        } catch {
          userProfiles = {};
        }

        if (selectedRole === "student") {
          userProfiles.student = {
            name: fullName,
            grade: gradeLevel,
            interests: selectedInterests,
            document_url: docUrl,
            document_name: docName,
            document_type: docType || getRequiredCertificate(gradeLevel).certificateName,
            verification_status: "pending",
          };
        } else if (selectedRole === "parent") {
          userProfiles.parent = {
            name: fullName,
            relation: parentRelation,
          };
        } else if (selectedRole === "educator") {
          userProfiles.educator = {
            name: fullName,
            specialty: educatorSubject,
          };
        } else if (selectedRole === "institution_representative") {
          userProfiles.institution_representative = {
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            name: fullName,
            title: repTitle,
            city: cityAddress.trim(),
            postalCode: postalCode.trim(),
            dateOfBirth: dobFormatted,
          };
          localStorage.setItem("adadinext_representative_name", fullName);
        }

        localStorage.setItem(userProfilesKey, JSON.stringify(userProfiles));
      }

      // Handle institution representative onboarding continuation
      if (selectedRole === "institution_representative") {
        try {
          await institutionService.createRepresentativeProfile();
        } catch (apiErr: unknown) {
          const msg = apiErr instanceof Error ? apiErr.message : t("setup.error.repProfileCreate");
          setError(msg);
          setLoading(false);
          return;
        }

        setSuccessMsg(t("setup.success.personalSaved"));

        // Check if institution is already registered
        try {
          const myInst = await institutionService.getMyInstitution();
          if (myInst?.id) {
            const verRequests = myInst.verification_requests || [];
            const status = myInst.profile?.verification_status;
            if (verRequests.length > 0 || (status && status !== "unverified")) {
              setTimeout(() => {
                window.location.href = "/dashboard/institution";
              }, 800);
              return;
            }
            setModalInstId(myInst.id);
            setModalInitialStep(2);
            setShowInstModal(true);
            setLoading(false);
            return;
          }
        } catch {
          // not registered yet
        }

        setModalInstId("");
        setModalInitialStep(1);
        setShowInstModal(true);
        setLoading(false);
        return;
      }

      // Persist profile to backend for student/educator/parent
      if (currentUser?.id) {
        try {
          if (selectedRole === "student") {
            // date_of_birth is guaranteed present here: validation above
            // blocks submit for learners without a complete, valid date,
            // so the payload satisfies CreateLearnerProfilePayload and no
            // cast is needed.
            if (!dobFormatted) {
              setError(t("setup.error.dob"));
              return;
            }
            const payload: CreateLearnerProfilePayload = {
              first_name: firstName.trim(),
              last_name: lastName.trim(),
              grade_level: gradeLevel,
              date_of_birth: dobFormatted,
              interests: selectedInterests,
              verification_document_url: docUrl,
              verification_document_name: docName,
              verification_document_type: docType || getRequiredCertificate(gradeLevel).certificateName,
            };
            const created = await authService.createLearnerProfile(
              currentUser.id,
              payload
            );
            if (currentUser) {
              currentUser.learner_profile = created;
              localStorage.setItem("adadinext_user", JSON.stringify(currentUser));
            }
          } else if (selectedRole === "educator") {
            // No invented bio or experience: bio is omitted (optional in
            // the payload type) and years_of_experience is sent as 0
            // because the payload type requires a number — 0 means
            // "not provided", never a fabricated 3 years.
            const created = await authService.createEducatorProfile(currentUser.id, {
              display_name: fullName,
              headline: educatorSubject,
              qualification_summary: educatorSubject,
              years_of_experience: 0,
            });
            if (currentUser) {
              currentUser.educator_profile = created;
              localStorage.setItem("adadinext_user", JSON.stringify(currentUser));
            }
          } else if (selectedRole === "parent") {
            const created = await authService.createParentProfile(currentUser.id);
            if (currentUser) {
              currentUser.parent_profile = created;
              localStorage.setItem("adadinext_user", JSON.stringify(currentUser));
            }
          }

          // Refresh user data from backend (best-effort: the profile was
          // already saved, so a failed refresh must not block success).
          try {
            const refreshed = await authService.getUser(currentUser.id);
            if (refreshed) {
              localStorage.setItem("adadinext_user", JSON.stringify(refreshed));
            }
          } catch {
            // Keep the locally saved profile; it refreshes on next load.
          }
        } catch (apiErr: unknown) {
          // A failed profile save must not look like success: show an
          // honest error and stop here — no success message, no redirect.
          const msg =
            apiErr instanceof Error
              ? apiErr.message
              : t("setup.error.saveProfile");
          setError(msg);
          return;
        }
      }

      if (selectedRole === "student") {
        setSuccessMsg(t("setup.success.studentCreated"));
      } else {
        setSuccessMsg(t("setup.success.accountReady"));
      }

      setTimeout(() => {
        if (onSuccess) {
          onSuccess();
        } else {
          window.location.href = `/dashboard?role=${selectedRole}`;
        }
      }, 1000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t("setup.error.finishSetup");
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-white flex flex-col justify-between font-sans selection:bg-primary selection:text-on-primary relative overflow-x-hidden">
      {/* Decorative Soft Canvas Shapes (matching finish_profile.webp) */}
      <div className="absolute top-1/4 -left-40 w-96 h-96 bg-orange-100/40 rounded-full blur-3xl pointer-events-none -z-0" />
      <div className="absolute bottom-12 -right-32 w-96 h-96 bg-blue-100/30 rounded-full blur-3xl pointer-events-none -z-0" />
      <div className="absolute bottom-0 left-12 w-80 h-32 bg-amber-100/30 rounded-full blur-2xl pointer-events-none -z-0" />

      {/* Top Header Bar */}
      <header className="w-full max-w-6xl mx-auto px-6 py-6 flex items-center justify-between z-10">
        <Logo size="md" />

        <Link
          href="/login"
          onClick={(e) => {
            if (onClose) {
              e.preventDefault();
              onClose();
            }
          }}
          className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-slate-100 transition-all cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t("auth.verify.backToLogin")}</span>
        </Link>
      </header>

      {/* Main Content Area */}
      <main className="w-full max-w-4xl mx-auto px-4 py-4 sm:py-6 z-10 flex-1 flex flex-col justify-center relative">
        {/* Headline & Subtitle matching finish_profile.webp */}
        <div className="text-center mb-6">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading">{t("setup.title")}</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-2 max-w-md mx-auto">
            {step === 1
              ? t("setup.subtitleStep1")
              : t("setup.subtitleStep2")}
          </p>
        </div>

        {/* Progress Navigation Stepper (matching the tabs in finish_profile.webp) */}
        <div className="flex items-center justify-center gap-8 sm:gap-14 mb-8">
          {/* Step 1: Select Profile Tab */}
          <button
            type="button"
            onClick={() => setStep(1)}
            className="flex flex-col items-center cursor-pointer group transition-all"
          >
            <div className="flex items-center gap-2">
              <User
                className={`w-4 h-4 transition-colors ${
                  step === 1 ? "text-primary-hover" : "text-emerald-500"
                }`}
              />
              <span
                className={`text-xs sm:text-sm font-semibold transition-colors ${
                  step === 1 ? "text-slate-900 font-bold" : "text-slate-600"
                }`}
              >{t("setup.step1")}</span>
              {step === 2 && (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              )}
            </div>
            {/* Horizontal Indicator Underline Bar */}
            <div
              className={`h-[3px] rounded-full mt-2 transition-all duration-300 ${
                step === 1 ? "w-full bg-[#FF6000]" : "w-8 bg-emerald-500/30"
              }`}
            />
          </button>

          {/* Step 2: Profile Details Tab */}
          <button
            type="button"
            onClick={() => {
              if (selectedRole) setStep(2);
            }}
            className={`flex flex-col items-center transition-all ${
              selectedRole ? "cursor-pointer" : "cursor-not-allowed opacity-60"
            }`}
          >
            <div className="flex items-center gap-2">
              <SlidersHorizontal
                className={`w-4 h-4 transition-colors ${
                  step === 2 ? "text-primary-hover" : "text-slate-400"
                }`}
              />
              <span
                className={`text-xs sm:text-sm font-semibold transition-colors ${
                  step === 2 ? "text-slate-900 font-bold" : "text-slate-400"
                }`}
              >{t("setup.step2")}</span>
            </div>
            {/* Horizontal Indicator Underline Bar */}
            <div
              className={`h-[3px] rounded-full mt-2 transition-all duration-300 ${
                step === 2 ? "w-full bg-[#FF6000]" : "w-0 bg-transparent"
              }`}
            />
          </button>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="max-w-[540px] mx-auto w-full mb-4 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2.5 animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1">{error}</div>
          </div>
        )}

        {/* Success Notification */}
        {successMsg && (
          <div className="max-w-[540px] mx-auto w-full mb-4 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-medium flex items-center justify-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Form Card */}
        <div className="w-full max-w-[540px] mx-auto bg-white rounded-[28px] sm:rounded-[32px] shadow-2xl shadow-slate-200/80 border border-slate-100 p-6 sm:p-9 relative animate-in fade-in zoom-in-95 duration-200">
          {/* STEP 1: SELECT PROFILE ROLE */}
          {step === 1 && (
            <div>
              <div className="mb-5 text-center sm:text-left">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">{t("setup.chooseType")}</h2>
                <p className="text-xs text-slate-500 mt-1">{t("setup.chooseTypeSubtitle")}</p>
              </div>

              {/* 3 Role Options */}
              <div className="space-y-3">
                {/* 1. Student Role */}
                <button
                  type="button"
                  onClick={() => setSelectedRole("student")}
                  className={`w-full p-4 rounded-2xl border text-left transition-all flex items-center justify-between gap-3.5 cursor-pointer ${
                    selectedRole === "student"
                      ? "border-[#FF6000] bg-orange-50/40 ring-4 ring-[#FF6000]/10 shadow-sm"
                      : "border-slate-200/90 bg-white hover:border-orange-200 hover:bg-slate-50/60"
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-orange-100 text-primary-hover flex items-center justify-center flex-shrink-0 shadow-sm">
                      <GraduationCap className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900">{t("setup.student")}</h3>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-primary-hover bg-orange-100/70 px-2 py-0.5 rounded-full">{t("role.learner")}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 leading-snug">{t("setup.studentDesc")}</p>
                    </div>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                      selectedRole === "student"
                        ? "border-[#FF6000] bg-[#FF6000]"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    {selectedRole === "student" && (
                      <span className="w-2 h-2 rounded-full bg-white" />
                    )}
                  </div>
                </button>

                {/* 2. Parent Role */}
                <button
                  type="button"
                  onClick={() => setSelectedRole("parent")}
                  className={`w-full p-4 rounded-2xl border text-left transition-all flex items-center justify-between gap-3.5 cursor-pointer ${
                    selectedRole === "parent"
                      ? "border-[#FF6000] bg-orange-50/40 ring-4 ring-[#FF6000]/10 shadow-sm"
                      : "border-slate-200/90 bg-white hover:border-orange-200 hover:bg-slate-50/60"
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center flex-shrink-0 shadow-sm">
                      <Heart className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900">{t("role.parent")}</h3>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-100/70 px-2 py-0.5 rounded-full">{t("setup.guardian")}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 leading-snug">{t("setup.parentDesc")}</p>
                    </div>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                      selectedRole === "parent"
                        ? "border-[#FF6000] bg-[#FF6000]"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    {selectedRole === "parent" && (
                      <span className="w-2 h-2 rounded-full bg-white" />
                    )}
                  </div>
                </button>

                {/* 3. Educator Role */}
                <button
                  type="button"
                  onClick={() => setSelectedRole("educator")}
                  className={`w-full p-4 rounded-2xl border text-left transition-all flex items-center justify-between gap-3.5 cursor-pointer ${
                    selectedRole === "educator"
                      ? "border-[#FF6000] bg-orange-50/40 ring-4 ring-[#FF6000]/10 shadow-sm"
                      : "border-slate-200/90 bg-white hover:border-orange-200 hover:bg-slate-50/60"
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center flex-shrink-0 shadow-sm">
                      <BookOpen className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900">{t("role.educator")}</h3>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-100/70 px-2 py-0.5 rounded-full">{t("setup.instructor")}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 leading-snug">{t("setup.educatorDesc")}</p>
                    </div>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                      selectedRole === "educator"
                        ? "border-[#FF6000] bg-[#FF6000]"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    {selectedRole === "educator" && (
                      <span className="w-2 h-2 rounded-full bg-white" />
                    )}
                  </div>
                </button>

                {/* 4. Institution Representative Role */}
                <button
                  type="button"
                  onClick={() => setSelectedRole("institution_representative")}
                  className={`w-full p-4 rounded-2xl border text-left transition-all flex items-center justify-between gap-3.5 cursor-pointer ${
                    selectedRole === "institution_representative"
                      ? "border-[#FF6000] bg-orange-50/40 ring-4 ring-[#FF6000]/10 shadow-sm"
                      : "border-slate-200/90 bg-white hover:border-orange-200 hover:bg-slate-50/60"
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-600 flex items-center justify-center flex-shrink-0 shadow-sm">
                      <Building2 className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900">{t("setup.institutionRep")}</h3>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 bg-purple-100/70 px-2 py-0.5 rounded-full">{t("setup.organization")}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 leading-snug">{t("setup.institutionDesc")}</p>
                    </div>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                      selectedRole === "institution_representative"
                        ? "border-[#FF6000] bg-[#FF6000]"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    {selectedRole === "institution_representative" && (
                      <span className="w-2 h-2 rounded-full bg-white" />
                    )}
                  </div>
                </button>
              </div>

              {/* Action Button: Next Step (matching finish_profile.webp) */}
              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="w-full max-w-[240px] py-3.5 sm:py-4 px-8 rounded-2xl bg-primary hover:bg-primary-hover active:scale-[0.99] text-on-primary font-semibold text-sm sm:text-base shadow-lg shadow-orange-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{t("setup.nextStep")}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: PROFILE SPECIFIC DETAILS (matching finish_profile.webp card layout) */}
          {step === 2 && (
            <form onSubmit={handleFinishSetup}>
              {/* Segmented Form Grid matching finish_profile.webp */}
              <div className="border border-slate-200/90 rounded-2xl overflow-hidden bg-white shadow-sm divide-y divide-slate-200/80">
                {/* Row 1: First Name & Last Name (2 columns matching image) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80">
                  <div className="p-3.5 bg-slate-50/60 focus-within:bg-white transition-colors">
                    <label className="block text-[11px] font-semibold text-slate-500">{t("setup.firstName")}</label>
                    <input
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder={t("setup.firstNamePlaceholder")}
                      className="w-full text-sm font-semibold text-slate-900 outline-none bg-transparent placeholder:text-slate-300 mt-1"
                    />
                  </div>
                  <div className="p-3.5 bg-slate-50/60 focus-within:bg-white transition-colors">
                    <label className="block text-[11px] font-semibold text-slate-500">{t("setup.lastName")}</label>
                    <input
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder={t("setup.lastNamePlaceholder")}
                      className="w-full text-sm font-semibold text-slate-900 outline-none bg-transparent placeholder:text-slate-300 mt-1"
                    />
                  </div>
                </div>

                {/* Row 2: Role Specific Dropdown (matching "Select your Country" row in image) */}
                <div className="p-3.5 bg-white">
                  {selectedRole === "student" && (
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500">{t("setup.selectGradeLevel")}</label>
                      <div className="relative mt-1">
                        <select
                          value={gradeLevel}
                          onChange={(e) => setGradeLevel(e.target.value)}
                          className="w-full text-sm font-semibold text-slate-900 bg-transparent outline-none appearance-none cursor-pointer pr-8"
                        >
                          <option value="" disabled>{t("setup.selectGradeLevelPlaceholder")}</option>
                          {GRADE_LEVELS.map((g) => (
                            <option key={g} value={g}>
                              {t("setup.gradeOption", { n: g.replace("Grade ", "") })}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-slate-400 absolute right-1 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>
                  )}

                  {selectedRole === "parent" && (
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500">{t("setup.relationship")}</label>
                      <div className="relative mt-1">
                        <select
                          value={parentRelation}
                          onChange={(e) => setParentRelation(e.target.value)}
                          className="w-full text-sm font-semibold text-slate-900 bg-transparent outline-none appearance-none cursor-pointer pr-8"
                        >
                          <option value="" disabled>{t("setup.selectRelationship")}</option>
                          {PARENT_RELATIONS.map((r) => (
                            <option key={r} value={r}>
                              {RELATION_LABEL_KEYS[r] ? t(RELATION_LABEL_KEYS[r]) : r}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-slate-400 absolute right-1 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>
                  )}

                  {selectedRole === "educator" && (
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500">{t("setup.specialty")}</label>
                      <div className="relative mt-1">
                        <select
                          value={educatorSubject}
                          onChange={(e) => setEducatorSubject(e.target.value)}
                          className="w-full text-sm font-semibold text-slate-900 bg-transparent outline-none appearance-none cursor-pointer pr-8"
                        >
                          <option value="" disabled>{t("setup.selectSpecialty")}</option>
                          {EDUCATOR_SUBJECTS.map((s) => (
                            <option key={s} value={s}>
                              {SUBJECT_LABEL_KEYS[s] ? t(SUBJECT_LABEL_KEYS[s]) : s}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-slate-400 absolute right-1 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>
                  )}

                  {selectedRole === "institution_representative" && (
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500">{t("setup.repTitle")}</label>
                      <div className="relative mt-1">
                        <select
                          value={repTitle}
                          onChange={(e) => setRepTitle(e.target.value)}
                          className="w-full text-sm font-semibold text-slate-900 bg-transparent outline-none appearance-none cursor-pointer pr-8"
                        >
                          <option value="" disabled>{t("setup.selectRepTitle")}</option>
                          {REPRESENTATIVE_TITLES.map((title) => (
                            <option key={title} value={title}>
                              {TITLE_LABEL_KEYS[title] ? t(TITLE_LABEL_KEYS[title]) : title}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-slate-400 absolute right-1 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>
                  )}
                </div>

                {/* Row 3 (Student only): Verification Document Upload inside segmented table */}
                {selectedRole === "student" && (
                  <div className="p-3.5 bg-white">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-[11px] font-semibold text-slate-500">
                        {t("setup.uploadDocument")}{" "}
                        <span className="text-slate-900 font-bold">
                          {certificateDisplayName(getRequiredCertificate(gradeLevel).certificateName)}
                        </span>
                        <span className="text-red-500 ml-0.5">*</span>
                      </label>
                      {docUrl && (
                        <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                          <span>{t("setup.uploaded")}</span>
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="file"
                        id="finish-cert-upload"
                        accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx"
                        onChange={handleDocFileSelect}
                        className="hidden"
                      />
                      <label
                        htmlFor="finish-cert-upload"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer transition-colors shadow-2xs"
                      >
                        <Upload className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          {uploadingDoc
                            ? t("setup.uploading")
                            : docUrl
                            ? t("setup.changeFile")
                            : t("setup.browseDocument", { name: certificateDisplayName(getRequiredCertificate(gradeLevel).certificateName) })}
                        </span>
                      </label>
                      <span className="text-xs text-slate-500 truncate flex-1 font-normal">
                        {docName || t("setup.selectCertificate")}
                      </span>
                      {docUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setDocUrl("");
                            setDocName("");
                            setDocType("");
                          }}
                          className="text-slate-400 hover:text-red-500 p-1"
                          title={t("setup.remove")}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Row 3: City Address (matching City Address row in image) */}
                <div className="p-3.5 bg-white">
                  <label className="block text-[11px] font-semibold text-slate-500">{t("setup.cityAddress")}</label>
                  <input
                    type="text"
                    value={cityAddress}
                    onChange={(e) => setCityAddress(e.target.value)}
                    placeholder={t("setup.cityPlaceholder")}
                    className="w-full text-sm font-semibold text-slate-900 outline-none bg-transparent placeholder:text-slate-300 mt-1"
                  />
                </div>

                {/* Row 4: Postal Code / Optional Reference (matching Postal Code row in image) */}
                <div className="p-3.5 bg-white">
                  <label className="block text-[11px] font-semibold text-slate-500">{t("setup.postalCode")}</label>
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder={t("setup.postalPlaceholder")}
                    className="w-full text-sm font-semibold text-slate-900 outline-none bg-transparent placeholder:text-slate-300 mt-1"
                  />
                </div>

                {/* Row 5: Date of Birth: MM / DD / YYYY (matching Date of Birth in finish_profile.webp) */}
                <div className="p-3.5 bg-slate-50/40">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <label className="text-[11px] font-semibold text-slate-500">
                      {t("setup.dateOfBirth")}
                      {selectedRole === "student" && (
                        <span className="text-red-500 ml-0.5">*</span>
                      )}
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] font-semibold text-slate-400">MM</span>
                        <input
                          type="text"
                          maxLength={2}
                          value={birthMonth}
                          onChange={(e) => setBirthMonth(e.target.value.replace(/\D/g, ""))}
                          placeholder="05"
                          className="w-10 py-1 px-1.5 rounded-lg border border-slate-200 bg-white text-center text-xs font-bold text-slate-900 outline-none focus:border-[#FF6000]"
                        />
                      </div>
                      <span className="text-slate-300 font-bold">/</span>
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] font-semibold text-slate-400">DD</span>
                        <input
                          type="text"
                          maxLength={2}
                          value={birthDay}
                          onChange={(e) => setBirthDay(e.target.value.replace(/\D/g, ""))}
                          placeholder="18"
                          className="w-10 py-1 px-1.5 rounded-lg border border-slate-200 bg-white text-center text-xs font-bold text-slate-900 outline-none focus:border-[#FF6000]"
                        />
                      </div>
                      <span className="text-slate-300 font-bold">/</span>
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] font-semibold text-slate-400">YYYY</span>
                        <input
                          type="text"
                          maxLength={4}
                          value={birthYear}
                          onChange={(e) => setBirthYear(e.target.value.replace(/\D/g, ""))}
                          placeholder="2012"
                          className="w-14 py-1 px-1.5 rounded-lg border border-slate-200 bg-white text-center text-xs font-bold text-slate-900 outline-none focus:border-[#FF6000]"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>


              {/* Student Interests Pill Section (if Student) */}
              {selectedRole === "student" && (
                <div className="mt-5">
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    {t("setup.topicsInterests")}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {STUDENT_INTERESTS.map((interest) => {
                      const isSelected = selectedInterests.includes(interest);
                      return (
                        <button
                          key={interest}
                          type="button"
                          onClick={() => toggleInterest(interest)}
                          className={`text-xs px-3 py-1.5 rounded-full font-medium transition-all cursor-pointer ${
                            isSelected
                              ? "bg-primary text-on-primary shadow-sm shadow-orange-500/20 font-semibold"
                              : "bg-slate-100 hover:bg-slate-200/80 text-slate-600"
                          }`}
                        >
                          {INTEREST_LABEL_KEYS[interest] ? t(INTEREST_LABEL_KEYS[interest]) : interest}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Action Buttons: Back + Finish Account Setup (matching button in image) */}
              <div className="mt-7 flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1 px-3 py-2 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{t("setup.changeRole")}</span>
                </button>

                <button
                  type="submit"
                  disabled={loading}
                  className="py-3.5 px-8 rounded-2xl bg-primary hover:bg-primary-hover active:scale-[0.99] disabled:bg-orange-300 text-on-primary font-semibold text-sm shadow-lg shadow-orange-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>
                    {loading
                      ? t("setup.savingProfile")
                      : selectedRole === "institution_representative"
                      ? t("setup.continueInstitution")
                      : t("setup.createAccount")}
                  </span>
                  {!loading && <ArrowRight className="w-4 h-4" />}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>

      {/* Bottom Footer */}
      <footer className="w-full max-w-md mx-auto px-6 py-6 text-center text-[11px] text-slate-400 leading-relaxed z-10">{t("auth.verify.footer")}</footer>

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
    </div>
  );
};
