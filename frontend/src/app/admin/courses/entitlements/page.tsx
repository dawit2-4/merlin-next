"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Users,
  Crown,
  Trash2,
  Plus,
  Loader2,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  XCircle,
  MoreHorizontal,
  Shield,
} from "lucide-react";
import { courseService } from "@/features/course/services/courseService";
import { adminService } from "@/features/admin/services/adminService";
import type { Course, CourseEntitlement } from "@/types/course";
import { ApiError } from "@/lib/api";

interface PremiumCourseOption {
  id: string;
  title: string;
  slug: string;
  educator_id: string;
  // Optional since migration 000023: independent courses have no institution.
  institution_id?: string;
}

interface LearnerSearchResult {
  id: string;
  email: string;
  learner_profile?: {
    id: string;
    first_name: string;
    last_name: string;
    grade_level: string;
    grade_level_verified: boolean;
  };
}

export default function AdminCourseEntitlementsPage() {
  const router = useRouter();

  // State
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<{
    code: number;
    title: string;
    description: string;
  } | null>(null);

  // Search state
  const [learnerSearch, setLearnerSearch] = useState("");
  const [learnerResults, setLearnerResults] = useState<LearnerSearchResult[]>([]);
  const [learnerSearchLoading, setLearnerSearchLoading] = useState(false);
  const [selectedLearner, setSelectedLearner] = useState<LearnerSearchResult | null>(null);

  // Course selection
  const [premiumCourses, setPremiumCourses] = useState<PremiumCourseOption[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>("");

  // Entitlements list
  const [entitlements, setEntitlements] = useState<CourseEntitlement[]>([]);
  const [entitlementsTotal, setEntitlementsTotal] = useState(0);
  const [entitlementsPage, setEntitlementsPage] = useState(1);
  const entitlementsPageSize = 10;
  const [entitlementsLoading, setEntitlementsLoading] = useState(false);

  // Action loading
  const [grantLoading, setGrantLoading] = useState(false);
  const [revokeLoading, setRevokingId] = useState<string | null>(null);

  // Toast
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const showToast = useCallback((message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  // Verify admin auth on mount
  useEffect(() => {
    const verifyAdmin = async () => {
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
        if (!res?.is_admin || !res?.user) {
          setAuthError({
            code: 403,
            title: "Access Denied: 403 Forbidden",
            description: "Your current session does not possess the 'admin' role.",
          });
        }
      } catch (err: unknown) {
        let status = 500;
        let msg = "Could not verify administrative privileges.";
        if (err instanceof ApiError) {
          status = err.status;
          msg = err.message;
        } else if (err instanceof Error) {
          msg = err.message;
        }
        if (status === 401 || status === 403) {
          setAuthError({
            code: status,
            title: status === 401 ? "Session Expired" : "Access Denied: 403 Forbidden",
            description: msg,
          });
        }
      } finally {
        setLoading(false);
      }
    };
    verifyAdmin();
  }, [router]);

  // Load premium courses on mount
  useEffect(() => {
    const loadPremiumCourses = async () => {
      try {
        const res = await courseService.listCourses({
          access_type: "premium",
          status: "published",
          limit: 100,
        });
        setPremiumCourses(
          (res.courses || []).map((c: Course) => ({
            id: c.id,
            title: c.title,
            slug: c.slug,
            educator_id: c.educator_id,
            institution_id: c.institution_id,
          }))
        );
      } catch (err) {
        console.error("Failed to load premium courses:", err);
      }
    };
    loadPremiumCourses();
  }, []);

  // Search learners
  const searchLearners = useCallback(async (query: string) => {
    if (!query.trim() || query.length < 2) {
      setLearnerResults([]);
      return;
    }
    setLearnerSearchLoading(true);
    try {
      const res = await adminService.getUsers({
        search: query,
        profile_type: "student",
        limit: 10,
      });
      setLearnerResults(
        (res.users || []).map((u) => ({
          id: u.id,
          email: u.email,
          learner_profile: u.learner_profile
            ? {
                id: u.learner_profile.id,
                first_name: u.learner_profile.first_name,
                last_name: u.learner_profile.last_name,
                grade_level: u.learner_profile.grade_level,
                grade_level_verified: u.learner_profile.grade_level_verified,
              }
            : undefined,
        }))
      );
    } catch (err) {
      console.error("Failed to search learners:", err);
      setLearnerResults([]);
    } finally {
      setLearnerSearchLoading(false);
    }
  }, []);

  // Debounced learner search
  useEffect(() => {
    const timer = setTimeout(() => {
      searchLearners(learnerSearch);
    }, 300);
    return () => clearTimeout(timer);
  }, [learnerSearch, searchLearners]);

  // Load entitlements for selected course
  const loadEntitlements = useCallback(async (page = 1) => {
    if (!selectedCourseId) {
      setEntitlements([]);
      setEntitlementsTotal(0);
      return;
    }
    setEntitlementsLoading(true);
    try {
      const res = await courseService.listEntitlements(selectedCourseId, {
        page,
        limit: entitlementsPageSize,
      });
      setEntitlements(res.entitlements || []);
      setEntitlementsTotal(res.total || 0);
      setEntitlementsPage(page);
    } catch (err: unknown) {
      console.error("Failed to load entitlements:", err);
      const msg = err instanceof Error ? err.message : "Failed to load entitlements";
      showToast(msg, "error");
    } finally {
      setEntitlementsLoading(false);
    }
  }, [selectedCourseId, entitlementsPageSize, showToast]);

  // Reload entitlements when course changes
  useEffect(() => {
    if (selectedCourseId) {
      loadEntitlements(1);
    } else {
      setEntitlements([]);
      setEntitlementsTotal(0);
    }
  }, [selectedCourseId, loadEntitlements]);

  // Grant entitlement
  const handleGrant = async () => {
    if (!selectedCourseId || !selectedLearner) {
      showToast("Please select both a course and a learner", "error");
      return;
    }
    setGrantLoading(true);
    try {
      await courseService.grantEntitlement(selectedCourseId, selectedLearner.id);
      showToast("Premium access granted successfully!", "success");
      setSelectedLearner(null);
      setLearnerSearch("");
      setLearnerResults([]);
      loadEntitlements(entitlementsPage);
    } catch (err: unknown) {
      let msg = "Failed to grant entitlement";
      if (err instanceof ApiError) {
        if (err.status === 409) msg = "This learner already has access to this course";
        else if (err.status === 400) msg = "Selected course is not a premium course";
        else msg = err.message;
      } else if (err instanceof Error) {
        msg = err.message;
      }
      showToast(msg, "error");
    } finally {
      setGrantLoading(false);
    }
  };

  // Revoke entitlement
  const handleRevoke = async (courseId: string, learnerId: string) => {
    if (!window.confirm("Are you sure you want to revoke this learner's premium access? This will immediately remove their access to the course content.")) {
      return;
    }
    setRevokingId(learnerId);
    try {
      await courseService.revokeEntitlement(courseId, learnerId);
      showToast("Premium access revoked successfully", "success");
      loadEntitlements(entitlementsPage);
    } catch (err: unknown) {
      let msg = "Failed to revoke entitlement";
      if (err instanceof ApiError) {
        if (err.status === 404) msg = "Entitlement not found";
        else msg = err.message;
      } else if (err instanceof Error) {
        msg = err.message;
      }
      showToast(msg, "error");
    } finally {
      setRevokingId(null);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getCourseTitle = (courseId: string) => {
    return premiumCourses.find((c) => c.id === courseId)?.title || courseId;
  };

  const totalPages = Math.max(1, Math.ceil(entitlementsTotal / entitlementsPageSize));

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F9FD] dark:bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="w-16 h-16 rounded-3xl bg-[#674FF5] flex items-center justify-center text-white mb-4 animate-spin">
          <Loader2 className="w-8 h-8" />
        </div>
        <h2 className="text-slate-900 dark:text-white text-lg font-bold tracking-tight">Loading Admin Entitlements</h2>
        <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">Verifying permissions...</p>
      </div>
    );
  }

  // Access denied
  if (authError) {
    return (
      <div className="min-h-screen bg-[#674FF5] flex items-center justify-center p-4">
        <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-[32px] p-8 sm:p-10 shadow-2xl border border-white/20 text-center animate-in zoom-in-95 duration-200">
          <div className="w-16 h-16 rounded-3xl bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 mx-auto flex items-center justify-center mb-6 shadow-inner">
            <AlertCircle className="w-9 h-9 stroke-[2]" />
          </div>
          <div className="inline-block px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/80 mb-3">
            Status {authError.code} • Restricted Area
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mb-3">{authError.title}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed mb-8">{authError.description}</p>
          <button onClick={() => router.push("/admin/login")} className="w-full py-3.5 px-5 rounded-2xl bg-[#674FF5] hover:bg-[#583fdf] text-white font-bold text-sm shadow-lg shadow-purple-500/25 flex items-center justify-center gap-2 transition-all">
            <Users className="w-4 h-4" />
            <span>Sign In as Admin</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FD] dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-2xl shadow-xl border text-sm font-semibold animate-in slide-in-from-top-4 duration-200 ${toast.type === "success" ? "bg-emerald-500 text-white border-emerald-400" : "bg-red-500 text-white border-red-400"}`}>
          {toast.type === "success" ? <CheckCircle2 className="w-5 h-5 flex-shrink-0" /> : <AlertCircle className="w-5 h-5 flex-shrink-0" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <header className="px-6 sm:px-8 py-5 border-b border-slate-200/70 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md sticky top-0 z-30">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400 font-medium mb-1">
            <Shield className="w-3.5 h-3.5 text-[#674FF5]" />
            <span>Admin</span>
            <span>/</span>
            <span className="text-slate-600 dark:text-slate-300 font-semibold">Course Entitlements</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">Premium Course Access Management</h2>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-6 sm:p-8 overflow-y-auto">
        {/* Grant Access Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 shadow-sm mb-8">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
            <Plus className="w-5 h-5 text-primary-hover" />
            Grant Premium Access
          </h3>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Learner Search */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Search Learner</label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by email or name (min 2 chars)..."
                  value={learnerSearch}
                  onChange={(e) => {
                    setLearnerSearch(e.target.value);
                    if (!e.target.value) setSelectedLearner(null);
                  }}
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 text-slate-900 dark:text-white text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6000]/30 focus:border-[#FF6000] transition-all"
                />
                {learnerSearchLoading && <Loader2 className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 animate-spin" />}
              </div>

              {/* Learner Results */}
              {learnerResults.length > 0 && (
                <div className="mt-2 absolute z-10 w-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 rounded-xl shadow-lg overflow-hidden max-h-60 overflow-y-auto">
                  {learnerResults.map((learner) => (
                    <button
                      key={learner.id}
                      onClick={() => setSelectedLearner(learner)}
                      className={`w-full px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors flex items-center gap-3 ${
                        selectedLearner?.id === learner.id ? "bg-[#674FF5]/10 dark:bg-purple-950/30" : ""
                      }`}
                    >
                      <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 font-bold text-sm flex items-center justify-center flex-shrink-0">
                        {learner.learner_profile
                          ? `${learner.learner_profile.first_name[0]}${learner.learner_profile.last_name[0]}`.toUpperCase()
                          : learner.email.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-slate-900 dark:text-white truncate">
                          {learner.learner_profile
                            ? `${learner.learner_profile.first_name} ${learner.learner_profile.last_name}`
                            : learner.email.split("@")[0]}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{learner.email}</p>
                        {learner.learner_profile && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold mt-1">
                            {learner.learner_profile.grade_level_verified ? (
                              <>
                                <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                                <span className="text-emerald-700 dark:text-emerald-300">Verified</span>
                              </>
                            ) : (
                              <>
                                <AlertCircle className="w-3 h-3 text-amber-500" />
                                <span className="text-amber-700 dark:text-amber-300">Pending Verification</span>
                              </>
                            )}
                          </span>
                        )}
                      </div>
                      <CheckCircle2 className={`w-5 h-5 ${selectedLearner?.id === learner.id ? "text-[#674FF5]" : "text-slate-300 dark:text-slate-600"}`} />
                    </button>
                  ))}
                </div>
              )}

              {selectedLearner && (
                <div className="mt-3 p-3 rounded-xl bg-[#674FF5]/10 dark:bg-purple-950/30 border border-[#674FF5]/20 dark:border-purple-800/40">
                  <p className="text-xs font-semibold text-[#674FF5] dark:text-purple-300 mb-1">Selected Learner</p>
                  <p className="font-medium text-slate-900 dark:text-white">
                    {selectedLearner.learner_profile
                      ? `${selectedLearner.learner_profile.first_name} ${selectedLearner.learner_profile.last_name}`
                      : selectedLearner.email.split("@")[0]}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{selectedLearner.email}</p>
                </div>
              )}
            </div>

            {/* Course Selection */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Select Premium Course</label>
              <div className="relative">
                <Crown className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <select
                  value={selectedCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6000]/30 focus:border-[#FF6000] transition-all appearance-none"
                >
                  <option value="">Choose a premium course...</option>
                  {premiumCourses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.title}
                    </option>
                  ))}
                </select>
                <MoreHorizontal className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              {selectedCourseId && (
                <div className="mt-3 p-3 rounded-xl bg-orange-50 dark:bg-orange-950/30 border border-orange-200/50 dark:border-orange-800/40">
                  <p className="text-xs font-semibold text-orange-700 dark:text-orange-300 mb-1">Selected Course</p>
                  <p className="font-medium text-slate-900 dark:text-white">{getCourseTitle(selectedCourseId)}</p>
                </div>
              )}
            </div>
          </div>

          {/* Grant Button */}
          <div className="mt-6 flex justify-end">
            <button
              onClick={handleGrant}
              disabled={grantLoading || !selectedCourseId || !selectedLearner}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-on-primary bg-primary hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-orange-500/25 transition-all"
            >
              {grantLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Granting Access...</span>
                </>
              ) : (
                <>
                  <Crown className="w-4 h-4" />
                  <span>Grant Premium Access</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Current Entitlements Table */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-slate-800">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Current Entitlements
                </h3>
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {entitlementsTotal} total
                </span>
              </div>
              {selectedCourseId && (
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <Crown className="w-3.5 h-3.5 text-primary-hover" />
                  <span>For: {getCourseTitle(selectedCourseId)}</span>
                </div>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="pb-3 px-4 sm:px-6">Learner</th>
                  <th className="pb-3 px-4 sm:px-6">Email</th>
                  <th className="pb-3 px-4 sm:px-6">Course</th>
                  <th className="pb-3 px-4 sm:px-6">Status</th>
                  <th className="pb-3 px-4 sm:px-6">Granted</th>
                  <th className="pb-3 px-4 sm:px-6">Revoked</th>
                  <th className="pb-3 px-4 sm:px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-sm">
                {entitlementsLoading && (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      <div className="flex items-center justify-center gap-2">
                        <Loader2 className="w-5 h-5 animate-spin text-[#674FF5]" />
                        <span>Loading entitlements...</span>
                      </div>
                    </td>
                  </tr>
                )}
                {!entitlementsLoading && entitlements.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      {selectedCourseId ? "No entitlements found for this course" : "Select a course to view entitlements"}
                    </td>
                  </tr>
                )}
                {!entitlementsLoading && entitlements.length > 0 && (
                  entitlements.map((entitlement) => (
                    <tr key={entitlement.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-4 px-4 sm:px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 font-bold text-xs flex items-center justify-center flex-shrink-0">
                            {entitlement.learner_id.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900 dark:text-white truncate max-w-[200px]">
                              Learner
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
                              {entitlement.learner_id.slice(0, 8)}...
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 sm:px-6 text-slate-600 dark:text-slate-400 truncate max-w-[200px]">
                        {entitlement.learner_id}
                      </td>
                      <td className="py-4 px-4 sm:px-6">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 border border-orange-200/60 dark:border-orange-800">
                          <Crown className="w-3 h-3" />
                          <span className="truncate max-w-[150px]">{getCourseTitle(entitlement.course_id)}</span>
                        </span>
                      </td>
                      <td className="py-4 px-4 sm:px-6">
                        {entitlement.revoked_at ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300">
                            <XCircle className="w-3 h-3 text-red-500" />
                            <span>Revoked</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                            <span>Active</span>
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4 sm:px-6 text-slate-600 dark:text-slate-400 whitespace-nowrap text-xs">
                        {formatDate(entitlement.granted_at)}
                      </td>
                      <td className="py-4 px-4 sm:px-6 text-slate-600 dark:text-slate-400 whitespace-nowrap text-xs">
                        {entitlement.revoked_at ? formatDate(entitlement.revoked_at) : <span className="text-slate-300 dark:text-slate-600">—</span>}
                      </td>
                      <td className="py-4 px-4 sm:px-6 text-right">
                        {!entitlement.revoked_at && (
                          <button
                            onClick={() => handleRevoke(entitlement.course_id, entitlement.learner_id)}
                            disabled={revokeLoading === entitlement.learner_id}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/40 border border-red-200/60 dark:border-red-800/50 disabled:opacity-50 transition-all"
                            title="Revoke premium access"
                          >
                            {revokeLoading === entitlement.learner_id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <>
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Revoke</span>
                              </>
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {entitlementsTotal > entitlementsPageSize && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 sm:px-6 py-4 border-t border-slate-100 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Showing {entitlements.length > 0 ? (entitlementsPage - 1) * entitlementsPageSize + 1 : 0}-
                {Math.min(entitlementsPage * entitlementsPageSize, entitlementsTotal)} of {entitlementsTotal}
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => loadEntitlements(entitlementsPage - 1)}
                  disabled={entitlementsPage <= 1 || entitlementsLoading}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {Array.from({ length: totalPages }).map((_, idx) => {
                  const pageNum = idx + 1;
                  if (pageNum === 1 || pageNum === totalPages || (pageNum >= entitlementsPage - 1 && pageNum <= entitlementsPage + 1)) {
                    return (
                      <button
                        key={pageNum}
                        onClick={() => loadEntitlements(pageNum)}
                        disabled={entitlementsLoading}
                        className={`w-7 h-7 rounded-lg text-xs font-bold transition-all ${
                          entitlementsPage === pageNum
                            ? "bg-[#674FF5] text-white shadow-sm"
                            : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  } else if (pageNum === entitlementsPage - 2 || pageNum === entitlementsPage + 2) {
                    return <span key={pageNum} className="px-1 text-slate-400">...</span>;
                  }
                  return null;
                })}
                <button
                  onClick={() => loadEntitlements(entitlementsPage + 1)}
                  disabled={entitlementsPage >= totalPages || entitlementsLoading}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}