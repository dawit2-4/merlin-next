"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { FlowStepper } from "@/components/ui/FlowStepper";
import { User, Award, Lightbulb, ArrowRight, AlertCircle, BookOpen, Upload, CheckCircle2, X } from "lucide-react";
import { authService, CreateLearnerProfilePayload } from "@/features/auth/services/authService";
import { FlowModalWrapper } from "@/components/ui/FlowModalWrapper";
import { Logo } from "@/components/shared/Logo";
import { getRequiredCertificate } from "@/utils/verification";
import {
  isValidDateOfBirthString,
  toDateInputValue,
} from "@/utils/dateOfBirth";

interface ProfileDetailsScreenProps {
  onSuccess?: (profileData: CreateLearnerProfilePayload) => void;
  initialName?: string;
  initialGrade?: string;
  onClose?: () => void;
}

const INTERESTS = [
  "Mathematics",
  "Science",
  "Reading",
  "Technology",
  "Arts",
  "Sports",
];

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

export const ProfileDetailsScreen: React.FC<ProfileDetailsScreenProps> = ({
  onSuccess,
  initialName = "",
  initialGrade = "",
  onClose,
}) => {
  const [fullName, setFullName] = useState(initialName);
  const [gradeLevel, setGradeLevel] = useState(initialGrade);
  // Date of birth (YYYY-MM-DD). Starts blank — no fake or default date.
  // It is required: the backend rejects createLearnerProfile without it
  // (binding:"required"), so submit is blocked until a real date is entered.
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [selectedInterests, setSelectedInterests] = useState<string[]>([
    "Mathematics",
  ]);

  const [docUrl, setDocUrl] = useState<string>("");
  const [docName, setDocName] = useState<string>("");
  const [docType, setDocType] = useState<string>("");
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const handleDocFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setError("Document exceeds 10MB limit.");
      return;
    }

    setUploadingDoc(true);
    setError(null);
    try {
      const res = await authService.uploadDocument(file);
      setDocUrl(res.file_url);
      setDocName(res.file_name || file.name);
      const req = getRequiredCertificate(gradeLevel);
      setDocType(req.certificateName);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to upload document.";
      setError(msg);
    } finally {
      setUploadingDoc(false);
    }
  };

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Step progression guard: ensure step 1 was completed
    if (typeof window !== "undefined") {
      const email = localStorage.getItem("adadinext_pending_email");
      const step1Done = localStorage.getItem("adadinext_step_1_completed");
      if (!email && !step1Done) {
        window.location.href = "/register";
        return;
      }

      // Prefill from the signed-in user's real learner profile, if one
      // exists — never from invented defaults. The refresh only fills
      // fields that are still empty, so it can never overwrite user input.
      const storedUser = authService.getStoredSession().user;
      const storedProfile = storedUser?.learner_profile;
      if (storedProfile?.first_name || storedProfile?.last_name) {
        setFullName(
          [storedProfile.first_name, storedProfile.last_name]
            .filter(Boolean)
            .join(" ")
        );
      }
      if (storedProfile?.grade_level) setGradeLevel(storedProfile.grade_level);
      if (storedProfile?.date_of_birth) {
        setDateOfBirth(toDateInputValue(storedProfile.date_of_birth));
      }
      if (storedUser?.id) {
        authService
          .getUser(storedUser.id)
          .then((refreshed) => {
            const lp = refreshed?.learner_profile;
            if (!lp) return;
            if (lp.first_name || lp.last_name) {
              const name = [lp.first_name, lp.last_name]
                .filter(Boolean)
                .join(" ");
              setFullName((prev) => prev || name);
            }
            if (lp.grade_level) {
              setGradeLevel((prev) => prev || lp.grade_level || "");
            }
            if (lp.date_of_birth) {
              setDateOfBirth((prev) => prev || toDateInputValue(lp.date_of_birth));
            }
          })
          .catch(() => {
            // Profile refresh is best-effort; stored values (if any) stand.
          });
      }

      const savedName = localStorage.getItem("adadinext_student_name");
      const savedGrade = localStorage.getItem("adadinext_student_grade");
      if (savedName) setFullName(savedName);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError("Please provide your full name.");
      return;
    }

    if (!gradeLevel) {
      setError("Please select a grade level.");
      return;
    }

    if (!dateOfBirth) {
      setError("Please enter your date of birth.");
      return;
    }
    if (!isValidDateOfBirthString(dateOfBirth)) {
      setError("Please enter a valid date of birth.");
      return;
    }

    if (!docUrl) {
      const reqDoc = getRequiredCertificate(gradeLevel).certificateName;
      setError(`Please upload your ${reqDoc} for administrator approval.`);
      return;
    }

    // Split name into first and last name. No invented fallback last
    // name: a single-word name submits an empty last name, not "Student".
    const parts = fullName.trim().split(" ");
    const firstName = parts[0];
    const lastName = parts.slice(1).join(" ");

    // date_of_birth is required: the backend rejects createLearnerProfile
    // without it (binding:"required"), and validation above guarantees a
    // complete, valid date, so the payload satisfies
    // CreateLearnerProfilePayload with no cast.
    const payload: CreateLearnerProfilePayload = {
      first_name: firstName,
      last_name: lastName,
      grade_level: gradeLevel,
      date_of_birth: dateOfBirth,
      interests: selectedInterests,
      verification_document_url: docUrl,
      verification_document_name: docName,
      verification_document_type: docType || getRequiredCertificate(gradeLevel).certificateName,
    };

    setLoading(true);
    try {
      // Save locally for dashboard & preview
      if (typeof window !== "undefined") {
        localStorage.setItem("adadinext_student_name", fullName.trim());
        localStorage.setItem("adadinext_student_grade", gradeLevel);
        localStorage.setItem("adadinext_step_3_completed", "true");
        localStorage.setItem(
          "adadinext_student_interests",
          JSON.stringify(selectedInterests)
        );
      }

      // Try calling live backend API if authenticated user exists
      const session = authService.getStoredSession();
      if (session.user?.id) {
        try {
          await authService.createLearnerProfile(session.user.id, payload);
        } catch (err: unknown) {
          // A failed save must not look like success: show an honest
          // error and do not advance.
          const msg =
            err instanceof Error
              ? err.message
              : "Failed to save your profile. Please try again.";
          setError(msg);
          return;
        }
      }

      if (onSuccess) {
        onSuccess(payload);
      } else {
        // Since email was verified in step 2, profile completion advances to profile selector / dashboard
        window.location.href = "/select-profile";
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save profile details.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <FlowModalWrapper onClose={onClose} closeHref="/">
      <div className="relative w-full max-w-[420px] bg-white rounded-[32px] shadow-2xl overflow-hidden border border-slate-200/80 flex flex-col min-h-[720px] p-6 sm:p-8">
        {/* Top Header Logo & Student Avatar Badge (matching image) */}
        <div className="flex items-center justify-between pt-2">
          <Logo size="md" />

          {/* Student Avatar in Top Right */}
          <div className="w-12 h-12 rounded-full border-2 border-orange-200 overflow-hidden relative shadow-sm">
            <Image
              src="/images/hero-student.png"
              alt="Student Avatar"
              fill
              className="object-cover object-top scale-125"
            />
          </div>
        </div>

        {/* Stepper */}
        <FlowStepper
          currentStep="profile"
          completedSteps={["account", "verify"]}
        />

        {/* Headline */}
        <div className="mt-2 mb-5">
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Student Profile Setup
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Tell us a bit more about yourself to personalize your experience.
          </p>
        </div>

        {/* Error message */}
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1">{error}</div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 flex-1 flex flex-col justify-between">
          <div className="space-y-4">
            {/* Full Name */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Full name <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Sarah Johnson"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6000]/20 focus:border-[#FF6000] transition-all"
                />
              </div>
            </div>

            {/* Grade Level Dropdown */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Grade level <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Award className="w-4 h-4" />
                </div>
                <select
                  required
                  value={gradeLevel}
                  onChange={(e) => setGradeLevel(e.target.value)}
                  className="w-full pl-10 pr-8 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF6000]/20 focus:border-[#FF6000] transition-all appearance-none cursor-pointer"
                >
                  <option value="" disabled>
                    Select your grade level
                  </option>
                  {GRADE_LEVELS.map((grade) => (
                    <option key={grade} value={grade}>
                      {grade}
                    </option>
                  ))}
                </select>
                <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-slate-400">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Date of Birth */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Date of birth <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                required
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF6000]/20 focus:border-[#FF6000] transition-all"
              />
            </div>

            {/* Document Upload for Student Grade Verification */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-slate-700">
                  Upload Document:{" "}
                  <span className="text-primary-hover font-bold">
                    {getRequiredCertificate(gradeLevel).certificateName}
                  </span>{" "}
                  <span className="text-red-500">*</span>
                </label>
                {docUrl && (
                  <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                    Uploaded
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 bg-white">
                <div className="pl-1.5 text-slate-400">
                  <Upload className="w-4 h-4 text-slate-400" />
                </div>
                <span className="text-xs text-slate-600 truncate flex-1">
                  {docName || `Select ${getRequiredCertificate(gradeLevel).certificateName} (PDF/Image)`}
                </span>
                <input
                  type="file"
                  id="profile-cert-upload"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx"
                  onChange={handleDocFileSelect}
                  className="hidden"
                />
                <label
                  htmlFor="profile-cert-upload"
                  className="px-3 py-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-primary-hover text-xs font-bold cursor-pointer transition-colors"
                >
                  {uploadingDoc ? "Uploading..." : docUrl ? "Change" : "Browse"}
                </label>
                {docUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setDocUrl("");
                      setDocName("");
                      setDocType("");
                    }}
                    className="text-slate-400 hover:text-red-500 p-1"
                    title="Remove"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Learning Interests (Interactive Pills) */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                <span>Learning interests</span>
                <span className="text-slate-400 font-normal">(optional)</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {INTERESTS.map((interest) => {
                  const isSelected = selectedInterests.includes(interest);
                  return (
                    <button
                      key={interest}
                      type="button"
                      onClick={() => toggleInterest(interest)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all duration-150 cursor-pointer ${
                        isSelected
                          ? "bg-primary text-on-primary shadow-sm font-semibold"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200/60"
                      }`}
                    >
                      {interest}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Lightbulb Hint Banner */}
            <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200/70 flex items-center gap-3">
              <div className="w-7 h-7 rounded-full bg-amber-100 flex items-center justify-center text-amber-600 flex-shrink-0">
                <Lightbulb className="w-4 h-4" />
              </div>
              <p className="text-[11px] text-amber-900 leading-snug">
                You can update this information later in your profile settings.
              </p>
            </div>
          </div>

          {/* Continue Button */}
          <div className="pt-4">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-6 rounded-2xl bg-primary hover:bg-primary-hover disabled:bg-orange-300 text-on-primary font-semibold text-sm shadow-button hover:shadow-orange-400/40 transition-all flex items-center justify-center gap-2 active:scale-[0.99] cursor-pointer"
            >
              <span>{loading ? "Saving Profile..." : "Continue"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </FlowModalWrapper>
  );
};
