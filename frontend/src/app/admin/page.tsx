"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert, ArrowLeft, LogIn, Loader2, RefreshCw } from "lucide-react";
import { adminService, AdminUserListItem } from "@/features/admin/services/adminService";
import { AdminDashboard } from "@/features/admin/components/AdminDashboard";
import { ApiError } from "@/lib/api";

export default function AdminPage() {
  const router = useRouter();
  const [loading, setLoading] = useState<boolean>(true);
  const [currentUser, setCurrentUser] = useState<AdminUserListItem | null>(null);
  const [authError, setAuthError] = useState<{
    code: number;
    title: string;
    description: string;
  } | null>(null);

  const checkAdminAuth = useCallback(async () => {
    setLoading(true);
    setAuthError(null);

    // First check dedicated admin token, falling back to active token
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("adadinext_admin_token") || localStorage.getItem("adadinext_token")
        : null;
    if (!token) {
      router.replace("/admin/login");
      return;
    }

    try {
      const res = await adminService.getMe();
      if (res && res.is_admin && res.user) {
        setCurrentUser(res.user);
        if (typeof window !== "undefined") {
          localStorage.setItem("adadinext_admin_token", token);
          localStorage.setItem("adadinext_admin_user", JSON.stringify(res.user));
        }
      } else {
        setAuthError({
          code: 403,
          title: "Access Denied: 403 Forbidden",
          description:
            "Your current session does not possess the 'admin' role. Please sign in with an authorized administrator account.",
        });
      }
    } catch (err: unknown) {
      let status = 500;
      let msg = "Could not verify administrative privileges. Please try again or check server connectivity.";
      if (err instanceof ApiError) {
        status = err.status;
        msg = err.message;
      } else if (err instanceof Error) {
        msg = err.message;
      }
      if (status === 401) {
        setAuthError({
          code: 401,
          title: "Session Expired / Unauthenticated",
          description: "Your session is invalid or has expired. Please sign in again with an admin account.",
        });
      } else if (status === 403) {
        setAuthError({
          code: 403,
          title: "Access Denied: 403 Forbidden",
          description:
            "Administrator role required. Your account lacks sufficient privileges to view or manage the platform operations console.",
        });
      } else {
        setAuthError({
          code: status,
          title: "Authorization Verification Failed",
          description: msg,
        });
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    checkAdminAuth();
  }, [checkAdminAuth]);

  const handleLogout = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("adadinext_admin_token");
      localStorage.removeItem("adadinext_admin_user");
      localStorage.removeItem("adadinext_token");
      localStorage.removeItem("adadinext_user");
    }
    router.push("/admin/login");
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-[#674FF5] flex flex-col items-center justify-center p-4">
        <div className="w-16 h-16 rounded-3xl bg-white/10 backdrop-blur-md flex items-center justify-center text-white mb-4 animate-bounce">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
        <h2 className="text-white text-lg font-bold tracking-tight">Verifying Administrative Privileges</h2>
        <p className="text-purple-200 text-xs mt-1">Checking RBAC role & session validity...</p>
      </div>
    );
  }

  // Access Denied / 403 / 401 Screen
  if (authError || !currentUser) {
    return (
      <div className="min-h-screen bg-[#674FF5] flex items-center justify-center p-4">
        <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-[32px] p-8 sm:p-10 shadow-2xl border border-white/20 text-center animate-in zoom-in-95 duration-200">
          <div className="w-16 h-16 rounded-3xl bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 mx-auto flex items-center justify-center mb-6 shadow-inner">
            <ShieldAlert className="w-9 h-9 stroke-[2]" />
          </div>

          <div className="inline-block px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/80 mb-3">
            Status {authError?.code || 403} • Restricted Area
          </div>

          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mb-3">
            {authError?.title || "Access Restricted"}
          </h1>

          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed mb-8">
            {authError?.description ||
              "Only authenticated platform users with an administrative role may access this endpoint."}
          </p>

          <div className="space-y-3">
            <button
              onClick={() => router.push("/admin/login")}
              className="w-full py-3.5 px-5 rounded-2xl bg-[#674FF5] hover:bg-[#583fdf] text-white font-bold text-sm shadow-lg shadow-purple-500/25 flex items-center justify-center gap-2 transition-all"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In as Admin</span>
            </button>

            <button
              onClick={() => router.push("/")}
              className="w-full py-3.5 px-5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 font-bold text-sm flex items-center justify-center gap-2 transition-all"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to Platform Home</span>
            </button>

            <button
              onClick={checkAdminAuth}
              className="w-full py-2 text-xs font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 flex items-center justify-center gap-1.5 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Re-check Authorization</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Render Authorized Admin Dashboard
  return <AdminDashboard currentUser={currentUser} onLogout={handleLogout} />;
}
