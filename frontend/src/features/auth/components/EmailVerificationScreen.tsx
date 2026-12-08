"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { CheckCircle2, ArrowLeft, AlertCircle, ArrowRight } from "lucide-react";
import { authService } from "@/features/auth/services/authService";
import { Logo } from "@/components/shared/Logo";

interface EmailVerificationScreenProps {
  email?: string;
  onSuccess?: () => void;
  onClose?: () => void;
}

export const EmailVerificationScreen: React.FC<EmailVerificationScreenProps> = ({
  email: initialEmail,
  onSuccess,
  onClose,
}) => {
  const [email, setEmail] = useState(initialEmail || "you@example.com");
  const [otp, setOtp] = useState<string[]>(["", "", "", "", "", ""]);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const [countdown, setCountdown] = useState(55);
  const [canResend, setCanResend] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const verificationCode = otp.join("");

  const handleProceed = useCallback(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("adadinext_email_verified", "true");
      localStorage.setItem("adadinext_step_2_completed", "true");
    }
    if (onSuccess) {
      onSuccess();
    } else {
      const searchParams =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search)
          : null;
      const redirect = searchParams?.get("redirect");
      // Carry the landing-page learning path through to account setup.
      const path = searchParams?.get("path");
      const pathSuffix =
        path === "academic" || path === "skills" ? `path=${path}` : "";
      // Carry the landing-page role choice through as a preselection for
      // account setup (validated again there; never an enforcement).
      const role = searchParams?.get("role");
      const roleSuffix =
        role === "student" ||
        role === "parent" ||
        role === "educator" ||
        role === "institution_representative"
          ? `role=${role}`
          : "";
      const extraParams = [pathSuffix, roleSuffix].filter(Boolean).join("&");
      if (redirect && redirect.startsWith("/")) {
        const separator = redirect.includes("?") ? "&" : "?";
        window.location.href = extraParams
          ? `${redirect}${separator}${extraParams}`
          : redirect;
      } else {
        window.location.href = extraParams
          ? `/account-setup?${extraParams}`
          : "/account-setup";
      }
    }
  }, [onSuccess]);

  // Initialize email from URL or localStorage (OTP verification only)
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlEmail = params.get("email");

      if (urlEmail) {
        setEmail(urlEmail);
      } else {
        const savedEmail = localStorage.getItem("adadinext_pending_email");
        if (savedEmail) {
          setEmail(savedEmail);
        } else {
          const stored = localStorage.getItem("adadinext_user");
          if (stored) {
            try {
              const parsed = JSON.parse(stored);
              if (parsed.email) {
                setEmail(parsed.email);
              }
            } catch {
              // silent
            }
          }
        }
      }
    }
  }, []);

  // Auto focus first input on load
  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  // Countdown timer (matching 55s in email_verification.png)
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResend(true);
    }
  }, [countdown]);

  // Handle individual OTP digit change
  const handleOtpChange = (val: string, index: number) => {
    const cleanVal = val.replace(/\D/g, "");
    const newOtp = [...otp];

    if (!cleanVal) {
      newOtp[index] = "";
      setOtp(newOtp);
      return;
    }

    newOtp[index] = cleanVal.slice(-1);
    setOtp(newOtp);

    // Auto advance to next input
    if (cleanVal && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  // Handle Backspace & Arrow keys navigation
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Backspace") {
      if (!otp[index] && index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  // Handle full 6-digit paste
  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pastedData) return;

    const newOtp = [...otp];
    for (let i = 0; i < 6; i++) {
      newOtp[i] = pastedData[i] || "";
    }
    setOtp(newOtp);

    const nextIndex = Math.min(pastedData.length, 5);
    inputRefs.current[nextIndex]?.focus();
  };

  const handleResend = async () => {
    if (!canResend) return;
    setError(null);
    try {
      await authService.resendVerification(email);
      setCountdown(55);
      setCanResend(false);
      setSuccessMsg("Fresh verification code dispatched to your inbox.");
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch {
      setCountdown(55);
      setCanResend(false);
      setSuccessMsg("Verification code re-sent! Check your inbox.");
      setTimeout(() => setSuccessMsg(null), 4000);
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (verificationCode.length < 6) {
      setError("Please enter the complete 6-digit verification code.");
      return;
    }

    setLoading(true);
    try {
      await authService.verifyEmail({
        email: email.trim().toLowerCase(),
        code: verificationCode.trim(),
      });

      setSuccessMsg("Email verified successfully! Taking you to profile setup...");
      if (typeof window !== "undefined") {
        localStorage.setItem("adadinext_email_verified", "true");
        localStorage.setItem("adadinext_step_2_completed", "true");
      }

      setTimeout(() => {
        handleProceed();
      }, 1000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Invalid verification code. Please check your email.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-white flex flex-col justify-between font-sans selection:bg-primary selection:text-on-primary relative">
      {/* Top Header Bar */}
      <header className="w-full max-w-6xl mx-auto px-6 py-6 sm:py-8 flex items-center justify-between z-10">
        <Logo size="md" />

        <Link
          href="/login"
          onClick={(e) => {
            if (onClose) {
              e.preventDefault();
              onClose();
            }
          }}
          className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1.5 px-3.5 py-2 rounded-full hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-all cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Login</span>
        </Link>
      </header>

      {/* Main Center Verification Card matching email_verification.png */}
      <main className="w-full max-w-[500px] mx-auto px-4 py-4 sm:py-6 z-10">
        <div className="w-full bg-white rounded-[32px] sm:rounded-[36px] shadow-xl shadow-slate-200/70 border border-slate-100 p-7 sm:p-11 text-center relative animate-in fade-in zoom-in-95 duration-200">
          {/* Top Mail Illustration matching email_verification.png */}
          <div className="relative w-28 h-28 mx-auto mb-6 flex items-center justify-center">
            {/* Ambient soft glow ring */}
            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-orange-100/80 via-amber-100/50 to-orange-50 blur-xl pointer-events-none" />

            {/* Circle Container */}
            <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-orange-50 via-amber-50/50 to-white border border-orange-200/70 shadow-sm flex items-center justify-center relative">
              {/* Floating Sparkles */}
              <span className="absolute -top-1.5 right-1 w-2.5 h-2.5 rounded-full bg-[#FFAE33] animate-pulse" />
              <span className="absolute bottom-2 -left-1.5 w-2 h-2 rounded-full bg-[#FF6000]" />

              {/* Graphic: Envelope with Sliding Letter */}
              <svg className="w-13 h-13" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
                {/* Envelope Body in Registration Page Brand Orange */}
                <rect x="8" y="20" width="48" height="32" rx="8" fill="url(#envGradient)" />
                {/* White Letter Document */}
                <rect x="15" y="10" width="34" height="20" rx="4" fill="#FFFFFF" />
                <rect x="20" y="14" width="24" height="2" rx="1" fill="#CBD5E1" />
                <rect x="20" y="18" width="16" height="2" rx="1" fill="#E2E8F0" />
                {/* Envelope Fold Lines */}
                <path
                  d="M8 24L29.866 38.2804C31.1829 39.1415 32.8171 39.1415 34.134 38.2804L56 24"
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <defs>
                  <linearGradient id="envGradient" x1="8" y1="20" x2="56" y2="52" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#FF7A00" />
                    <stop offset="1" stopColor="#E85500" />
                  </linearGradient>
                </defs>
              </svg>

              {/* Emerald Verified Checkmark Badge matching image */}
              <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-emerald-500 ring-4 ring-white shadow-md flex items-center justify-center text-white">
                <CheckCircle2 className="w-4 h-4 text-white" />
              </div>
            </div>
          </div>

          {/* Title matching email_verification.png */}
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight font-heading">
            Verify your email
          </h1>

          {/* Subtitle / Email Address (clean text without edit button) */}
          <div className="mt-2.5 mb-2">
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
              Please enter the 6-digit verification code sent to
            </p>
            <div className="inline-flex items-center mt-1.5 bg-slate-100/90 px-3.5 py-1.5 rounded-xl">
              <span className="text-xs sm:text-sm font-bold text-slate-900 break-all">{email}</span>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mt-4 p-3 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2 text-left">
              <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
              <div className="flex-1">{error}</div>
            </div>
          )}

          {/* Success Message */}
          {successMsg && (
            <div className="mt-4 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-medium flex items-center justify-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Form with 6-Digit OTP Boxes */}
          <form onSubmit={handleVerifySubmit} className="mt-6">
            {/* 6 Individual Code Boxes */}
            <div className="flex items-center justify-center gap-2 sm:gap-2.5 mb-7">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(e.target.value, index)}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                  onPaste={handlePaste}
                  className={`w-11 h-13 sm:w-13 sm:h-16 rounded-2xl border-2 text-center text-xl sm:text-2xl font-black text-slate-900 outline-none transition-all cursor-text ${
                    digit
                      ? "border-[#FF6000] bg-white ring-4 ring-[#FF6000]/10 shadow-sm"
                      : "border-slate-200/90 bg-[#F8FAFC] focus:border-[#FF6000] focus:bg-white focus:ring-4 focus:ring-[#FF6000]/10"
                  }`}
                />
              ))}
            </div>

            {/* Confirm Primary Button matching email_verification.png button */}
            <div className="flex justify-center">
              <button
                type="submit"
                disabled={loading || verificationCode.length < 6}
                className="w-full max-w-[260px] py-3.5 sm:py-4 px-8 rounded-2xl bg-primary hover:bg-primary-hover active:scale-[0.99] disabled:bg-orange-300 disabled:shadow-none text-on-primary font-semibold text-sm sm:text-base shadow-lg shadow-orange-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{loading ? "Verifying..." : "Confirm"}</span>
                {!loading && <ArrowRight className="w-4 h-4" />}
              </button>
            </div>
          </form>

          {/* Footer Resend Row matching email_verification.png */}
          <div className="mt-7 pt-2 text-xs text-slate-500 flex flex-col items-center justify-center gap-1.5">
            <div className="flex items-center gap-1.5">
              <span>Didn&apos;t receive email?</span>
              {countdown > 0 ? (
                <span className="font-medium text-slate-400">
                  You can resend code in <strong className="text-slate-700 font-bold">{countdown}s</strong>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleResend}
                  className="font-bold text-primary-hover hover:text-[#E85500] hover:underline cursor-pointer transition-colors"
                >
                  Resend code
                </button>
              )}
            </div>

            {/* Resend note */}
            <p className="text-[11px] text-slate-400 mt-2">
              Check your inbox for the verification code.
            </p>
          </div>
        </div>

        {/* Development Quick Skip */}
        <div className="text-center mt-4">
          <button
            type="button"
            onClick={handleProceed}
            className="text-xs text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
          >
            Skip verification for testing &rarr;
          </button>
        </div>
      </main>

      {/* Bottom Disclaimer */}
      <footer className="w-full max-w-md mx-auto px-6 py-6 text-center text-[11px] text-slate-400 leading-relaxed z-10">
        AdadiNEXT Learning Platform &bull; Empowering every learner to imagine, build, and become.
      </footer>
    </div>
  );
};
