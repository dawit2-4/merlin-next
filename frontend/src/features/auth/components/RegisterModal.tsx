"use client";

import React, { useState } from "react";
import { X, Eye, EyeOff, Loader2, Lock, Mail, Phone, AlertCircle, Check } from "lucide-react";
import { Logo } from "@/components/shared/Logo";
import { authService, User } from "@/features/auth/services/authService";

interface RegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: User) => void;
  onSwitchToLogin?: () => void;
}

export const RegisterModal: React.FC<RegisterModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  onSwitchToLogin,
}) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  // Live password complexity checks matching backend rules
  const hasMinLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  const isPasswordValid = hasMinLength && hasUpper && hasLower && hasDigit && hasSpecial;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!isPasswordValid) {
      setErrorMessage("Please ensure your password meets all complexity requirements.");
      return;
    }

    setLoading(true);
    try {
      await authService.register({
        email,
        password,
        phone_number: phone ? phone : undefined,
      });

      // Automatically log in after registration
      const loginResult = await authService.login({ email, password });
      onSuccess(loginResult.user);
      onClose();
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error ? err.message : "Failed to register. Please try again.";
      const isDuplicate =
        errMsg.toLowerCase().includes("already registered") ||
        errMsg.toLowerCase().includes("already exists") ||
        errMsg.toLowerCase().includes("conflict");
      setErrorMessage(
        isDuplicate
          ? "This email address is already registered. Please sign in to your existing account or use a different email."
          : errMsg
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-md bg-white rounded-3xl border border-slate-100 p-8 sm:p-10 shadow-2xl animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-6 right-6 p-2 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Brand Header */}
        <div className="text-center mb-6 space-y-2">
          <Logo size="md" className="justify-center" />
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight pt-2">
            Create an Account
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 font-normal">
            Join AdadiNEXT and unlock personalized learning
          </p>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="mb-4 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-600" />
            <span className="leading-snug">{errorMessage}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* Email Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="reg-email">
              Email Address
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Mail className="w-4 h-4" />
              </div>
              <input
                id="reg-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                required
                className="w-full pl-10 pr-4 py-2.5 rounded-full border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-brand-orange focus:ring-2 focus:ring-orange-100 transition-all"
              />
            </div>
          </div>

          {/* Optional Phone Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="reg-phone">
              Phone Number <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Phone className="w-4 h-4" />
              </div>
              <input
                id="reg-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 234 567 8900"
                className="w-full pl-10 pr-4 py-2.5 rounded-full border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-brand-orange focus:ring-2 focus:ring-orange-100 transition-all"
              />
            </div>
          </div>

          {/* Password Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="reg-password">
              Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full pl-10 pr-10 py-2.5 rounded-full border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-brand-orange focus:ring-2 focus:ring-orange-100 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {/* Password Complexity Checklist */}
            {password.length > 0 && (
              <div className="mt-2.5 p-2.5 bg-slate-50 rounded-2xl border border-slate-100 text-[11px] space-y-1 text-slate-600">
                <div className="font-semibold text-slate-700">Password requirements:</div>
                <div className="grid grid-cols-2 gap-1 text-[10px]">
                  <div className={`flex items-center gap-1 ${hasMinLength ? "text-emerald-600 font-medium" : "text-slate-400"}`}>
                    <Check className="w-3 h-3" />
                    <span>&ge; 8 characters</span>
                  </div>
                  <div className={`flex items-center gap-1 ${hasUpper ? "text-emerald-600 font-medium" : "text-slate-400"}`}>
                    <Check className="w-3 h-3" />
                    <span>One uppercase</span>
                  </div>
                  <div className={`flex items-center gap-1 ${hasLower ? "text-emerald-600 font-medium" : "text-slate-400"}`}>
                    <Check className="w-3 h-3" />
                    <span>One lowercase</span>
                  </div>
                  <div className={`flex items-center gap-1 ${hasDigit ? "text-emerald-600 font-medium" : "text-slate-400"}`}>
                    <Check className="w-3 h-3" />
                    <span>One digit</span>
                  </div>
                  <div className={`col-span-2 flex items-center gap-1 ${hasSpecial ? "text-emerald-600 font-medium" : "text-slate-400"}`}>
                    <Check className="w-3 h-3" />
                    <span>One special character (!@#$%^&*)</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3 rounded-full bg-brand-orange text-on-primary text-sm font-semibold hover:bg-brand-orange-hover hover:text-on-primary-hover shadow-button hover:shadow-orange-200 transition-all active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Creating account...</span>
              </>
            ) : (
              <span>Create Account</span>
            )}
          </button>
        </form>

        {/* Switch to Login */}
        {onSwitchToLogin && (
          <div className="mt-5 text-center text-xs text-slate-500">
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => {
                onClose();
                onSwitchToLogin();
              }}
              className="font-semibold text-primary-hover hover:underline focus:outline-none"
            >
              Sign In
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
