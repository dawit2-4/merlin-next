"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  ArrowLeft,
  Sun,
  Moon,
  CheckCircle2,
} from "lucide-react";
import { authService, LoginPayload } from "@/features/auth/services/authService";
import { adminService } from "@/features/admin/services/adminService";

export default function AdminLoginPage() {
  const router = useRouter();

  // Theme state
  const [theme, setTheme] = useState<"light" | "dark">("light");

  // Form states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Rate-limiting / lockout state
  const [lockoutSecondsRemaining, setLockoutSecondsRemaining] = useState<number>(0);
  const isLockedOut = lockoutSecondsRemaining > 0;

  // Initialize theme and check existing lockout from localStorage
  useEffect(() => {
    const savedTheme = localStorage.getItem("adadinext_admin_theme") as "light" | "dark" | null;
    if (savedTheme) {
      setTheme(savedTheme);
    } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      setTheme("dark");
    }

    const savedLockoutUntil = localStorage.getItem("adadinext_admin_lockout_until");
    if (savedLockoutUntil) {
      const remainingMs = parseInt(savedLockoutUntil, 10) - Date.now();
      if (remainingMs > 0) {
        setLockoutSecondsRemaining(Math.ceil(remainingMs / 1000));
        setError("Too many failed login attempts. Please come back after 5 minutes.");
      } else {
        localStorage.removeItem("adadinext_admin_lockout_until");
      }
    }
  }, []);

  // Synchronize document root with active theme
  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);

  // Lockout countdown timer
  useEffect(() => {
    if (lockoutSecondsRemaining <= 0) return;

    const timer = setInterval(() => {
      setLockoutSecondsRemaining((prev) => {
        if (prev <= 1) {
          localStorage.removeItem("adadinext_admin_lockout_until");
          setError(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [lockoutSecondsRemaining]);

  const toggleTheme = () => {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    localStorage.setItem("adadinext_admin_theme", nextTheme);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLockedOut) return;

    setError(null);
    setSuccessMsg(null);
    setLoading(true);

    const cleanEmail = email.trim().toLowerCase();

    try {
      const payload: LoginPayload = {
        email: cleanEmail,
        password,
      };

      // 1. Authenticate with backend auth service
      const loginRes = await authService.login(payload);

      // Store in dedicated admin token storage
      if (loginRes?.access_token) {
        localStorage.setItem("adadinext_admin_token", loginRes.access_token);
        localStorage.setItem("adadinext_admin_user", JSON.stringify(loginRes.user));
      }

      // Clear any lockout state on success
      localStorage.removeItem("adadinext_admin_lockout_until");
      setLockoutSecondsRemaining(0);

      // 2. Strictly verify that the user possesses the administrator role
      const adminRes = await adminService.getMe();

      if (!adminRes || !adminRes.is_admin) {
        // Not an administrator: revoke token from storage and reject
        localStorage.removeItem("adadinext_admin_token");
        localStorage.removeItem("adadinext_admin_user");
        localStorage.removeItem("adadinext_token");
        localStorage.removeItem("adadinext_user");
        setError(
          "Access Denied: This account is not authorized as an administrator. Please sign in via the student or educator portal."
        );
        setLoading(false);
        return;
      }

      // 3. User is a verified admin! Route straight to Admin Dashboard
      setSuccessMsg("Administrator verified! Entering console...");
      setTimeout(() => {
        router.push("/admin");
      }, 500);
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
        localStorage.setItem(
          "adadinext_admin_lockout_until",
          String(Date.now() + lockSeconds * 1000)
        );
        setError("Too many failed login attempts. Please come back after 5 minutes.");
      } else if (errMsg.includes("Forbidden") || errMsg.includes("Administrator role required")) {
        localStorage.removeItem("adadinext_token");
        localStorage.removeItem("adadinext_user");
        setError("Access Denied: You do not possess platform administrator privileges.");
      } else {
        setError("Invalid administrator email or password. Please verify credentials.");
      }
      setLoading(false);
    }
  };

  return (
    <div className={theme === "dark" ? "dark" : ""}>
      <div className="min-h-screen bg-[#674FF5] text-slate-800 dark:text-slate-100 flex items-center justify-center p-4 sm:p-6 transition-colors duration-300">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-[32px] sm:rounded-[36px] shadow-2xl border border-white/20 dark:border-slate-800 p-6 sm:p-10 relative overflow-hidden">
          
          {/* Top Header Row with Theme Toggle */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#674FF5] text-white flex items-center justify-center font-black text-xl shadow-md shadow-purple-500/25">
                A
              </div>
              <div>
                <h1 className="font-extrabold text-sm tracking-tight text-slate-900 dark:text-white leading-tight">
                  Adadiko OS
                </h1>
                <p className="text-[11px] font-medium text-slate-400">Admin Operations Portal</p>
              </div>
            </div>

            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-xl text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              {theme === "light" ? (
                <Moon className="w-4 h-4" />
              ) : (
                <Sun className="w-4 h-4 text-amber-400" />
              )}
            </button>
          </div>

          {/* Title & Description */}
          <div className="mb-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-purple-50 dark:bg-purple-950/60 text-[#674FF5] dark:text-purple-300 border border-purple-200/60 dark:border-purple-800/60 mb-3">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Restricted Administration</span>
            </div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Sign In to Console
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
              Enter your authorized administrator credentials to manage platform users, verifications, and roles.
            </p>
          </div>

          {/* Feedback Alerts */}
          {error && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/80 text-red-600 dark:text-red-300 text-xs mb-5 animate-in fade-in duration-200">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div className="leading-relaxed">{error}</div>
            </div>
          )}

          {successMsg && (
            <div className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/80 text-emerald-600 dark:text-emerald-300 text-xs mb-5 animate-in fade-in duration-200">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            {/* Email Field */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Administrator Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  placeholder="admin@adadiko.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading || isLockedOut}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#674FF5]/30 focus:border-[#674FF5] transition-all disabled:opacity-60"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Master Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading || isLockedOut}
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#674FF5]/30 focus:border-[#674FF5] transition-all disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={loading || isLockedOut}
                className={`w-full py-3.5 px-5 rounded-xl font-bold text-xs shadow-lg transition-all flex items-center justify-center gap-2 ${
                  isLockedOut
                    ? "bg-slate-300 dark:bg-slate-700 text-slate-500 cursor-not-allowed shadow-none"
                    : "bg-[#674FF5] hover:bg-[#583fdf] active:scale-[0.99] text-white shadow-purple-500/25 cursor-pointer"
                }`}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying Administrator Access...</span>
                  </>
                ) : (
                  <span>Sign In to Console</span>
                )}
              </button>
            </div>
          </form>

          {/* Footer Navigation */}
          <div className="mt-8 pt-5 border-t border-slate-100 dark:border-slate-800 text-center space-y-2">
            <p className="text-[11px] text-slate-400">
              Not a platform administrator?{" "}
              <Link
                href="/login?tab=signin"
                className="text-[#674FF5] dark:text-purple-400 font-bold hover:underline"
              >
                Standard Sign In
              </Link>
            </p>

            <div>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return to Platform Home</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
