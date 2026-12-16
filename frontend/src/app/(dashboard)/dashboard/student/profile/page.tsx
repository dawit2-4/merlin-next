"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/store/AuthContext";
import { authService } from "@/features/auth/services/authService";
import type { User } from "@/types/auth";
import { ROUTES } from "@/constants/routes";
import { useTranslation } from "@/i18n/LanguageContext";
import { LearnerParentLinkSection } from "@/features/dashboard/components/student/LearnerParentLinkSection";

/**
 * My Profile.
 *
 * Data comes from GET /auth/users/:id (authService.getUser). The safe
 * plain fields — first name, last name, grade level — are editable via
 * PATCH /auth/profiles/learner/me (owner-only on the backend). Email
 * and date of birth are shown read-only: email changes need a
 * verification flow that does not exist yet. Nothing is invented:
 * only fields present on the fetched User object are shown, and the
 * form reports the server's real success or failure.
 */
export default function StudentProfilePage() {
  const { isAuthenticated, activeRole } = useAuth();
  const { t } = useTranslation();
  const router = useRouter();
  const [profile, setProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [gradeLevel, setGradeLevel] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push(ROUTES.LOGIN);
      return;
    }
    if (activeRole !== "student") {
      router.push(ROUTES.DASHBOARD);
      return;
    }
    const session = authService.getStoredSession();
    if (!session.user) {
      router.push(ROUTES.LOGIN);
      return;
    }
    authService
      .getUser(session.user.id)
      .then((u) => {
        setProfile(u);
        setFirstName(u.learner_profile?.first_name || "");
        setLastName(u.learner_profile?.last_name || "");
        setGradeLevel(u.learner_profile?.grade_level || "");
      })
      .catch((err) => {
        setError(
          err instanceof Error ? err.message : t("profile.loadError"),
        );
      })
      .finally(() => setLoading(false));
  }, [isAuthenticated, activeRole, router, t]);

  if (!isAuthenticated) return null;
  if (activeRole !== "student") return null;

  const learner = profile?.learner_profile;
  const fullName =
    learner && learner.first_name && learner.last_name
      ? `${learner.first_name} ${learner.last_name}`
      : null;

  // Profiles that exist on this one unified account — presence only,
  // from the fetched User object.
  const profilesOnAccount: string[] = [];
  if (learner) profilesOnAccount.push(t("role.learner"));
  if (profile?.educator_profile) profilesOnAccount.push(t("role.educator"));
  if (profile?.parent_profile) profilesOnAccount.push(t("role.parent"));
  if (profile?.institution_representative_profile)
    profilesOnAccount.push(t("profile.institutionRep"));

  const verificationStatus =
    learner?.verification_status ||
    (learner?.grade_level_verified ? "approved" : "pending");
  const verificationLabel =
    verificationStatus === "approved"
      ? t("profile.verification.approved")
      : verificationStatus === "rejected"
        ? t("profile.verification.rejected")
        : t("profile.verification.pending");

  const memberSince = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !gradeLevel.trim()) {
      setSaveError(t("profile.emptyFields"));
      setSaveSuccess(null);
      return;
    }
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(null);
    try {
      const updated = await authService.updateLearnerProfile({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        grade_level: gradeLevel.trim(),
      });
      setProfile((prev) =>
        prev ? { ...prev, learner_profile: updated } : prev,
      );
      setFirstName(updated.first_name);
      setLastName(updated.last_name);
      setGradeLevel(updated.grade_level);
      setSaveSuccess(
        updated.grade_level !== learner?.grade_level
          ? t("profile.savedGradeChanged")
          : t("profile.saved"),
      );
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : t("profile.saveError"),
      );
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full rounded-[8px] border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#1E293B] outline-none transition-colors focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FFEDD5] disabled:opacity-50";
  const labelClass =
    "mb-1 block text-xs font-bold uppercase tracking-wide text-[#64748B]";

  return (
    <div className="space-y-6 sm:space-y-7">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">{t("nav.myProfile")}</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{t("profile.subtitle")}</p>
        </div>
        <Link
          href={ROUTES.DASHBOARD_STUDENT}
          className="text-xs sm:text-sm font-bold text-[#C2410C] hover:text-[#C2410C]"
        >
          &larr; {t("profile.backToOverview")}
        </Link>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="animate-pulse h-8 w-32 rounded-full bg-slate-200" />
        </div>
      ) : error || !profile ? (
        <div className="rounded-[12px] bg-white border border-[#E2E8F0] p-6 text-sm text-slate-600">
          {t("profile.loadErrorTitle")}{error ? `: ${error}` : "."}
        </div>
      ) : (
        <>
          <div className="rounded-[12px] bg-white border border-[#E2E8F0] p-6 sm:p-8">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#FFF7ED] text-lg font-extrabold text-[#C2410C] ring-1 ring-[#E2E8F0]">
                {fullName
                  ? fullName
                      .split(" ")
                      .map((part) => part.charAt(0))
                      .slice(0, 2)
                      .join("")
                  : "L"}
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#1E293B]">
                  {fullName ?? t("role.learner")}
                </h2>
                <p className="text-sm text-[#64748B]">{profile.email}</p>
              </div>
            </div>

            <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 border-t border-[#E2E8F0] pt-6">
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-[#64748B]">{t("profile.email")}</dt>
                <dd className="mt-1 text-sm font-semibold text-[#1E293B]">
                  {profile.email}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-[#64748B]">{t("profile.emailVerified")}</dt>
                <dd className="mt-1 text-sm font-semibold text-[#1E293B]">
                  {profile.email_verified ? t("profile.yes") : t("profile.no")}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-[#64748B]">{t("profile.gradeLevel")}</dt>
                <dd className="mt-1 text-sm font-semibold text-[#1E293B]">
                  {learner?.grade_level || t("profile.notSet")}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-[#64748B]">{t("profile.gradeVerification")}</dt>
                <dd className="mt-1 text-sm font-semibold text-[#1E293B]">
                  {verificationLabel}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-[#64748B]">{t("profile.profilesOnAccount")}</dt>
                <dd className="mt-1 text-sm font-semibold text-[#1E293B]">
                  {profilesOnAccount.length > 0
                    ? profilesOnAccount.join(", ")
                    : t("profile.none")}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-[#64748B]">{t("profile.memberSince")}</dt>
                <dd className="mt-1 text-sm font-semibold text-[#1E293B]">
                  {memberSince ?? "—"}
                </dd>
              </div>
            </dl>
          </div>

          {learner ? (
            <form
              onSubmit={handleSave}
              className="rounded-[12px] bg-white border border-[#E2E8F0] p-6 sm:p-8"
            >
              <h2 className="text-lg font-bold text-[#1E293B]">{t("profile.editTitle")}</h2>
              <p className="mt-1 text-sm leading-6 text-[#64748B]">{t("profile.editSubtitle")}</p>
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="profile-first-name" className={labelClass}>{t("profile.firstName")}</label>
                  <input
                    id="profile-first-name"
                    className={inputClass}
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    maxLength={100}
                    disabled={saving}
                    autoComplete="given-name"
                  />
                </div>
                <div>
                  <label htmlFor="profile-last-name" className={labelClass}>{t("profile.lastName")}</label>
                  <input
                    id="profile-last-name"
                    className={inputClass}
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    maxLength={100}
                    disabled={saving}
                    autoComplete="family-name"
                  />
                </div>
                <div>
                  <label htmlFor="profile-grade-level" className={labelClass}>{t("profile.gradeLevel")}</label>
                  <input
                    id="profile-grade-level"
                    className={inputClass}
                    value={gradeLevel}
                    onChange={(e) => setGradeLevel(e.target.value)}
                    maxLength={50}
                    disabled={saving}
                    placeholder={t("profile.gradePlaceholder")}
                  />
                  <p className="mt-1 text-xs text-[#64748B]">{t("profile.gradeNote")}</p>
                </div>
              </div>
              {saveError && (
                <p className="mt-4 rounded-[8px] border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-600">
                  {saveError}
                </p>
              )}
              {saveSuccess && (
                <p className="mt-4 rounded-[8px] border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2 text-sm font-semibold text-[#047857]">
                  {saveSuccess}
                </p>
              )}
              <button
                type="submit"
                disabled={saving}
                className="mt-5 inline-flex items-center gap-2 rounded-[8px] bg-[#FF7A00] px-5 py-2.5 text-sm font-bold text-[#1E293B] transition-colors hover:bg-[#FF8C1A] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? t("profile.saving") : t("profile.saveChanges")}
              </button>
            </form>
          ) : (
            <div className="rounded-[12px] bg-white border border-[#E2E8F0] p-6">
              <p className="text-sm text-[#64748B] leading-relaxed">{t("profile.noLearnerProfile")}</p>
            </div>
          )}

          {learner && <LearnerParentLinkSection />}
        </>
      )}
    </div>
  );
}
