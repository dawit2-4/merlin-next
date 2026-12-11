"use client";

import React, { useState } from "react";
import Link from "next/link";
import { FlowStepper } from "@/components/ui/FlowStepper";
import { User, Phone, Lock, Eye, EyeOff, ArrowRight, AlertCircle, Check } from "lucide-react";
import { authService, RegisterPayload } from "@/features/auth/services/authService";
import { FlowModalWrapper } from "@/components/ui/FlowModalWrapper";
import { Logo } from "@/components/shared/Logo";

interface CreateAccountScreenProps {
  onSuccess?: (accountData: RegisterPayload & { userId?: string }) => void;
  onNavigateLogin?: () => void;
  onClose?: () => void;
}

export const CreateAccountScreen: React.FC<CreateAccountScreenProps> = ({
  onSuccess,
  onNavigateLogin,
  onClose,
}) => {
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Validation indicators
  const hasMinLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  const passwordsMatch = password && password === confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email) {
      setError("Email address is required.");
      return;
    }

    if (!hasMinLength || !hasUpper || !hasLower || !hasDigit || !hasSpecial) {
      setError(
        "Password must be at least 8 characters and include uppercase, lowercase, number, and special character (e.g. Adadi@2026!)."
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const payload: RegisterPayload = {
        email: email.trim().toLowerCase(),
        password,
        phone_number: phoneNumber.trim() || undefined,
      };

      // Call backend API
      let registeredUser;
      try {
        registeredUser = await authService.register(payload);
      } catch (err: unknown) {
        const errMsg = err instanceof Error ? err.message : "Failed to register";
        const isDuplicate =
          errMsg.toLowerCase().includes("already registered") ||
          errMsg.toLowerCase().includes("already exists") ||
          errMsg.toLowerCase().includes("conflict");

        if (isDuplicate) {
          setError(
            "This email address is already registered. Please sign in to your existing account or use a different email."
          );
        } else {
          setError(errMsg || "Unable to create account. Please try again.");
        }
        setLoading(false);
        return;
      }

      // Auto login to establish token
      try {
        await authService.login({
          email: payload.email,
          password: payload.password,
        });
      } catch {
        // silent if already logged in or requires verification
      }

      // Save email for verification screen
      if (typeof window !== "undefined") {
        localStorage.setItem("adadinext_pending_email", payload.email);
        localStorage.setItem("adadinext_step_1_completed", "true");
        if (phoneNumber) {
          localStorage.setItem("adadinext_pending_phone", phoneNumber);
        }
      }

      if (onSuccess) {
        onSuccess({ ...payload, userId: registeredUser?.id });
      } else {
        const searchParams =
          typeof window !== "undefined"
            ? new URLSearchParams(window.location.search)
            : null;
        const redirectParam = searchParams?.get("redirect");
        const redirectSuffix = redirectParam
          ? `&redirect=${encodeURIComponent(redirectParam)}`
          : "";
        // Direct navigation to email verification step (Account -> Verify -> Profile -> Dashboard)
        window.location.href = `/verify-email?email=${encodeURIComponent(payload.email)}${redirectSuffix}`;
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Unable to create account. Please try again.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <FlowModalWrapper onClose={onClose} closeHref="/">
      <div className="w-full max-w-[420px] bg-white rounded-[32px] shadow-2xl overflow-hidden border border-slate-200/80 flex flex-col min-h-[720px] p-6 sm:p-8">
        {/* Top Header Logo */}
        <div className="text-center pt-2">
          <Logo size="md" className="mx-auto" />
        </div>

        {/* Stepper */}
        <FlowStepper currentStep="account" completedSteps={[]} />

        {/* Headline */}
        <div className="mt-2 mb-6">
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Create Your Account
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Enter your basic information to get started.
          </p>
        </div>

        {/* Error message */}
        {error && (
          <div className="mb-4 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1">{error}</div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 flex-1 flex flex-col justify-between">
          <div className="space-y-4">
            {/* Email Address */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Email address <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6000]/20 focus:border-[#FF6000] transition-all"
                />
              </div>
            </div>

            {/* Phone Number (Optional) */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Phone number <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Phone className="w-4 h-4" />
                </div>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="+1 234 567 8900"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6000]/20 focus:border-[#FF6000] transition-all"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6000]/20 focus:border-[#FF6000] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
              </div>

              {/* Password complexity helper tags */}
              {password && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <span className={`text-[10px] px-2 py-0.5 rounded-md flex items-center gap-1 ${hasMinLength ? "bg-emerald-50 text-emerald-700 font-medium" : "bg-slate-100 text-slate-500"}`}>
                    {hasMinLength && <Check className="w-3 h-3" />} 8+ chars
                  </span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-md flex items-center gap-1 ${hasUpper && hasLower ? "bg-emerald-50 text-emerald-700 font-medium" : "bg-slate-100 text-slate-500"}`}>
                    {hasUpper && hasLower && <Check className="w-3 h-3" />} Upper &amp; lower
                  </span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-md flex items-center gap-1 ${hasDigit ? "bg-emerald-50 text-emerald-700 font-medium" : "bg-slate-100 text-slate-500"}`}>
                    {hasDigit && <Check className="w-3 h-3" />} 1 number
                  </span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-md flex items-center gap-1 ${hasSpecial ? "bg-emerald-50 text-emerald-700 font-medium" : "bg-slate-100 text-slate-500"}`}>
                    {hasSpecial && <Check className="w-3 h-3" />} 1 symbol (!@#$)
                  </span>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Confirm password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your password"
                  className={`w-full pl-10 pr-10 py-2.5 rounded-xl border bg-white text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 transition-all ${
                    confirmPassword && !passwordsMatch
                      ? "border-red-300 focus:ring-red-200 focus:border-red-500"
                      : "border-slate-200 focus:ring-[#FF6000]/20 focus:border-[#FF6000]"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showConfirmPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Action Button & Sign In Link */}
          <div className="pt-6 space-y-4">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-6 rounded-2xl bg-primary hover:bg-primary-hover disabled:bg-orange-300 text-on-primary font-semibold text-sm shadow-button hover:shadow-orange-400/40 transition-all flex items-center justify-center gap-2 active:scale-[0.99] cursor-pointer"
            >
              <span>{loading ? "Creating Account..." : "Sign Up"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="text-center text-xs text-slate-500">
              Already have an account?{" "}
              {onNavigateLogin ? (
                <button
                  type="button"
                  onClick={onNavigateLogin}
                  className="text-primary-hover font-semibold hover:underline"
                >
                  Sign in
                </button>
              ) : (
                <Link href="/login" className="text-primary-hover font-semibold hover:underline">
                  Sign in
                </Link>
              )}
            </div>
          </div>
        </form>
      </div>
    </FlowModalWrapper>
  );
};
