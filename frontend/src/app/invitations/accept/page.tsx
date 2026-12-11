"use client";

import React, { Suspense, useEffect, useState, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  ArrowRight,
  LogOut,
  Mail,
  Loader2,
  ShieldCheck,
  Check,
  Sparkles,
} from "lucide-react";
import { Logo } from "@/components/shared/Logo";
import { authService, User } from "@/features/auth/services/authService";
import {
  institutionService,
  InvitationValidationData,
} from "@/features/institution/services/institutionService";

function AcceptInvitationContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token") || "";

  // State
  const [loading, setLoading] = useState(true);
  const [validationData, setValidationData] =
    useState<InvitationValidationData | null>(null);
  const [sessionUser, setSessionUser] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Action state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [declined, setDeclined] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Load user session
  const checkSession = useCallback(() => {
    const session = authService.getStoredSession();
    if (session.user) {
      setSessionUser(session.user);
      authService
        .getUser(session.user.id)
        .then((u) => setSessionUser(u))
        .catch(() => {});
    } else {
      setSessionUser(null);
    }
  }, []);

  // Validate invitation on mount
  useEffect(() => {
    checkSession();

    if (!token.trim()) {
      setError("No invitation token provided. Please use the link provided in your email.");
      setLoading(false);
      return;
    }

    setLoading(true);
    institutionService
      .validateInvitation(token.trim())
      .then((data) => {
        setValidationData(data);
        if (data.status === "accepted") {
          setAccepted(true);
        }
      })
      .catch((err: unknown) => {
        const msg =
          err instanceof Error
            ? err.message
            : "Failed to validate invitation link. It may be invalid or expired.";
        setError(msg);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [token, checkSession]);

  const handleAccept = async () => {
    if (!token) return;
    setIsSubmitting(true);
    setActionError(null);

    try {
      await institutionService.acceptInvitation(token);
      setAccepted(true);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to accept invitation. Please try again.";
      setActionError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDecline = async () => {
    if (!token) return;
    const confirmed = window.confirm(
      "Are you sure you want to decline this invitation? You will not be added to this institution."
    );
    if (!confirmed) return;

    setIsSubmitting(true);
    setActionError(null);

    try {
      await institutionService.declineInvitation(token);
      setDeclined(true);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to decline invitation. Please try again.";
      setActionError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogoutAndSwitch = () => {
    authService.logout();
    const currentUrl = `/invitations/accept?token=${encodeURIComponent(token)}`;
    router.push(`/login?redirect=${encodeURIComponent(currentUrl)}`);
  };

  const isExpired =
    validationData &&
    (validationData.status === "expired" ||
      (validationData.expires_at &&
        new Date(validationData.expires_at) < new Date()));

  const isRevoked = validationData?.status === "revoked";

  const isEmailMismatch =
    Boolean(sessionUser?.email) &&
    Boolean(validationData?.email) &&
    sessionUser!.email.toLowerCase().trim() !==
      validationData!.email.toLowerCase().trim();

  const formattedExpiry = validationData?.expires_at
    ? new Date(validationData.expires_at).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  return (
    <div className="min-h-screen w-full flex flex-col justify-between bg-gradient-to-b from-slate-50 via-white to-orange-50/30 selection:bg-primary selection:text-on-primary font-sans text-slate-800">
      {/* Header */}
      <header className="w-full px-6 py-6 sm:px-12 flex items-center justify-between border-b border-slate-200/60 bg-white/80 backdrop-blur-md sticky top-0 z-20">
        <Logo size="md" />
        {sessionUser && (
          <div className="flex items-center gap-3 text-xs">
            <span className="text-slate-500 hidden sm:inline">Signed in as</span>
            <span className="font-semibold text-slate-800 px-2.5 py-1 rounded-full bg-slate-100">
              {sessionUser.email}
            </span>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 md:p-8">
        <div className="w-full max-w-lg">
          {/* 1. Loading State */}
          {loading && (
            <div className="bg-white rounded-3xl p-10 border border-slate-200/80 shadow-card text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-orange-50 border border-orange-200 flex items-center justify-center text-primary-hover animate-pulse">
                <Loader2 className="w-7 h-7 animate-spin" />
              </div>
              <h2 className="font-heading font-bold text-xl text-slate-900">
                Verifying Invitation Link
              </h2>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Please wait while we validate your invitation token and retrieve the institution details...
              </p>
            </div>
          )}

          {/* 2. Error / Invalid Link */}
          {!loading && error && (
            <div className="bg-white rounded-3xl p-8 sm:p-10 border border-rose-200 shadow-card text-center space-y-5">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
                <XCircle className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h2 className="font-heading font-extrabold text-xl text-slate-900">
                  Invalid Invitation
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed max-w-md mx-auto">
                  {error}
                </p>
              </div>
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link
                  href="/"
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-xs transition-colors"
                >
                  Return to Home
                </Link>
                <Link
                  href="/login"
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover hover:text-on-primary-hover text-on-primary text-xs font-semibold shadow-button transition-all"
                >
                  Sign In to AdadiNext
                </Link>
              </div>
            </div>
          )}

          {/* 3. Expired Invitation */}
          {!loading && !error && isExpired && (
            <div className="bg-white rounded-3xl p-8 sm:p-10 border border-amber-200 shadow-card text-center space-y-5">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
                <Clock className="w-7 h-7" />
              </div>
              <div className="space-y-2">
                <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 uppercase tracking-wider">
                  Invitation Expired
                </span>
                <h2 className="font-heading font-extrabold text-2xl text-slate-900 mt-2">
                  This Link Has Expired
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed max-w-md mx-auto">
                  The invitation to join{" "}
                  <strong className="text-slate-800">
                    {validationData?.institution_name}
                  </strong>{" "}
                  expired on {formattedExpiry}. For security reasons, invitations must be accepted before expiration.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/70 text-left text-xs text-amber-900 space-y-1">
                <p className="font-semibold">What can you do?</p>
                <p className="text-amber-800">
                  Please contact the administrator at{" "}
                  <span className="font-medium">{validationData?.institution_name}</span>{" "}
                  to resend a fresh invitation to your email.
                </p>
              </div>
              <div className="pt-2">
                <Link
                  href="/"
                  className="inline-flex px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-all shadow-xs"
                >
                  Return to Homepage
                </Link>
              </div>
            </div>
          )}

          {/* 4. Revoked Invitation */}
          {!loading && !error && !isExpired && isRevoked && (
            <div className="bg-white rounded-3xl p-8 sm:p-10 border border-slate-200 shadow-card text-center space-y-5">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600">
                <XCircle className="w-7 h-7" />
              </div>
              <div className="space-y-2">
                <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 uppercase tracking-wider">
                  Invitation Revoked
                </span>
                <h2 className="font-heading font-extrabold text-2xl text-slate-900 mt-2">
                  Invitation Withdrawn
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed max-w-md mx-auto">
                  This invitation to join{" "}
                  <strong className="text-slate-800">
                    {validationData?.institution_name}
                  </strong>{" "}
                  was revoked by the institution administrator and is no longer usable.
                </p>
              </div>
              <div className="pt-2">
                <Link
                  href="/"
                  className="inline-flex px-6 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-xs transition-colors"
                >
                  Return to Homepage
                </Link>
              </div>
            </div>
          )}

          {/* 5. Declined Confirmation */}
          {!loading && !error && declined && (
            <div className="bg-white rounded-3xl p-8 sm:p-10 border border-slate-200 shadow-card text-center space-y-5">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600">
                <Check className="w-7 h-7" />
              </div>
              <div className="space-y-2">
                <h2 className="font-heading font-extrabold text-2xl text-slate-900">
                  Invitation Declined
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed max-w-md mx-auto">
                  You have declined the invitation to join{" "}
                  <strong className="text-slate-800">
                    {validationData?.institution_name}
                  </strong>
                  . No membership was created.
                </p>
              </div>
              <div className="pt-2">
                <Link
                  href="/"
                  className="inline-flex px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-all shadow-xs"
                >
                  Return to Homepage
                </Link>
              </div>
            </div>
          )}

          {/* 6. Accepted Success State */}
          {!loading && !error && accepted && (
            <div className="bg-white rounded-3xl p-8 sm:p-10 border border-emerald-200 shadow-card text-center space-y-5 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-100/40 rounded-full blur-2xl pointer-events-none" />
              <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shadow-xs">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Membership Activated</span>
                </div>
                <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-slate-900">
                  Welcome to {validationData?.institution_name}!
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
                  You are now an active educator member with the role of{" "}
                  <strong className="text-slate-800">
                    {validationData?.role_name || "Institution Educator"}
                  </strong>
                  . You can now access institution curriculum, courses, and learner rosters.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-left space-y-2 text-xs">
                <div className="flex items-center justify-between text-slate-600">
                  <span>Institution</span>
                  <span className="font-semibold text-slate-900">
                    {validationData?.institution_name}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-600">
                  <span>Assigned Role</span>
                  <span className="font-semibold text-primary-hover">
                    {validationData?.role_name || "Institution Educator"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-600">
                  <span>Membership Type</span>
                  <span className="font-semibold text-slate-900 capitalize">
                    {validationData?.membership_type || "Employee"}
                  </span>
                </div>
              </div>

              <div className="pt-2">
                <Link
                  href="/dashboard/educator"
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-brand-orange hover:bg-brand-orange-hover hover:text-on-primary-hover text-on-primary text-sm font-bold shadow-button transition-all cursor-pointer"
                >
                  <span>Go to Educator Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          )}

          {/* 7. Active Pending Invitation */}
          {!loading &&
            !error &&
            !isExpired &&
            !isRevoked &&
            !declined &&
            !accepted &&
            validationData && (
              <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/80 shadow-card space-y-6">
                {/* Institution Banner */}
                <div className="flex items-center gap-4 pb-6 border-b border-slate-100">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center text-on-primary shadow-xs flex-shrink-0">
                    <Building2 className="w-7 h-7" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-primary-hover uppercase tracking-wider">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Educator Invitation
                    </span>
                    <h1 className="font-heading font-extrabold text-xl sm:text-2xl text-slate-900 truncate">
                      {validationData.institution_name}
                    </h1>
                  </div>
                </div>

                {/* Subtitle */}
                <div className="space-y-1">
                  <p className="text-xs text-slate-500">
                    You have been invited to join this institution as an educator on AdadiNext.
                  </p>
                </div>

                {/* Details Card */}
                <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Invited Email</span>
                    <span className="font-semibold text-slate-800">
                      {validationData.email}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Institution Role</span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md font-bold bg-orange-100 text-orange-800 text-[11px]">
                      {validationData.role_name}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Membership Type</span>
                    <span className="font-medium text-slate-700 capitalize">
                      {validationData.membership_type}
                    </span>
                  </div>
                  {formattedExpiry && (
                    <div className="flex items-center justify-between text-slate-500">
                      <span>Expires</span>
                      <span className="font-medium text-slate-600">
                        {formattedExpiry}
                      </span>
                    </div>
                  )}
                </div>

                {/* SCENARIO 1: NOT AUTHENTICATED */}
                {!sessionUser && (
                  <div className="space-y-4 pt-2">
                    <div className="p-4 rounded-2xl bg-blue-50/80 border border-blue-200/70 text-blue-900 text-xs flex items-start gap-3">
                      <Mail className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                      <div className="leading-relaxed">
                        <p className="font-bold">Authentication Required</p>
                        <p className="text-blue-800 mt-0.5">
                          To accept this invitation, sign in to your existing account or create a new account using{" "}
                          <strong className="text-blue-950 font-semibold">{validationData.email}</strong>.
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <Link
                        href={`/login?redirect=${encodeURIComponent(
                          `/invitations/accept?token=${token}`
                        )}`}
                        className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-brand-orange hover:bg-brand-orange-hover hover:text-on-primary-hover text-on-primary text-xs sm:text-sm font-bold shadow-button transition-all cursor-pointer"
                      >
                        <span>Sign In to Accept</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>

                      <Link
                        href={`/login?tab=signup&redirect=${encodeURIComponent(
                          `/invitations/accept?token=${token}`
                        )}`}
                        className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer"
                      >
                        <span>Create New Account</span>
                      </Link>
                    </div>
                  </div>
                )}

                {/* SCENARIO 2: AUTHENTICATED BUT EMAIL MISMATCH */}
                {sessionUser && isEmailMismatch && (
                  <div className="space-y-4 pt-2">
                    <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-start gap-3">
                      <AlertTriangle className="w-4 h-4 text-rose-600 mt-0.5 flex-shrink-0" />
                      <div className="space-y-1 leading-relaxed">
                        <p className="font-bold">Account Mismatch</p>
                        <p className="text-rose-800">
                          You are currently signed in as{" "}
                          <strong className="text-rose-950 font-semibold">{sessionUser.email}</strong>.
                          However, this invitation was sent exclusively to{" "}
                          <strong className="text-rose-950 font-semibold">{validationData.email}</strong>.
                        </p>
                        <p className="text-[11px] text-rose-700">
                          For security and tenant integrity, only the intended recipient may accept.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleLogoutAndSwitch}
                      className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Switch Account &amp; Sign In as Recipient</span>
                    </button>
                  </div>
                )}

                {/* SCENARIO 3: AUTHENTICATED AND EMAIL MATCHES */}
                {sessionUser && !isEmailMismatch && (
                  <div className="space-y-4 pt-2">
                    {actionError && (
                      <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                        <XCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                        <span>{actionError}</span>
                      </div>
                    )}

                    <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/70 text-emerald-900 text-xs flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      <span>
                        Verified recipient account: <strong>{sessionUser.email}</strong>
                      </span>
                    </div>

                    <div className="space-y-2.5 pt-1">
                      <button
                        type="button"
                        onClick={handleAccept}
                        disabled={isSubmitting}
                        className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-brand-orange hover:bg-brand-orange-hover hover:text-on-primary-hover text-on-primary text-xs sm:text-sm font-bold shadow-button transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Joining Institution...</span>
                          </>
                        ) : (
                          <>
                            <Check className="w-4 h-4" />
                            <span>Accept Invitation</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handleDecline}
                        disabled={isSubmitting}
                        className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        <span>Decline Invitation</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full py-6 px-6 text-center text-xs text-slate-400 border-t border-slate-200/60 bg-white/50">
        <p>&copy; {new Date().getFullYear()} AdadiNext. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default function AcceptInvitationPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
          <div className="w-10 h-10 border-4 border-brand-orange border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <AcceptInvitationContent />
    </Suspense>
  );
}
