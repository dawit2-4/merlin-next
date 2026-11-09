"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Building2,
  FileText,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  Info,
  Mail,
  Phone,
  MapPin,
  User,
  X,
  ShieldCheck,
  Eye,
  RefreshCw,
  ArrowRight,
} from "lucide-react";
import {
  adminService,
  AdminInstitutionDetail,
} from "@/features/admin/services/adminService";

interface InstitutionDetailModalProps {
  institutionId: string;
  onClose: () => void;
  onReviewVerification?: (requestId: string) => void;
}

export const InstitutionDetailModal: React.FC<InstitutionDetailModalProps> = ({
  institutionId,
  onClose,
  onReviewVerification,
}) => {
  const [detail, setDetail] = useState<AdminInstitutionDetail | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "representative" | "verifications">("overview");

  const fetchDetail = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await adminService.getAdminInstitutionDetail(institutionId);
      setDetail(data);
    } catch (err: unknown) {
      console.error("Failed to fetch institution details:", err);
      setError(err instanceof Error ? err.message : "Failed to load institution details");
    } finally {
      setLoading(false);
    }
  }, [institutionId]);

  useEffect(() => {
    if (institutionId) {
      fetchDetail();
    }
  }, [institutionId, fetchDetail]);

  const getVerificationBadge = (status?: string) => {
    const s = status || "unverified";
    switch (s) {
      case "verified":
      case "approved":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5" /> Verified
          </span>
        );
      case "rejected":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300">
            <XCircle className="w-3.5 h-3.5" /> Rejected
          </span>
        );
      case "under_review":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
            <Clock className="w-3.5 h-3.5" /> Under Review
          </span>
        );
      case "requires_information":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300">
            <Info className="w-3.5 h-3.5" /> Requires Info
          </span>
        );
      case "pending":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
            <AlertCircle className="w-3.5 h-3.5" /> Pending Verification
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <Clock className="w-3.5 h-3.5" /> Unverified
          </span>
        );
    }
  };

  const getOperationalBadge = (status?: string) => {
    const s = status || "pending";
    switch (s) {
      case "active":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Active
          </span>
        );
      case "suspended":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" /> Suspended
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Pending Operations
          </span>
        );
    }
  };

  // Find latest pending or actionable verification request
  const activeVerificationRequest = detail?.verification_requests?.find(
    (req) => req.status === "pending" || req.status === "under_review" || req.status === "requires_information"
  ) || detail?.verification_requests?.[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 my-8 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-start justify-between p-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-orange-100 dark:bg-orange-950/50 text-[#FF6000] flex items-center justify-center font-bold flex-shrink-0 shadow-xs">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="text-xl font-black text-slate-900 dark:text-white">
                  {detail?.institution.name || "Institution Details"}
                </h3>
                {detail && (
                  <div className="flex items-center gap-2">
                    {getOperationalBadge(detail.institution.status)}
                    {getVerificationBadge(detail.profile?.verification_status)}
                  </div>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2">
                <span>Slug: <code className="font-mono text-slate-700 dark:text-slate-300">{detail?.institution.slug}</code></span>
                <span>•</span>
                <span className="capitalize">{detail?.institution.institution_type?.replace(/_/g, " ")}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Banner if verification pending */}
        {activeVerificationRequest && activeVerificationRequest.status !== "approved" && (
          <div className="bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-800/50 px-6 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-amber-800 dark:text-amber-300">
              <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
              <span>
                This institution has an active verification request in <strong className="capitalize">{activeVerificationRequest.status.replace(/_/g, " ")}</strong> status.
              </span>
            </div>
            {onReviewVerification && (
              <button
                onClick={() => {
                  onClose();
                  onReviewVerification(activeVerificationRequest.id);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#FF6000] hover:bg-[#e05500] text-white shadow-xs transition-colors"
              >
                <span>Review Verification</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 px-6 bg-slate-50/30 dark:bg-slate-800/20 text-xs font-semibold text-slate-600 dark:text-slate-400">
          <button
            onClick={() => setActiveTab("overview")}
            className={`py-3 px-4 border-b-2 transition-colors ${
              activeTab === "overview"
                ? "border-[#FF6000] text-[#FF6000] dark:text-orange-400 font-bold"
                : "border-transparent hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Overview & Profile
          </button>
          <button
            onClick={() => setActiveTab("representative")}
            className={`py-3 px-4 border-b-2 transition-colors ${
              activeTab === "representative"
                ? "border-[#FF6000] text-[#FF6000] dark:text-orange-400 font-bold"
                : "border-transparent hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Representative
          </button>
          <button
            onClick={() => setActiveTab("verifications")}
            className={`py-3 px-4 border-b-2 transition-colors flex items-center gap-2 ${
              activeTab === "verifications"
                ? "border-[#FF6000] text-[#FF6000] dark:text-orange-400 font-bold"
                : "border-transparent hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <span>Verification Requests</span>
            {detail?.verification_requests && detail.verification_requests.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                {detail.verification_requests.length}
              </span>
            )}
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {loading ? (
            <div className="py-20 text-center text-slate-400">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto text-[#FF6000] mb-3" />
              <p className="font-medium text-sm">Loading institution details...</p>
            </div>
          ) : error ? (
            <div className="p-6 text-center text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 rounded-2xl border border-rose-200 dark:border-rose-900">
              <AlertCircle className="w-8 h-8 mx-auto mb-2" />
              <p className="font-semibold text-sm">{error}</p>
              <button
                onClick={fetchDetail}
                className="mt-3 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold"
              >
                Retry
              </button>
            </div>
          ) : detail ? (
            <>
              {/* TAB 1: OVERVIEW & PROFILE */}
              {activeTab === "overview" && (
                <div className="space-y-6">
                  {/* General & Legal Details Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Legal Info */}
                    <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-[#FF6000]" />
                        Legal Registration
                      </h4>
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between py-1 border-b border-slate-200/60 dark:border-slate-800">
                          <span className="text-slate-500">Legal Name:</span>
                          <span className="font-bold text-slate-900 dark:text-white">
                            {detail.profile?.legal_name || "—"}
                          </span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-slate-200/60 dark:border-slate-800">
                          <span className="text-slate-500">Registration Number:</span>
                          <span className="font-mono font-bold text-slate-900 dark:text-white">
                            {detail.profile?.registration_number || "—"}
                          </span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-slate-200/60 dark:border-slate-800">
                          <span className="text-slate-500">Registration Date:</span>
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {detail.profile?.registration_date
                              ? new Date(detail.profile.registration_date).toLocaleDateString()
                              : "—"}
                          </span>
                        </div>
                        <div className="flex justify-between py-1">
                          <span className="text-slate-500">Institution Type:</span>
                          <span className="font-semibold capitalize text-slate-900 dark:text-white">
                            {detail.institution.institution_type?.replace(/_/g, " ")}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Contact & Location Info */}
                    <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-[#FF6000]" />
                        Contact & Location
                      </h4>
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between py-1 border-b border-slate-200/60 dark:border-slate-800">
                          <span className="text-slate-500">Contact Email:</span>
                          <span className="font-medium text-slate-900 dark:text-white flex items-center gap-1">
                            <Mail className="w-3.5 h-3.5 text-slate-400" />
                            {detail.profile?.contact_email || "—"}
                          </span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-slate-200/60 dark:border-slate-800">
                          <span className="text-slate-500">Contact Phone:</span>
                          <span className="font-medium text-slate-900 dark:text-white flex items-center gap-1">
                            <Phone className="w-3.5 h-3.5 text-slate-400" />
                            {detail.profile?.contact_phone || "—"}
                          </span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-slate-200/60 dark:border-slate-800">
                          <span className="text-slate-500">Region / City:</span>
                          <span className="font-medium text-slate-900 dark:text-white">
                            {detail.profile?.region || "—"}, {detail.profile?.city || "—"}
                          </span>
                        </div>
                        <div className="flex justify-between py-1">
                          <span className="text-slate-500">Address:</span>
                          <span className="font-medium text-slate-900 dark:text-white text-right">
                            {detail.profile?.address || "—"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* System & Verification Audit Info */}
                  <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#FF6000]" />
                      Verification & Audit Status
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                      <div>
                        <span className="text-slate-500 block">Verification Status</span>
                        <div className="mt-1">
                          {getVerificationBadge(detail.profile?.verification_status)}
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Operational Status</span>
                        <div className="mt-1">
                          {getOperationalBadge(detail.institution.status)}
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Created On</span>
                        <span className="font-medium text-slate-800 dark:text-slate-200 block mt-1">
                          {detail.institution.created_at
                            ? new Date(detail.institution.created_at).toLocaleString()
                            : "—"}
                        </span>
                      </div>
                    </div>
                    {detail.profile?.verified_at && (
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500">
                        Verified at: {new Date(detail.profile.verified_at).toLocaleString()}
                        {detail.profile.verifier && (
                          <span> by {detail.profile.verifier.email}</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: REPRESENTATIVE */}
              {activeTab === "representative" && (
                <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <User className="w-4 h-4 text-[#FF6000]" />
                    Institution Representative Profile
                  </h4>
                  {detail.representative ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div className="space-y-1">
                        <span className="text-slate-500">User Email:</span>
                        <p className="font-bold text-slate-900 dark:text-white">
                          {detail.representative.user?.email || "—"}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-slate-500">Representative Name:</span>
                        <p className="font-bold text-slate-900 dark:text-white">
                          {detail.representative.user?.first_name || detail.representative.user?.last_name
                            ? `${detail.representative.user.first_name || ""} ${detail.representative.user.last_name || ""}`.trim()
                            : "—"}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-slate-500">Position / Title:</span>
                        <p className="font-semibold text-slate-800 dark:text-slate-200">
                          {detail.representative.position || "—"}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-slate-500">Department:</span>
                        <p className="font-semibold text-slate-800 dark:text-slate-200">
                          {detail.representative.department || "—"}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-slate-500">Direct Phone:</span>
                        <p className="font-medium text-slate-800 dark:text-slate-200">
                          {detail.representative.phone_number || "—"}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="py-8 text-center text-slate-400 text-xs">
                      No linked representative profile found for this institution.
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: VERIFICATION REQUESTS */}
              {activeTab === "verifications" && (
                <div className="space-y-4">
                  {detail.verification_requests && detail.verification_requests.length > 0 ? (
                    detail.verification_requests.map((req, idx) => (
                      <div
                        key={req.id || idx}
                        className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 shadow-2xs"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900 dark:text-white text-sm">
                                Verification Request #{req.id.slice(0, 8)}
                              </span>
                              {getVerificationBadge(req.status)}
                            </div>
                            <span className="text-[11px] text-slate-400">
                              Submitted: {new Date(req.submitted_at).toLocaleString()} by {req.submitted_by_email}
                            </span>
                          </div>
                          {onReviewVerification && (
                            <button
                              onClick={() => {
                                onClose();
                                onReviewVerification(req.id);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#FF6000] hover:bg-[#e05500] text-white transition-colors self-start sm:self-auto"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Inspect / Review</span>
                            </button>
                          )}
                        </div>

                        {/* Review Notes or Reasons */}
                        {req.review_notes && (
                          <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl text-xs text-slate-700 dark:text-slate-300">
                            <span className="font-bold block text-slate-500 mb-0.5">Admin Review Notes:</span>
                            {req.review_notes}
                          </div>
                        )}
                        {req.rejection_reason && (
                          <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-xl text-xs text-rose-700 dark:text-rose-300">
                            <span className="font-bold block text-rose-600 dark:text-rose-400 mb-0.5">Rejection Reason:</span>
                            {req.rejection_reason}
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="py-12 text-center text-slate-400 text-xs">
                      <FileText className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-700 mb-2" />
                      <p className="font-semibold text-slate-600 dark:text-slate-400">
                        No verification requests found
                      </p>
                      <p className="text-[11px] mt-0.5">
                        This institution has not yet submitted legal verification documents.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex items-center justify-between">
          <div className="text-[11px] text-slate-400">
            ID: <code className="font-mono">{institutionId}</code>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
