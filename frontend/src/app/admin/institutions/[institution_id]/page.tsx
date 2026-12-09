"use client";

import React, { useEffect, useState, useCallback } from "react";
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
  Shield,
  Plus,
  Trash2,
  Loader2,
  X,
} from "lucide-react";
import {
  adminService,
  AdminInstitutionDetail,
  AdminInstitutionRole,
  RoleItem,
} from "@/features/admin/services/adminService";
import { InstitutionVerificationReviewModal } from "@/features/admin/components/InstitutionVerificationReviewModal";

interface PageProps {
  params: {
    institution_id: string;
  };
}

export default function AdminInstitutionDetailPage({ params }: PageProps) {
  // Next.js 14: route params are a synchronous plain object.
  const { institution_id: institutionId } = params;
  const router = useRouter();

  const [detail, setDetail] = useState<AdminInstitutionDetail | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reviewRequestId, setReviewRequestId] = useState<string | null>(null);

  // Institution Roles state
  const [roles, setRoles] = useState<AdminInstitutionRole[]>([]);
  const [rolesLoading, setRolesLoading] = useState<boolean>(false);
  const [platformRoles, setPlatformRoles] = useState<RoleItem[]>([]);
  const [showAssignRoleModal, setShowAssignRoleModal] = useState<boolean>(false);
  const [selectedPlatformRoleId, setSelectedPlatformRoleId] = useState<number | "">("");
  const [isAssigningRole, setIsAssigningRole] = useState<boolean>(false);
  const [assignRoleError, setAssignRoleError] = useState<string | null>(null);
  const [deleteRoleError, setDeleteRoleError] = useState<string | null>(null);
  const [deletingRoleId, setDeletingRoleId] = useState<string | null>(null);

  const fetchRoles = useCallback(async () => {
    try {
      setRolesLoading(true);
      const data = await adminService.getInstitutionRoles(institutionId);
      setRoles(data);
    } catch (err: unknown) {
      console.error("Failed to load institution roles:", err);
    } finally {
      setRolesLoading(false);
    }
  }, [institutionId]);

  const handleAssignRole = async () => {
    if (!selectedPlatformRoleId) return;
    setIsAssigningRole(true);
    setAssignRoleError(null);
    try {
      await adminService.assignRoleToInstitution(institutionId, {
        platform_role_id: Number(selectedPlatformRoleId),
      });
      setShowAssignRoleModal(false);
      setSelectedPlatformRoleId("");
      await fetchRoles();
    } catch (err: unknown) {
      setAssignRoleError(err instanceof Error ? err.message : "Failed to assign role");
    } finally {
      setIsAssigningRole(false);
    }
  };

  const handleDeleteRole = async (roleId: string) => {
    if (!window.confirm("Are you sure you want to delete this role from the institution? Active educators holding this role will prevent deletion.")) {
      return;
    }
    setDeletingRoleId(roleId);
    setDeleteRoleError(null);
    try {
      await adminService.deleteInstitutionRole(institutionId, roleId);
      await fetchRoles();
    } catch (err: unknown) {
      setDeleteRoleError(err instanceof Error ? err.message : "Failed to delete role");
    } finally {
      setDeletingRoleId(null);
    }
  };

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
      fetchRoles();
      adminService.getRoles().then(setPlatformRoles).catch(() => {});
    }
  }, [institutionId, fetchDetail, fetchRoles]);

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
            <RefreshCw className="w-8 h-8 animate-spin mx-auto text-primary-hover mb-3" />
            <p className="font-semibold text-sm">Loading institution details...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4">
            <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Institution Not Found</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">{error}</p>
            <button
              onClick={() => router.push("/admin")}
              className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold"
            >
              Return to Directory
            </button>
          </div>
        ) : detail ? (
          <div className="space-y-6">
            {/* Header Card */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 md:p-8 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-orange-100 dark:bg-orange-950/50 text-primary-hover flex items-center justify-center font-bold flex-shrink-0">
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
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary shadow-xs transition-colors"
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
                  <FileText className="w-4 h-4 text-primary-hover" />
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
                  <MapPin className="w-4 h-4 text-primary-hover" />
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
                <User className="w-4 h-4 text-primary-hover" />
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

            {/* Institution Roles Card */}
            <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-primary-hover" />
                    Provisioned Roles ({roles.length})
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Platform roles assigned to this institution. Representatives can apply these roles to educators.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowAssignRoleModal(true);
                    setSelectedPlatformRoleId("");
                    setAssignRoleError(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Assign Platform Role</span>
                </button>
              </div>

              {deleteRoleError && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{deleteRoleError}</span>
                </div>
              )}

              {rolesLoading ? (
                <div className="py-8 text-center text-slate-400">
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto text-primary-hover mb-2" />
                  <p className="text-xs font-medium">Loading roles...</p>
                </div>
              ) : roles.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {roles.map((r) => {
                    const isSystem =
                      r.slug === "institution_representative" ||
                      r.slug === "institution_educator";
                    return (
                      <div
                        key={r.id}
                        className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-xs text-slate-900 dark:text-white">
                                {r.name}
                              </span>
                              <code className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                                {r.slug}
                              </code>
                              {isSystem && (
                                <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                                  (System)
                                </span>
                              )}
                            </div>
                            {r.description && (
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {r.description}
                              </p>
                            )}
                          </div>

                          {!isSystem && (
                            <button
                              type="button"
                              onClick={() => handleDeleteRole(r.id)}
                              disabled={deletingRoleId === r.id}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors disabled:opacity-50 cursor-pointer"
                            >
                              {deletingRoleId === r.id ? (
                                <Loader2 className="w-4 h-4 animate-spin text-rose-600" />
                              ) : (
                                <Trash2 className="w-4 h-4" />
                              )}
                            </button>
                          )}
                        </div>

                        <div className="text-[11px] text-slate-400 pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
                          <span>{r.permissions?.length || 0} permissions granted</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-6 text-center text-slate-400 text-xs">
                  No roles assigned to this institution.
                </div>
              )}
            </div>

            {/* Verification Requests History */}
            <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 shadow-xs">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-primary-hover" />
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
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-primary hover:bg-primary-hover text-on-primary transition-colors self-start sm:self-auto"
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

      {/* Assign Platform Role Modal */}
      {showAssignRoleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-primary-hover" />
                Assign Platform Role
              </h4>
              <button
                onClick={() => setShowAssignRoleModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Select a platform role to provision for <strong>{detail?.institution.name}</strong>.
            </p>

            {assignRoleError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-xl text-xs text-rose-700 dark:text-rose-300">
                {assignRoleError}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Platform Role
              </label>
              <select
                value={selectedPlatformRoleId}
                onChange={(e) => setSelectedPlatformRoleId(Number(e.target.value))}
                className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF6000]/20 focus:border-[#FF6000]"
              >
                <option value="" disabled>Choose a platform role...</option>
                {platformRoles.map((pr) => (
                  <option key={pr.id} value={pr.id}>
                    {pr.name} ({pr.permissions?.length || 0} permissions)
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowAssignRoleModal(false)}
                disabled={isAssigningRole}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAssignRole}
                disabled={isAssigningRole || !selectedPlatformRoleId}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold transition-all disabled:opacity-50 cursor-pointer shadow-xs"
              >
                {isAssigningRole && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Assign Role</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
