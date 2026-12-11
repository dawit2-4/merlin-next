/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Building2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  FileText,
  Download,
  ShieldCheck,
  X,
  Mail,
  Info,
  Check,
  AlertTriangle,
  Loader2,
  Eye,
} from "lucide-react";
import {
  adminService,
  InstitutionVerificationDetail,
  InstitutionVerificationDetailDoc,
} from "@/features/admin/services/adminService";

interface InstitutionVerificationReviewModalProps {
  requestId: string;
  onClose: () => void;
  onDecisionApplied?: () => void;
}

export const InstitutionVerificationReviewModal: React.FC<
  InstitutionVerificationReviewModalProps
> = ({ requestId, onClose, onDecisionApplied }) => {
  const [loading, setLoading] = useState(true);
  const [request, setRequest] = useState<InstitutionVerificationDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Reviewing single document state
  const [reviewingDocId, setReviewingDocId] = useState<string | null>(null);
  const [docNotes, setDocNotes] = useState<Record<string, string>>({});
  const [rejectingDocId, setRejectingDocId] = useState<string | null>(null);

  // Final decision state
  const [decisionNotes, setDecisionNotes] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [activeDecisionType, setActiveDecisionType] = useState<
    "approved" | "rejected" | "requires_information" | null
  >(null);
  const [submittingDecision, setSubmittingDecision] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Authenticated preview & download state
  const [previewDoc, setPreviewDoc] = useState<{
    url: string;
    name: string;
    mimeType: string;
  } | null>(null);
  const [previewLoadingDocId, setPreviewLoadingDocId] = useState<string | null>(null);
  const [downloadingDocId, setDownloadingDocId] = useState<string | null>(null);

  // Revoke object URL on unmount or when preview closes
  useEffect(() => {
    return () => {
      if (previewDoc?.url) {
        URL.revokeObjectURL(previewDoc.url);
      }
    };
  }, [previewDoc]);

  const handleClosePreview = () => {
    if (previewDoc?.url) {
      URL.revokeObjectURL(previewDoc.url);
    }
    setPreviewDoc(null);
  };

  const handlePreviewDocument = async (doc: InstitutionVerificationDetailDoc) => {
    try {
      setPreviewLoadingDocId(doc.id);
      setError(null);
      const res = await adminService.downloadInstitutionDocument(doc.id);
      const blobUrl = URL.createObjectURL(res.blob);
      setPreviewDoc({
        url: blobUrl,
        name: doc.document_name,
        mimeType: doc.mime_type || res.contentType,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load document for preview";
      setError(msg);
    } finally {
      setPreviewLoadingDocId(null);
    }
  };

  const handleDownloadDocument = async (doc: InstitutionVerificationDetailDoc) => {
    try {
      setDownloadingDocId(doc.id);
      setError(null);
      const res = await adminService.downloadInstitutionDocument(doc.id);
      const blobUrl = URL.createObjectURL(res.blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = res.filename || doc.document_name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to download document";
      setError(msg);
    } finally {
      setDownloadingDocId(null);
    }
  };

  const fetchDetails = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await adminService.getInstitutionVerificationDetail(requestId);
      setRequest(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load request details";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [requestId]);

  useEffect(() => {
    if (requestId) {
      fetchDetails();
    }
  }, [requestId, fetchDetails]);

  const handleDocumentReview = async (
    doc: InstitutionVerificationDetailDoc,
    status: "approved" | "rejected"
  ) => {
    try {
      setReviewingDocId(doc.id);
      setError(null);
      const notes = docNotes[doc.id] || "";
      if (status === "rejected" && !notes.trim()) {
        setError(`Please provide rejection notes for ${doc.document_name}`);
        return;
      }
      await adminService.reviewInstitutionDocument(doc.id, status, notes);
      setRejectingDocId(null);
      setSuccessToast(`Document ${status === "approved" ? "approved" : "rejected"} successfully`);
      setTimeout(() => setSuccessToast(null), 3000);
      await fetchDetails();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to review document";
      setError(msg);
    } finally {
      setReviewingDocId(null);
    }
  };

  const handleApplyFinalDecision = async () => {
    if (!activeDecisionType) return;

    if (activeDecisionType === "rejected" && !rejectionReason.trim()) {
      setError("Please provide a rejection reason.");
      return;
    }
    if (activeDecisionType === "requires_information" && !decisionNotes.trim()) {
      setError("Please describe the additional information required.");
      return;
    }

    try {
      setSubmittingDecision(true);
      setError(null);
      await adminService.applyInstitutionVerificationDecision(
        requestId,
        activeDecisionType,
        decisionNotes,
        rejectionReason
      );
      setSuccessToast(`Institution verification decision "${activeDecisionType}" applied successfully!`);
      setTimeout(() => {
        if (onDecisionApplied) onDecisionApplied();
        onClose();
      }, 1200);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to apply final decision";
      setError(msg);
    } finally {
      setSubmittingDecision(false);
    }
  };

  const documents = request?.documents || [];
  const allDocsApproved =
    documents.length >= 2 &&
    documents.every((d) => d.review_status === "approved" || d.review_status === "accepted");

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5" /> Approved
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
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
            <AlertCircle className="w-3.5 h-3.5" /> Pending
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-950/50 flex items-center justify-center text-primary-hover">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {request?.institution?.name || "Institution Verification Review"}
                </h2>
                {request && getStatusBadge(request.status)}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Request Ref: <span className="font-mono text-slate-700 dark:text-slate-300">{requestId}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin text-primary-hover mb-3" />
              <p className="text-sm">Loading verification details...</p>
            </div>
          ) : error && !request ? (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-sm flex items-center gap-3">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          ) : request ? (
            <>
              {error && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {successToast && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span>{successToast}</span>
                </div>
              )}

              {/* Institution & Submitter Profile Overview */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Institution Profile Card */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                    <Building2 className="w-4 h-4 text-primary-hover" />
                    <span>Institution Information</span>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between py-1 border-b border-slate-200/50 dark:border-slate-700/50">
                      <span className="text-slate-500">Legal Name:</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {request.institution?.profile?.legal_name || "—"}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/50 dark:border-slate-700/50">
                      <span className="text-slate-500">Registration Number:</span>
                      <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                        {request.institution?.profile?.registration_number || "—"}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/50 dark:border-slate-700/50">
                      <span className="text-slate-500">Institution Type:</span>
                      <span className="capitalize font-semibold text-slate-800 dark:text-slate-200">
                        {request.institution?.institution_type?.replace(/_/g, " ") || "—"}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/50 dark:border-slate-700/50">
                      <span className="text-slate-500">Registration Date:</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {request.institution?.profile?.registration_date
                          ? new Date(request.institution.profile.registration_date).toLocaleDateString()
                          : "—"}
                      </span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500">Location:</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 text-right">
                        {[request.institution?.profile?.city, request.institution?.profile?.region]
                          .filter(Boolean)
                          .join(", ") || "—"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Submitter & Contact Card */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                    <Mail className="w-4 h-4 text-blue-500" />
                    <span>Representative & Contact</span>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between py-1 border-b border-slate-200/50 dark:border-slate-700/50">
                      <span className="text-slate-500">Submitted By:</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {request.submitted_by_email}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/50 dark:border-slate-700/50">
                      <span className="text-slate-500">Contact Email:</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {request.institution?.profile?.contact_email || "—"}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/50 dark:border-slate-700/50">
                      <span className="text-slate-500">Contact Phone:</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {request.institution?.profile?.contact_phone || "—"}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/50 dark:border-slate-700/50">
                      <span className="text-slate-500">Submitted At:</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {request.submitted_at
                          ? new Date(request.submitted_at).toLocaleString()
                          : "—"}
                      </span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500">Address:</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 text-right truncate max-w-[200px]">
                        {request.institution?.profile?.address || "—"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Documents Review Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-purple-500" />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Verification Documents ({documents.length})
                    </h3>
                  </div>
                  <span className="text-xs text-slate-500">
                    Both documents must be individually approved before granting final verification.
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {documents.map((doc) => {
                    const isRejecting = rejectingDocId === doc.id;
                    const isProcessing = reviewingDocId === doc.id;
                    const isApproved =
                      doc.review_status === "approved" || doc.review_status === "accepted";
                    const isRejected = doc.review_status === "rejected";

                    return (
                      <div
                        key={doc.id}
                        className={`p-4 rounded-2xl border transition-all ${
                          isApproved
                            ? "bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60"
                            : isRejected
                            ? "bg-rose-50/40 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/60"
                            : "bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 shadow-xs"
                        }`}
                      >
                        {/* Doc header */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-900/40 flex items-center justify-center text-purple-600 dark:text-purple-300">
                              <FileText className="w-5 h-5" />
                            </div>
                            <div>
                              <h4 className="text-xs font-bold text-slate-900 dark:text-white capitalize">
                                {doc.document_type.replace(/_/g, " ")}
                              </h4>
                              <p className="text-[11px] text-slate-500 truncate max-w-[200px]">
                                {doc.document_name}
                              </p>
                            </div>
                          </div>
                          {getStatusBadge(doc.review_status)}
                        </div>

                        {/* Metadata */}
                        <div className="mt-3 pt-3 border-t border-slate-200/60 dark:border-slate-700/60 space-y-1.5 text-[11px]">
                          <div className="flex justify-between">
                            <span className="text-slate-500">Issuing Authority:</span>
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              {doc.issuing_authority || "—"}
                            </span>
                          </div>
                          {doc.document_number && (
                            <div className="flex justify-between">
                              <span className="text-slate-500">Document No:</span>
                              <span className="font-mono text-slate-700 dark:text-slate-300">
                                {doc.document_number}
                              </span>
                            </div>
                          )}
                          <div className="flex justify-between">
                            <span className="text-slate-500">Issue / Expiry:</span>
                            <span className="text-slate-700 dark:text-slate-300">
                              {doc.issue_date ? new Date(doc.issue_date).toLocaleDateString() : "—"}{" "}
                              / {doc.expiry_date ? new Date(doc.expiry_date).toLocaleDateString() : "No Expiry"}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">File Info:</span>
                            <span className="text-slate-700 dark:text-slate-300">
                              {doc.mime_type} • {(doc.file_size / (1024 * 1024)).toFixed(2)} MB
                            </span>
                          </div>
                          {doc.review_notes && (
                            <div className="mt-2 p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px]">
                              <span className="font-bold">Reviewer Note:</span> {doc.review_notes}
                            </div>
                          )}
                        </div>

                        {/* Document Actions */}
                        <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={previewLoadingDocId === doc.id}
                              onClick={() => handlePreviewDocument(doc)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
                            >
                              {previewLoadingDocId === doc.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-primary-hover" />
                              ) : (
                                <Eye className="w-3.5 h-3.5 text-blue-500" />
                              )}
                              <span>Preview</span>
                            </button>

                            <button
                              type="button"
                              disabled={downloadingDocId === doc.id}
                              onClick={() => handleDownloadDocument(doc)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
                            >
                              {downloadingDocId === doc.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-primary-hover" />
                              ) : (
                                <Download className="w-3.5 h-3.5 text-emerald-500" />
                              )}
                              <span>Download</span>
                            </button>
                          </div>

                          {/* Review Buttons if request not finalized */}
                          {request.status !== "approved" && request.status !== "rejected" && (
                            <div className="flex items-center gap-2">
                              {!isApproved && (
                                <button
                                  type="button"
                                  disabled={isProcessing}
                                  onClick={() => handleDocumentReview(doc, "approved")}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors disabled:opacity-50"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Approve</span>
                                </button>
                              )}
                              {!isRejected && (
                                <button
                                  type="button"
                                  disabled={isProcessing}
                                  onClick={() => setRejectingDocId(isRejecting ? null : doc.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-300 transition-colors disabled:opacity-50"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  <span>Reject</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Rejection Notes Inline Form */}
                        {isRejecting && (
                          <div className="mt-3 p-3 rounded-xl bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 space-y-2">
                            <label className="block text-[11px] font-bold text-rose-800 dark:text-rose-300">
                              Reason for rejecting this document:
                            </label>
                            <textarea
                              rows={2}
                              value={docNotes[doc.id] || ""}
                              onChange={(e) =>
                                setDocNotes({ ...docNotes, [doc.id]: e.target.value })
                              }
                              placeholder="e.g. Expired document, blur/unreadable text, or authority mismatch..."
                              className="w-full text-xs p-2 rounded-lg border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-1 focus:ring-rose-500"
                            />
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setRejectingDocId(null)}
                                className="px-2 py-1 text-xs text-slate-600 dark:text-slate-400 hover:underline"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={isProcessing}
                                onClick={() => handleDocumentReview(doc, "rejected")}
                                className="px-3 py-1 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white"
                              >
                                Confirm Rejection
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Final Decision Section */}
              {request.status !== "approved" && request.status !== "rejected" ? (
                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-primary-hover" />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Final Verification Decision
                    </h3>
                  </div>

                  {!allDocsApproved && (
                    <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                      <span>
                        To approve this institution, all submitted verification documents must first be reviewed and approved.
                      </span>
                    </div>
                  )}

                  {/* Decision Type Buttons */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <button
                      type="button"
                      disabled={!allDocsApproved || submittingDecision}
                      onClick={() => setActiveDecisionType("approved")}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        activeDecisionType === "approved"
                          ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 ring-1 ring-emerald-500"
                          : allDocsApproved
                          ? "border-slate-200 dark:border-slate-700 hover:border-emerald-300 bg-white dark:bg-slate-800"
                          : "opacity-50 cursor-not-allowed border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/20"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          Approve Institution
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-1">
                        Grants full verified status and unlocks institution management.
                      </p>
                    </button>

                    <button
                      type="button"
                      disabled={submittingDecision}
                      onClick={() => setActiveDecisionType("requires_information")}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        activeDecisionType === "requires_information"
                          ? "border-purple-500 bg-purple-50 dark:bg-purple-950/40 ring-1 ring-purple-500"
                          : "border-slate-200 dark:border-slate-700 hover:border-purple-300 bg-white dark:bg-slate-800"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Info className="w-4 h-4 text-purple-500" />
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          Request Info
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-1">
                        Asks the representative to update documents or provide details.
                      </p>
                    </button>

                    <button
                      type="button"
                      disabled={submittingDecision}
                      onClick={() => setActiveDecisionType("rejected")}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        activeDecisionType === "rejected"
                          ? "border-rose-500 bg-rose-50 dark:bg-rose-950/40 ring-1 ring-rose-500"
                          : "border-slate-200 dark:border-slate-700 hover:border-rose-300 bg-white dark:bg-slate-800"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <XCircle className="w-4 h-4 text-rose-500" />
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          Reject Request
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-1">
                        Declines verification application with formal feedback reason.
                      </p>
                    </button>
                  </div>

                  {/* Decision Form Fields */}
                  {activeDecisionType && (
                    <div className="mt-3 space-y-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                      {activeDecisionType === "rejected" && (
                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Rejection Reason (Required) <span className="text-rose-500">*</span>
                          </label>
                          <textarea
                            rows={3}
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            placeholder="State clearly why the institution verification cannot be approved..."
                            className="w-full text-xs p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-[#FF6000]"
                          />
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                          {activeDecisionType === "requires_information"
                            ? "Requested Information / Notes (Required)"
                            : "Internal Review Notes (Optional)"}
                          {activeDecisionType === "requires_information" && (
                            <span className="text-rose-500"> *</span>
                          )}
                        </label>
                        <textarea
                          rows={2}
                          value={decisionNotes}
                          onChange={(e) => setDecisionNotes(e.target.value)}
                          placeholder="Provide additional context or administrator notes..."
                          className="w-full text-xs p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-[#FF6000]"
                        />
                      </div>

                      <div className="flex justify-end gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => setActiveDecisionType(null)}
                          className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={submittingDecision}
                          onClick={handleApplyFinalDecision}
                          className={`px-5 py-2 rounded-xl text-xs font-bold text-white shadow-sm flex items-center gap-2 transition-colors ${
                            activeDecisionType === "approved"
                              ? "bg-emerald-600 hover:bg-emerald-700"
                              : activeDecisionType === "rejected"
                              ? "bg-rose-600 hover:bg-rose-700"
                              : "bg-purple-600 hover:bg-purple-700"
                          }`}
                        >
                          {submittingDecision && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          <span>Confirm & Apply Decision</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      Verification Finalized
                    </h3>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    This request has already been finalized as{" "}
                    <span className="font-semibold">{request.status}</span>.
                    {request.rejection_reason && (
                      <span className="block mt-1">Reason: {request.rejection_reason}</span>
                    )}
                    {request.review_notes && (
                      <span className="block mt-1">Notes: {request.review_notes}</span>
                    )}
                  </p>
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
          <span className="text-xs text-slate-400">
            Platform Administrator Review Console
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            Close
          </button>
        </div>
      </div>

      {/* Nested Document Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs">
          <div className="relative w-full max-w-5xl h-[88vh] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
            {/* Preview Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-3 min-w-0">
                <FileText className="w-5 h-5 text-purple-600 flex-shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {previewDoc.name}
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    {previewDoc.mimeType}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={previewDoc.url}
                  download={previewDoc.name}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-primary text-on-primary hover:bg-primary-hover transition-colors shadow-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
                <button
                  type="button"
                  onClick={handleClosePreview}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Preview Content */}
            <div className="flex-1 bg-slate-100 dark:bg-slate-950 p-4 overflow-hidden flex items-center justify-center">
              {previewDoc.mimeType.includes("pdf") || previewDoc.name.toLowerCase().endsWith(".pdf") ? (
                <iframe
                  src={previewDoc.url}
                  className="w-full h-full rounded-2xl border border-slate-300 dark:border-slate-800 bg-white"
                  title={previewDoc.name}
                />
              ) : previewDoc.mimeType.startsWith("image/") || /\.(jpg|jpeg|png|webp)$/i.test(previewDoc.name) ? (
                <div className="w-full h-full flex items-center justify-center overflow-auto p-2">
                  <img
                    src={previewDoc.url}
                    alt={previewDoc.name}
                    className="max-w-full max-h-full object-contain rounded-xl shadow-lg border border-slate-200 dark:border-slate-800"
                  />
                </div>
              ) : (
                <div className="text-center p-8 text-slate-500">
                  <FileText className="w-12 h-12 mx-auto text-slate-400 mb-2" />
                  <p className="text-sm font-semibold">In-browser preview is not supported for this file format</p>
                  <p className="text-xs text-slate-400 mt-1">Please use the Download button above to inspect this document.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
