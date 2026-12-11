"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Mail, Lock, Eye, EyeOff, CheckCircle2, AlertCircle, ArrowLeft, Phone } from "lucide-react";
import { authService, LoginPayload, RegisterPayload, LoginResult } from "@/features/auth/services/authService";
import { institutionService } from "@/features/institution/services/institutionService";
import { apiRequest } from "@/lib/api";
import { Logo } from "@/components/shared/Logo";

/**
 * The learning path chosen on the landing page (`?path=academic|skills`).
 * It is carried through register -> verify-email -> account-setup so the
 * onboarding flow knows which path the learner picked. Only the two known
 * values are forwarded; anything else is dropped.
 *
 * NOTE (Phase 1): the landing no longer writes this — the path-choice
 * section was replaced by pillar exploration cards and nothing stores
 * `adadinext_selected_path` anymore. This forwarding is kept as-is
 * (harmless) so an old `?path=` link still flows through unchanged.
 */
function getLearningPathSuffix(): string {
  if (typeof window === "undefined") return "";
  const path = new URLSearchParams(window.location.search).get("path");
  return path === "academic" || path === "skills" ? `&path=${path}` : "";
}

/**
 * The role chosen on the landing page (`?role=student|parent|educator|
 * institution_representative`). It is carried through register ->
 * verify-email -> account-setup so `FinishAccountSetupScreen` can use it
 * as an initial preselection only. Only the known values are forwarded;
 * anything else is dropped. The screen itself validates the value again
 * and the user can still change the role — this is never an enforcement.
 */
function getRoleSuffix(): string {
  if (typeof window === "undefined") return "";
  const role = new URLSearchParams(window.location.search).get("role");
  return role === "student" ||
    role === "parent" ||
    role === "educator" ||
    role === "institution_representative"
    ? `&role=${role}`
    : "";
}

interface LoginScreenProps {
  initialTab?: "signin" | "signup";
  onSuccess?: () => void;
  onNavigateRegister?: () => void;
  onClose?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  initialTab = "signin",
  onSuccess,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<"signin" | "signup">(initialTab);
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lockoutSecondsRemaining, setLockoutSecondsRemaining] = useState<number>(0);
  const [lockedEmail, setLockedEmail] = useState<string>("");

  const cleanCurrentEmail = email.trim().toLowerCase();
  const isLockedOut = Boolean(
    lockoutSecondsRemaining > 0 &&
    lockedEmail &&
    cleanCurrentEmail === lockedEmail.toLowerCase()
  );

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const passwordsMatch = Boolean(password && confirmPassword && password === confirmPassword);

  const hasMinLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const storedLock = localStorage.getItem("adadinext_lockout_until");
      const storedEmail = localStorage.getItem("adadinext_locked_email");
      if (storedLock) {
        const lockUntilMs = parseInt(storedLock, 10);
        const remaining = Math.ceil((lockUntilMs - Date.now()) / 1000);
        if (remaining > 0) {
          setLockoutSecondsRemaining(remaining);
          if (storedEmail) {
            setLockedEmail(storedEmail);
          }
        } else {
          localStorage.removeItem("adadinext_lockout_until");
          localStorage.removeItem("adadinext_locked_email");
        }
      }
    }
  }, []);

  // Listen to cross-tab storage changes (e.g. admin unlocks account)
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (
        e.key === "adadinext_unlocked_at" ||
        e.key === "adadinext_lockout_until" ||
        e.key === "adadinext_locked_email"
      ) {
        if (!localStorage.getItem("adadinext_lockout_until")) {
          setLockoutSecondsRemaining(0);
          setLockedEmail("");
          setError(null);
        }
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  // Poll server while locked to immediately detect admin resets
  useEffect(() => {
    if (!isLockedOut || !lockedEmail) return;

    const checkLockStatus = async () => {
      try {
        const res = await authService.checkLockoutStatus(lockedEmail);
        if (res && res.locked === false) {
          setLockoutSecondsRemaining(0);
          setLockedEmail("");
          setError(null);
          if (typeof window !== "undefined") {
            localStorage.removeItem("adadinext_lockout_until");
            localStorage.removeItem("adadinext_locked_email");
          }
        }
      } catch {
        // Ignore network polling errors
      }
    };

    const interval = setInterval(checkLockStatus, 2000);
    return () => clearInterval(interval);
  }, [isLockedOut, lockedEmail]);

  useEffect(() => {
    if (lockoutSecondsRemaining <= 0) return;

    const timer = setInterval(() => {
      setLockoutSecondsRemaining((prev) => {
        if (prev <= 1) {
          if (typeof window !== "undefined") {
            localStorage.removeItem("adadinext_lockout_until");
            localStorage.removeItem("adadinext_locked_email");
          }
          setLockedEmail("");
          setError(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [lockoutSecondsRemaining]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      if (tabParam === "signup" || tabParam === "register") {
        setActiveTab("signup");
      } else if (tabParam === "signin" || tabParam === "login") {
        setActiveTab("signin");
      }

      const rememberedPref = localStorage.getItem("adadinext_remember_me");
      const rememberedEmail = localStorage.getItem("adadinext_remembered_email");

      // Auto-prefill remembered email if saved
      if (rememberedEmail && rememberedEmail.trim()) {
        setEmail(rememberedEmail.trim().toLowerCase());
        setRememberMe(true);
        localStorage.setItem("adadinext_remember_me", "true");
      } else if (rememberedPref === "false") {
        setRememberMe(false);
      } else {
        setRememberMe(true);
      }

      const emailParam = params.get("email");
      if (emailParam) {
        setEmail(emailParam.trim().toLowerCase());
      }
    }
  }, []);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const handleTabChange = (tab: "signin" | "signup") => {
    setActiveTab(tab);
    setError(null);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tab);
      window.history.replaceState({}, "", url.toString());

      if (tab === "signin") {
        const rememberedEmail = localStorage.getItem("adadinext_remembered_email");
        if (rememberedEmail && !email.trim()) {
          setEmail(rememberedEmail.trim().toLowerCase());
          setRememberMe(true);
        }
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim().toLowerCase();

    if (activeTab === "signin" && isLockedOut) {
      setError("Too many failed login attempts. Please come back after 5 minutes.");
      return;
    }

    if (!cleanEmail || !password) {
      setError("Email and password are required.");
      return;
    }

    if (activeTab === "signup") {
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
      if (!agreeTerms) {
        setError("Please agree to the Terms of Service and Privacy Policy.");
        return;
      }
    }

    setLoading(true);
    try {
      if (typeof window !== "undefined") {
        // Clear previous user's cached profile keys to prevent cross-account data leaks
        localStorage.removeItem("adadinext_has_student_profile");
        localStorage.removeItem("adadinext_has_parent_profile");
        localStorage.removeItem("adadinext_has_educator_profile");
        localStorage.removeItem("adadinext_educator_name");
        localStorage.removeItem("adadinext_parent_name");
        localStorage.removeItem("adadinext_student_name");
        localStorage.removeItem("adadinext_student_grade");
        localStorage.removeItem("adadinext_created_profiles");
        localStorage.removeItem("adadinext_profile_completed");
        localStorage.removeItem("adadinext_selected_role");
      }

      if (activeTab === "signup") {
        const payload: RegisterPayload = {
          email: cleanEmail,
          password,
          phone_number: phoneNumber.trim() || undefined,
        };

        try {
          await authService.register(payload);
          try {
            await authService.login({
              email: payload.email,
              password: payload.password,
            });
          } catch {
            // silent if unverified login
          }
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

        const redirectParam = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("redirect") : null;
        const redirectSuffix = redirectParam ? `&redirect=${encodeURIComponent(redirectParam)}` : "";
        const pathSuffix = getLearningPathSuffix();
        const roleSuffix = getRoleSuffix();
        if (typeof window !== "undefined") {
          localStorage.setItem("adadinext_pending_email", cleanEmail);
        }
        if (onSuccess) {
          onSuccess();
        } else {
          window.location.href = `/verify-email?email=${encodeURIComponent(cleanEmail)}${redirectSuffix}${pathSuffix}${roleSuffix}`;
        }
        return;
      }

      // =========================================================================
      // SIGN IN: Strictly check credentials with backend before any progression
      // =========================================================================
      const payload: LoginPayload = {
        email: cleanEmail,
        password,
      };

      let loginRes: LoginResult;
      try {
        loginRes = await authService.login(payload);
        if (typeof window !== "undefined") {
          localStorage.removeItem("adadinext_lockout_until");
          localStorage.removeItem("adadinext_locked_email");
          if (rememberMe) {
            localStorage.setItem("adadinext_remember_me", "true");
            localStorage.setItem("adadinext_remembered_email", cleanEmail);
          } else {
            localStorage.setItem("adadinext_remember_me", "false");
            localStorage.removeItem("adadinext_remembered_email");
          }
        }
        setLockoutSecondsRemaining(0);
        setLockedEmail("");
      } catch (err: unknown) {
        const errMsg = err instanceof Error ? err.message : "";
        const isLockout =
          errMsg.toLowerCase().includes("locked") ||
          errMsg.toLowerCase().includes("too many") ||
          errMsg.toLowerCase().includes("come back") ||
          errMsg.toLowerCase().includes("5 minutes") ||
          (err as { status?: number })?.status === 429;

        if (isLockout) {
          const lockSeconds = 5 * 60;
          setLockoutSecondsRemaining(lockSeconds);
          setLockedEmail(cleanEmail);
          if (typeof window !== "undefined") {
            localStorage.setItem("adadinext_lockout_until", String(Date.now() + lockSeconds * 1000));
            localStorage.setItem("adadinext_locked_email", cleanEmail);
          }
          setError("Too many failed login attempts. Account is locked. Please contact an administrator or wait for lockout cooldown.");
        } else {
          setError("Invalid email or password. Please verify your credentials and try again.");
        }
        setLoading(false);
        return;
      }

      // If user exists and password is correct, check if their email is verified
      if (!loginRes.user.email_verified) {
        const redirectParam = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("redirect") : null;
        const redirectSuffix = redirectParam ? `&redirect=${encodeURIComponent(redirectParam)}` : "";
        const pathSuffix = getLearningPathSuffix();
        const roleSuffix = getRoleSuffix();
        if (typeof window !== "undefined") {
          localStorage.setItem("adadinext_pending_email", cleanEmail);
        }
        if (onSuccess) {
          onSuccess();
        } else {
          window.location.href = `/verify-email?email=${encodeURIComponent(cleanEmail)}${redirectSuffix}${pathSuffix}${roleSuffix}`;
        }
        return;
      }

      // Determine the appropriate destination for this authenticated user
      const user = loginRes.user;
      const hasLearner = Boolean(user.learner_profile);
      const hasEducator = Boolean(user.educator_profile);
      const hasParent = Boolean(user.parent_profile);
      const hasInstRep = Boolean(
        user.institution_representative_profile ||
        (typeof window !== "undefined" && localStorage.getItem("adadinext_has_institution_profile") === "true")
      );
      const profileCount = (hasLearner ? 1 : 0) + (hasEducator ? 1 : 0) + (hasParent ? 1 : 0) + (hasInstRep ? 1 : 0);

      let targetUrl = "/select-profile";

      if (profileCount === 1) {
        if (hasLearner) {
          if (typeof window !== "undefined") {
            localStorage.setItem("adadinext_active_role", "student");
            if (user.learner_profile) {
              const fullName = `${user.learner_profile.first_name || ""} ${user.learner_profile.last_name || ""}`.trim();
              if (fullName) {
                localStorage.setItem("adadinext_student_name", fullName);
              }
              if (user.learner_profile.grade_level) {
                localStorage.setItem("adadinext_student_grade", user.learner_profile.grade_level);
              }
            }
          }
          targetUrl = "/dashboard/student";
        } else if (hasEducator) {
          if (typeof window !== "undefined") {
            localStorage.setItem("adadinext_active_role", "educator");
            if (user.educator_profile?.display_name) {
              localStorage.setItem("adadinext_educator_name", user.educator_profile.display_name);
            }
          }
          targetUrl = "/dashboard/educator";
        } else if (hasParent) {
          if (typeof window !== "undefined") {
            localStorage.setItem("adadinext_active_role", "parent");
          }
          targetUrl = "/dashboard/parent";
        } else if (hasInstRep) {
          if (typeof window !== "undefined") {
            localStorage.setItem("adadinext_active_role", "institution");
          }
          targetUrl = "/dashboard/institution";
        }
      } else if (profileCount > 1) {
        // Multi-profile user: route to profile selection screen so they can choose
        targetUrl = "/select-profile";
      } else {
        // User has no profiles created yet. Check if they have an institution or are an administrator
        try {
          const inst = await institutionService.getMyInstitution();
          if (inst?.id) {
            if (typeof window !== "undefined") {
              localStorage.setItem("adadinext_active_role", "institution");
              localStorage.setItem("adadinext_has_institution_profile", "true");
            }
            targetUrl = "/dashboard/institution";
          }
        } catch {
          // No institution
        }

        if (targetUrl === "/select-profile") {
          try {
            const adminCheck = await apiRequest<{ is_admin: boolean }>("/admin/me", {
              headers: {
                Authorization: `Bearer ${loginRes.access_token}`,
              },
            });
            if (adminCheck.data?.is_admin) {
              if (typeof window !== "undefined") {
                localStorage.setItem("adadinext_admin_token", loginRes.access_token);
              }
              targetUrl = "/admin";
            } else {
              targetUrl = "/select-profile";
            }
          } catch {
            targetUrl = "/select-profile";
          }
        }
      }

      if (typeof window !== "undefined") {
        const searchParams = new URLSearchParams(window.location.search);
        const redirectParam = searchParams.get("redirect");
        if (redirectParam && redirectParam.startsWith("/")) {
          targetUrl = redirectParam;
        }
      }

      if (onSuccess) {
        onSuccess();
      } else {
        window.location.href = targetUrl;
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : activeTab === "signup"
          ? "Failed to create account. Please try again."
          : "Invalid email or password. Please verify credentials.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-white overflow-x-hidden font-sans selection:bg-primary selection:text-on-primary">
      {/* Left Column: Form & Actions (Takes 50% on desktop, full viewport width on mobile) */}
      <div className="w-full lg:w-1/2 min-h-screen flex flex-col justify-between p-6 sm:p-10 lg:p-14 xl:p-20 bg-white z-10">
        {/* Top Header: Brand Logo & Back Link */}
        <div className="flex items-center justify-between w-full">
          <Logo size="md" />

          <Link
            href="/"
            onClick={(e) => {
              if (onClose) {
                e.preventDefault();
                onClose();
              }
            }}
            className="text-xs font-semibold text-slate-400 hover:text-slate-700 flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-slate-100 transition-all cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Home</span>
          </Link>
        </div>

        {/* Center: Main Form Container */}
        <div className="w-full max-w-[400px] mx-auto py-8 sm:py-12">
          {/* Headline & Subtitle */}
          <div className="text-center mb-7">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-heading">
              {activeTab === "signin" ? "Welcome Back!" : "Create an Account"}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-2 font-normal">
              {activeTab === "signin"
                ? "Welcome Back , Please enter Your details."
                : "Sign up to start your personalized learning journey."}
            </p>
          </div>

          {/* Tab Switcher: Sign In | Signup */}
          <div className="bg-[#F1F4F9] p-1.5 rounded-2xl flex max-w-[320px] mx-auto mb-7">
            <button
              type="button"
              onClick={() => handleTabChange("signin")}
              className={`flex-1 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                activeTab === "signin"
                  ? "bg-primary text-on-primary shadow-md shadow-orange-500/20"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => handleTabChange("signup")}
              className={`flex-1 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                activeTab === "signup"
                  ? "bg-primary text-on-primary shadow-md shadow-orange-500/20"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Signup
            </button>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-5 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
              <div className="flex-1">{error}</div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5 sm:space-y-4">
            {/* Email Address Input Container */}
            <div className="rounded-2xl border border-slate-200/90 bg-white px-4 py-3 flex items-center gap-3.5 focus-within:border-[#FF6000] focus-within:ring-4 focus-within:ring-[#FF6000]/10 transition-all">
              <div className="w-5 h-5 flex items-center justify-center text-slate-400 flex-shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <label htmlFor="signin-email" className="block text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wide">
                  Email Address
                </label>
                <input
                  id="signin-email"
                  name="email"
                  autoComplete="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    const val = e.target.value;
                    setEmail(val);
                    if (rememberMe && val.trim()) {
                      localStorage.setItem("adadinext_remembered_email", val.trim().toLowerCase());
                    }
                  }}
                  onBlur={() => {
                    if (rememberMe && email.trim()) {
                      localStorage.setItem("adadinext_remembered_email", email.trim().toLowerCase());
                    }
                  }}
                  placeholder="you@example.com"
                  className="w-full text-xs sm:text-sm font-semibold text-slate-900 outline-none bg-transparent placeholder:text-slate-300 placeholder:font-normal"
                />
              </div>
              {isEmailValid && (
                <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0 animate-in fade-in zoom-in" />
              )}
            </div>

            {/* Phone Number (Sign Up Only) */}
            {activeTab === "signup" && (
              <div className="rounded-2xl border border-slate-200/90 bg-white px-4 py-3 flex items-center gap-3.5 focus-within:border-[#FF6000] focus-within:ring-4 focus-within:ring-[#FF6000]/10 transition-all">
                <div className="w-5 h-5 flex items-center justify-center text-slate-400 flex-shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <label htmlFor="signup-phone" className="block text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wide">
                    Phone Number <span className="text-[9px] text-slate-400 font-normal lowercase">(optional)</span>
                  </label>
                  <input
                    id="signup-phone"
                    name="phone"
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="+251 90 000 0000"
                    className="w-full text-xs sm:text-sm font-semibold text-slate-900 outline-none bg-transparent placeholder:text-slate-300 placeholder:font-normal"
                  />
                </div>
              </div>
            )}

            {/* Password Input Container */}
            <div className="rounded-2xl border border-slate-200/90 bg-white px-4 py-3 flex items-center gap-3.5 focus-within:border-[#FF6000] focus-within:ring-4 focus-within:ring-[#FF6000]/10 transition-all">
              <div className="w-5 h-5 flex items-center justify-center text-slate-400 flex-shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <label htmlFor="signin-password" className="block text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wide">
                  Password
                </label>
                <input
                  id="signin-password"
                  name="password"
                  autoComplete={activeTab === "signin" ? "current-password" : "new-password"}
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full text-xs sm:text-sm font-semibold text-slate-900 outline-none bg-transparent placeholder:text-slate-300 placeholder:font-normal"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer flex-shrink-0 p-1"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>
            </div>

            {/* Password Complexity Helper Pills (Sign Up Only) */}
            {activeTab === "signup" && password && (
              <div className="flex flex-wrap gap-1.5 px-1">
                <span className={`text-[10px] px-2 py-0.5 rounded-md flex items-center gap-1 ${hasMinLength ? "bg-emerald-50 text-emerald-700 font-medium" : "bg-slate-100 text-slate-500"}`}>
                  {hasMinLength && <CheckCircle2 className="w-3 h-3" />} 8+ chars
                </span>
                <span className={`text-[10px] px-2 py-0.5 rounded-md flex items-center gap-1 ${hasUpper && hasLower ? "bg-emerald-50 text-emerald-700 font-medium" : "bg-slate-100 text-slate-500"}`}>
                  {hasUpper && hasLower && <CheckCircle2 className="w-3 h-3" />} Upper &amp; lower
                </span>
                <span className={`text-[10px] px-2 py-0.5 rounded-md flex items-center gap-1 ${hasDigit ? "bg-emerald-50 text-emerald-700 font-medium" : "bg-slate-100 text-slate-500"}`}>
                  {hasDigit && <CheckCircle2 className="w-3 h-3" />} 1 number
                </span>
                <span className={`text-[10px] px-2 py-0.5 rounded-md flex items-center gap-1 ${hasSpecial ? "bg-emerald-50 text-emerald-700 font-medium" : "bg-slate-100 text-slate-500"}`}>
                  {hasSpecial && <CheckCircle2 className="w-3 h-3" />} 1 symbol (!@#$)
                </span>
              </div>
            )}

            {/* Confirm Password Input Container (Sign Up Only) */}
            {activeTab === "signup" && (
              <div className="rounded-2xl border border-slate-200/90 bg-white px-4 py-3 flex items-center gap-3.5 focus-within:border-[#FF6000] focus-within:ring-4 focus-within:ring-[#FF6000]/10 transition-all">
                <div className="w-5 h-5 flex items-center justify-center text-slate-400 flex-shrink-0">
                  <Lock className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <label className="block text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wide">
                    Confirm Password
                  </label>
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full text-xs sm:text-sm font-semibold text-slate-900 outline-none bg-transparent placeholder:text-slate-300 placeholder:font-normal"
                  />
                </div>
                {passwordsMatch && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0 animate-in fade-in zoom-in" />
                )}
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer flex-shrink-0 p-1"
                  aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            )}

            {/* Options Row */}
            {activeTab === "signin" ? (
              <div className="flex items-center justify-between text-xs pt-1 px-1">
                <label htmlFor="remember-me-checkbox" className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    id="remember-me-checkbox"
                    name="rememberMe"
                    checked={rememberMe}
                    onChange={(e) => {
                      const isChecked = e.target.checked;
                      setRememberMe(isChecked);
                      if (typeof window !== "undefined") {
                        localStorage.setItem("adadinext_remember_me", String(isChecked));
                        if (!isChecked) {
                          localStorage.removeItem("adadinext_remembered_email");
                        } else if (email.trim()) {
                          localStorage.setItem("adadinext_remembered_email", email.trim().toLowerCase());
                        }
                      }
                    }}
                    className="w-4 h-4 rounded border-slate-300 text-primary-hover focus:ring-[#FF6000] accent-[#FF6000]"
                  />
                  <span className="text-slate-500 font-medium text-xs">Remember me</span>
                </label>
              </div>
            ) : (
              <div className="flex items-start gap-2 text-xs pt-1 px-1">
                <label className="flex items-start gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded border-slate-300 text-primary-hover focus:ring-[#FF6000] accent-[#FF6000]"
                  />
                  <span className="text-slate-500 font-medium text-[11px] sm:text-xs leading-tight">
                    I agree to the <span className="text-primary-hover font-semibold">Terms of Service</span> and{" "}
                    <span className="text-primary-hover font-semibold">Privacy Policy</span>
                  </span>
                </label>
              </div>
            )}

            {/* Action Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={loading || (activeTab === "signin" && isLockedOut)}
                className={`w-full py-3.5 sm:py-4 px-6 rounded-2xl text-on-primary font-semibold text-sm sm:text-base shadow-lg transition-all flex items-center justify-center gap-2 ${
                  isLockedOut && activeTab === "signin"
                    ? "bg-slate-300 shadow-none cursor-not-allowed opacity-80"
                    : "bg-primary hover:bg-primary-hover hover:text-on-primary-hover active:scale-[0.99] disabled:bg-orange-300 shadow-orange-500/25 cursor-pointer"
                }`}
              >
                <span>
                  {loading
                    ? activeTab === "signin"
                      ? "Signing In..."
                      : "Creating Account..."
                    : activeTab === "signin"
                    ? "Sign In"
                    : "Sign Up"}
                </span>
              </button>
            </div>

            {/* Switch between Sign In and Sign Up */}
            <div className="text-center text-xs text-slate-500 pt-1">
              {activeTab === "signin" ? (
                <span>
                  Don&apos;t have an account?{" "}
                  <button
                    type="button"
                    onClick={() => handleTabChange("signup")}
                    className="text-primary-hover font-bold hover:underline cursor-pointer"
                  >
                    Sign up
                  </button>
                </span>
              ) : (
                <span>
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => handleTabChange("signin")}
                    className="text-primary-hover font-bold hover:underline cursor-pointer"
                  >
                    Sign in
                  </button>
                </span>
              )}
            </div>
          </form>

        </div>

        {/* Bottom Disclaimer Note matching login.webp */}
        <p className="text-[11px] sm:text-xs text-slate-400 max-w-md mx-auto text-center leading-relaxed">
          Join the millions of smart learners who trust us to manage their education. Log in to access your personalized dashboard, track your learning performance, and make informed learning decisions.
        </p>
      </div>

      {/* Right Column: Hero Section filling the entire right half */}
      <div className="w-full lg:w-1/2 min-h-[500px] lg:min-h-screen relative overflow-hidden bg-[#080E14] flex flex-col justify-between z-10 select-none">
        {/* Layer 1: Background & Curves (Pure SVG Vector filling the whole right half) */}
        <svg
          viewBox="0 0 400 560"
          className="absolute inset-0 w-full h-full pointer-events-none"
          preserveAspectRatio="none"
        >
          <defs>
            {/* Deep Midnight Navy Background Gradient */}
            <linearGradient id="cardBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#080E14" />
              <stop offset="100%" stopColor="#04070A" />
            </linearGradient>

            {/* Top-Right Orange Swoosh Gradient */}
            <linearGradient id="topRightGrad" x1="0.3" y1="0" x2="1" y2="0.8">
              <stop offset="0%" stopColor="#FF7A00" />
              <stop offset="50%" stopColor="#FF5500" />
              <stop offset="100%" stopColor="#D83A00" />
            </linearGradient>

            {/* Warm Amber Accent Gradient */}
            <linearGradient id="amberAccent" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFAE33" />
              <stop offset="100%" stopColor="#FF6A00" />
            </linearGradient>

            {/* Flowing Waves Gradient */}
            <linearGradient id="orangeFlow" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FF7700" />
              <stop offset="50%" stopColor="#FF5500" />
              <stop offset="100%" stopColor="#D13800" />
            </linearGradient>

            {/* Bottom Glow Gradient */}
            <linearGradient id="bottomGlow" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="#FF4D00" />
              <stop offset="60%" stopColor="#FF7300" />
              <stop offset="100%" stopColor="#FFAE33" />
            </linearGradient>
          </defs>

          {/* Base Canvas */}
          <rect width="400" height="560" fill="url(#cardBg)" />

          {/* Top-Right Orange Swoosh */}
          <path
            d="M 260 0 C 275 35 305 60 325 80 C 345 100 350 125 350 145 C 365 130 380 95 390 60 C 396 35 399 15 400 0 Z"
            fill="url(#topRightGrad)"
          />
          {/* Top-Right Amber Accent */}
          <path
            d="M 290 0 C 302 28 322 48 340 65 C 360 85 372 105 378 120 C 388 95 395 60 400 20 L 400 0 Z"
            fill="url(#amberAccent)"
            opacity="0.75"
          />

          {/* Left Orange Wave (contouring inward) */}
          <path
            d="M 0 220 C 30 235 60 255 75 285 C 95 320 85 355 45 385 C 20 400 5 410 0 415 Z"
            fill="url(#orangeFlow)"
          />
          <path
            d="M 0 245 C 20 260 45 280 52 305 C 60 335 45 360 15 380 C 5 388 0 392 0 395 Z"
            fill="url(#amberAccent)"
            opacity="0.55"
          />

          {/* Right Orange Wave (contouring inward) */}
          <path
            d="M 400 240 C 365 255 330 280 300 315 C 270 350 285 390 315 425 C 345 455 375 470 400 480 Z"
            fill="url(#orangeFlow)"
          />
          <path
            d="M 400 265 C 375 280 345 305 325 335 C 305 365 315 395 340 425 C 365 448 385 460 400 465 Z"
            fill="url(#amberAccent)"
            opacity="0.45"
          />

          {/* Bottom Layered Curves */}
          <path
            d="M 0 460 C 60 440 130 460 190 495 C 250 530 320 545 400 530 L 400 560 L 0 560 Z"
            fill="url(#bottomGlow)"
          />
          <path
            d="M 0 490 C 80 475 160 495 230 525 C 290 550 350 555 400 550 L 400 560 L 0 560 Z"
            fill="url(#amberAccent)"
            opacity="0.6"
          />
          <path
            d="M 0 525 C 70 510 140 520 200 540 C 260 558 330 560 400 555 L 400 560 L 0 560 Z"
            fill="#FFFFFF"
            opacity="0.25"
          />
        </svg>

        {/* Layer 2: Written Text (Fully Localizable HTML Text) */}
        <div className="relative z-20 p-8 sm:p-12 lg:p-14 xl:p-18 flex flex-col items-start text-left">
          <h2 className="text-3xl sm:text-4xl xl:text-5xl font-black tracking-tight font-heading leading-tight">
            <span className="text-white">Adadi</span>
            <span className="text-primary-hover ml-0.5">NEXT</span>
          </h2>
          <p className="text-sm sm:text-base font-medium text-slate-200 mt-2 sm:mt-2.5 max-w-[340px] leading-snug">
            One Login. A world of Learning.
          </p>
          <ul className="space-y-1.5 sm:space-y-2 mt-3 sm:mt-4">
            <li className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#FFAE33] tracking-wide uppercase">
              <span className="text-primary-hover font-bold text-sm sm:text-base select-none shrink-0">→</span>
              <span>Academic Excellence.</span>
            </li>
            <li className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#FFAE33] tracking-wide uppercase">
              <span className="text-primary-hover font-bold text-sm sm:text-base select-none shrink-0">→</span>
              <span>Skills and Interests.</span>
            </li>
            <li className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#FFAE33] tracking-wide uppercase">
              <span className="text-primary-hover font-bold text-sm sm:text-base select-none shrink-0">→</span>
              <span>For every Stage of Life.</span>
            </li>
          </ul>
        </div>

        {/* Layer 3: Students Image with Transparent Background */}
        <div
          id="login-children-slot"
          className="absolute bottom-0 inset-x-0 h-[65%] z-10 flex items-end justify-center pointer-events-none"
        >
          <div className="relative w-full max-w-[560px] h-full flex items-end justify-center">
            {/* <Image
              src=""
              alt="AdadiNEXT Learners"
              fill
              priority
              unoptimized
              className="object-contain object-bottom select-none"
              sizes="(max-width: 1024px) 100vw, 50vw"
            /> */}
          </div>
        </div>
      </div>
    </div>
  );
};
