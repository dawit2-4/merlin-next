"use client";

import React, { useEffect, useState, useCallback, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Building2,
  FileText,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  Info,
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  User,
  ShieldCheck,
  RefreshCw,
  Eye,
} from "lucide-react";
import {
  adminService,
  AdminInstitutionDetail,
} from "@/features/admin/services/adminService";
import { InstitutionVerificationReviewModal } from "@/features/admin/components/InstitutionVerificationReviewModal";

interface PageProps {
  params: Promise<{
    institution_id: string;
  }>;
}

export default function AdminInstitutionDetailPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const institutionId = resolvedParams.institution_id;
  const router = useRouter();

  const [detail, setDetail] = useState<AdminInstitutionDetail | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reviewRequestId, setReviewRequestId] = useState<string | null>(null);

  const fetchDetail = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await adminService.getAdminInstitutionDetail(institutionId);
      setDetail(data);
    } catch (err: unknown) {
      console.error("Failed to load institution details:", err);
      setError(err instanceof Error ? err.message : "Failed to load institution");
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
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5" /> Verified
          </span>
        );
      case "rejected":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300">
            <XCircle className="w-3.5 h-3.5" /> Rejected
          </span>
        );
      case "under_review":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
            <Clock className="w-3.5 h-3.5" /> Under Review
          </span>
        );
      case "requires_information":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300">
            <Info className="w-3.5 h-3.5" /> Requires Info
          </span>
        );
      case "pending":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
            <AlertCircle className="w-3.5 h-3.5" /> Pending Verification
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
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
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Active
          </span>
        );
      case "suspended":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" /> Suspended
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Pending Operations
          </span>
        );
    }
  };

  const activeVerificationRequest = detail?.verification_requests?.find(
    (req) => req.status === "pending" || req.status === "under_review" || req.status === "requires_information"
  ) || detail?.verification_requests?.[0];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 p-6 md:p-10">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Back Link */}
        <Link
          href="/admin"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Admin Dashboard</span>
        </Link>

        {loading ? (
          <div className="py-24 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto text-[#FF6000] mb-3" />
            <p className="font-semibold text-sm">Loading institution details...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4">
            <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Institution Not Found</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">{error}</p>
            <button
              onClick={() => router.push("/admin")}
              className="px-4 py-2 rounded-xl bg-[#FF6000] text-white text-xs font-bold"
            >
              Return to Directory
            </button>
          </div>
        ) : detail ? (
          <div className="space-y-6">
            {/* Header Card */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 md:p-8 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-orange-100 dark:bg-orange-950/50 text-[#FF6000] flex items-center justify-center font-bold flex-shrink-0">
                  <Building2 className="w-8 h-8" />
                </div>
                <div>
                  <h1 className="text-2xl font-black text-slate-900 dark:text-white">
                    {detail.institution.name}
                  </h1>
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-2">
                    <span>Slug: <code className="font-mono text-slate-700 dark:text-slate-300">{detail.institution.slug}</code></span>
                    <span>•</span>
                    <span className="capitalize">{detail.institution.institution_type?.replace(/_/g, " ")}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {getOperationalBadge(detail.institution.status)}
                {getVerificationBadge(detail.profile?.verification_status)}
              </div>
            </div>

            {/* Action Banner if verification pending */}
            {activeVerificationRequest && activeVerificationRequest.status !== "approved" && (
              <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-2xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-3 text-xs text-amber-800 dark:text-amber-300">
                  <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                  <span>
                    This institution has an active verification application currently in{" "}
                    <strong className="capitalize">{activeVerificationRequest.status.replace(/_/g, " ")}</strong> status.
                  </span>
                </div>
                <button
                  onClick={() => setReviewRequestId(activeVerificationRequest.id)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-[#FF6000] hover:bg-[#e05500] text-white shadow-xs transition-colors"
                >
                  Review Verification
                </button>
              </div>
            )}

            {/* Profile & Legal Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Legal Info */}
              <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 shadow-xs">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#FF6000]" />
                  Legal Registration Information
                </h3>
                <div className="space-y-3 text-xs">
                  <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500">Legal Registered Name:</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {detail.profile?.legal_name || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500">Registration Number:</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {detail.profile?.registration_number || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500">Registration Date:</span>
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {detail.profile?.registration_date
                        ? new Date(detail.profile.registration_date).toLocaleDateString()
                        : "—"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-500">Institution Type:</span>
                    <span className="font-semibold capitalize text-slate-900 dark:text-white">
                      {detail.institution.institution_type?.replace(/_/g, " ")}
                    </span>
                  </div>
                </div>
              </div>

              {/* Contact & Location Info */}
              <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 shadow-xs">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#FF6000]" />
                  Contact & Campus Location
                </h3>
                <div className="space-y-3 text-xs">
                  <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500">Contact Email:</span>
                    <span className="font-medium text-slate-900 dark:text-white flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      {detail.profile?.contact_email || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500">Contact Phone:</span>
                    <span className="font-medium text-slate-900 dark:text-white flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      {detail.profile?.contact_phone || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500">Region & City:</span>
                    <span className="font-medium text-slate-900 dark:text-white">
                      {detail.profile?.region || "—"}, {detail.profile?.city || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-500">Address:</span>
                    <span className="font-medium text-slate-900 dark:text-white text-right">
                      {detail.profile?.address || "—"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Representative Card */}
            <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 shadow-xs">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <User className="w-4 h-4 text-[#FF6000]" />
                Authorized Representative
              </h3>
              {detail.representative ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                  <div>
                    <span className="text-slate-500 block mb-0.5">User Email</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {detail.representative.user?.email || "—"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block mb-0.5">Full Name</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {detail.representative.user?.first_name || detail.representative.user?.last_name
                        ? `${detail.representative.user.first_name || ""} ${detail.representative.user.last_name || ""}`.trim()
                        : "—"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block mb-0.5">Position / Dept</span>
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {detail.representative.position || "Representative"} ({detail.representative.department || "Admin"})
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block mb-0.5">Direct Phone</span>
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {detail.representative.phone_number || "—"}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-400">No representative profile attached.</p>
              )}
            </div>

            {/* Verification Requests History */}
            <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 shadow-xs">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#FF6000]" />
                Verification Requests & Document Audit Trail
              </h3>

              {detail.verification_requests && detail.verification_requests.length > 0 ? (
                <div className="space-y-4">
                  {detail.verification_requests.map((req) => (
                    <div
                      key={req.id}
                      className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-slate-900 dark:text-white">
                            Request #{req.id.slice(0, 8)}
                          </span>
                          {getVerificationBadge(req.status)}
                        </div>
                        <p className="text-[11px] text-slate-400">
                          Submitted on {new Date(req.submitted_at).toLocaleString()} by {req.submitted_by_email}
                        </p>
                        {req.review_notes && (
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                            Notes: {req.review_notes}
                          </p>
                        )}
                        {req.rejection_reason && (
                          <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                            Reason: {req.rejection_reason}
                          </p>
                        )}
                      </div>

                      <button
                        onClick={() => setReviewRequestId(req.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#FF6000] hover:bg-[#e05500] text-white transition-colors self-start sm:self-auto"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Inspect / Review</span>
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center text-slate-400 text-xs">
                  No verification applications submitted for this institution.
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>

      {/* Verification Review Modal */}
      {reviewRequestId && (
        <InstitutionVerificationReviewModal
          requestId={reviewRequestId}
          onClose={() => setReviewRequestId(null)}
          onDecisionApplied={() => {
            fetchDetail();
          }}
        />
      )}
    </div>
  );
}
