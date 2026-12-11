"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/store/AuthContext";
import { authService } from "@/features/auth/services/authService";
import type { User } from "@/types/auth";
import { ROUTES } from "@/constants/routes";

/**
 * Read-only My Profile (Priority 2, P2.1).
 *
 * Data comes only from the existing GET /auth/users/:id call
 * (authService.getUser) — the same call StudentDashboardScreen
 * already uses for the learner profile, and the only profile data the
 * app already fetches. There is no profile-editing endpoint surfaced
 * in the frontend, so there is no edit UI here; the page says so
 * plainly instead of implying editing exists. Nothing is invented:
 * only fields present on the fetched User object are shown.
 */
export default function StudentProfilePage() {
  const { isAuthenticated, activeRole } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
      .then((u) => setProfile(u))
      .catch((err) => {
        setError(
          err instanceof Error ? err.message : "Failed to load profile",
        );
      })
      .finally(() => setLoading(false));
  }, [isAuthenticated, activeRole, router]);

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
  if (learner) profilesOnAccount.push("Learner");
  if (profile?.educator_profile) profilesOnAccount.push("Educator");
  if (profile?.parent_profile) profilesOnAccount.push("Parent");
  if (profile?.institution_representative_profile)
    profilesOnAccount.push("Institution representative");

  const verificationLabel =
    learner?.verification_status ||
    (learner?.grade_level_verified ? "approved" : "pending");

  const memberSince = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;

  return (
    <div className="space-y-6 sm:space-y-7">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            My Profile
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Your account and learner details
          </p>
        </div>
        <Link
          href={ROUTES.DASHBOARD_STUDENT}
          className="text-xs sm:text-sm font-bold text-[#C2410C] hover:text-[#C2410C]"
        >
          &larr; Back to Overview
        </Link>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="animate-pulse h-8 w-32 rounded-full bg-slate-200" />
        </div>
      ) : error || !profile ? (
        <div className="rounded-[12px] bg-white border border-[#E2E8F0] p-6 text-sm text-slate-600">
          Could not load your profile{error ? `: ${error}` : "."}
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
                  {fullName ?? "Learner"}
                </h2>
                <p className="text-sm text-[#64748B]">{profile.email}</p>
              </div>
            </div>

            <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 border-t border-[#E2E8F0] pt-6">
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
                  Email
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#1E293B]">
                  {profile.email}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
                  Email verified
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#1E293B]">
                  {profile.email_verified ? "Yes" : "No"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
                  Grade level
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#1E293B]">
                  {learner?.grade_level || "Not set"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
                  Grade verification
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#1E293B]">
                  {verificationLabel}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
                  Profiles on this account
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#1E293B]">
                  {profilesOnAccount.length > 0
                    ? profilesOnAccount.join(", ")
                    : "None"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
                  Member since
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#1E293B]">
                  {memberSince ?? "—"}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-[12px] bg-white border border-[#E2E8F0] p-6">
            <p className="text-sm text-[#64748B] leading-relaxed">
              Profile editing is not available yet — this page is read-only.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
