"use client";

import React, { useState } from "react";
import {
  X,
  ExternalLink,
  Download,
  FileText,
  Check,
  AlertCircle,
  GraduationCap,
  Calendar,
  Mail,
  ShieldCheck,
  FileCheck,
} from "lucide-react";

interface DocumentViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  documentUrl?: string;
  documentName?: string;
  documentType?: string;
  studentName?: string;
  studentEmail?: string;
  gradeLevel?: string;
  dateOfBirth?: string;
  verificationStatus?: string;
  onApprove?: () => Promise<void>;
  onReject?: (reason?: string) => Promise<void>;
}

export const DocumentViewerModal: React.FC<DocumentViewerModalProps> = ({
  isOpen,
  onClose,
  documentUrl,
  documentName = "Student Document",
  documentType = "Verification Certificate",
  studentName = "Student",
  studentEmail = "",
  gradeLevel = "Grade 6",
  dateOfBirth,
  verificationStatus = "pending",
  onApprove,
  onReject,
}) => {
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  if (!isOpen) return null;

  const backendOrigin = process.env.NEXT_PUBLIC_API_URL
    ? process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/v1\/?$/, "")
    : "http://localhost:8080";

  const fullUrl = documentUrl
    ? documentUrl.startsWith("http")
      ? documentUrl
      : `${backendOrigin}${documentUrl.startsWith("/") ? documentUrl : `/${documentUrl}`}`
    : "";

  const ext = documentUrl ? documentUrl.split(".").pop()?.toLowerCase() : "";
  const isImage = ext && ["png", "jpg", "jpeg", "webp", "gif"].includes(ext);
  const isPdf = ext === "pdf";

  const handleApprove = async () => {
    if (!onApprove) return;
    setActionLoading(true);
    try {
      await onApprove();
      onClose();
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!onReject) return;
    setActionLoading(true);
    try {
      await onReject(rejectReason.trim() || undefined);
      setShowRejectInput(false);
      setRejectReason("");
      onClose();
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-5xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-purple-100 dark:bg-purple-900/40 text-[#674FF5] dark:text-purple-300 flex items-center justify-center flex-shrink-0">
              <FileCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
                  {documentType}
                </h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    verificationStatus === "approved"
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                      : verificationStatus === "rejected"
                      ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400"
                      : "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400"
                  }`}
                >
                  {verificationStatus}
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate">
                File: <span className="font-mono text-slate-600 dark:text-slate-300">{documentName}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {fullUrl && (
              <>
                <a
                  href={fullUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  title="Open in new window"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
                <a
                  href={fullUrl}
                  download={documentName}
                  className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  title="Download file"
                >
                  <Download className="w-4 h-4" />
                </a>
              </>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body: Document Preview + Student Details Sidebar */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-slate-100 dark:divide-slate-800 min-h-[420px]">
          {/* Main Document Viewer Column */}
          <div className="lg:col-span-2 bg-slate-900 flex items-center justify-center p-3 relative overflow-hidden min-h-[360px]">
            {fullUrl ? (
              isImage ? (
                /* Image Preview */
                <div className="w-full h-full flex items-center justify-center overflow-auto p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={fullUrl}
                    alt={documentName}
                    className="max-h-[520px] max-w-full rounded-lg object-contain shadow-md"
                  />
                </div>
              ) : isPdf ? (
                /* PDF Embed Iframe */
                <iframe
                  src={`${fullUrl}#toolbar=1&navpanes=0`}
                  title={documentName}
                  className="w-full h-full min-h-[500px] rounded-lg border-0 bg-white"
                />
              ) : (
                /* General Document fallback */
                <div className="p-8 text-center text-slate-300 space-y-4">
                  <div className="w-16 h-16 rounded-2xl bg-slate-800 text-purple-400 flex items-center justify-center mx-auto">
                    <FileText className="w-8 h-8" />
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-white mb-1">{documentName}</h4>
                    <p className="text-xs text-slate-400">
                      This document format cannot be previewed directly inline.
                    </p>
                  </div>
                  <a
                    href={fullUrl}
                    download={documentName}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#674FF5] text-white font-bold text-xs shadow-lg hover:bg-[#583fec] transition-all"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download {documentType}</span>
                  </a>
                </div>
              )
            ) : (
              <div className="p-8 text-center text-slate-400 space-y-2">
                <AlertCircle className="w-8 h-8 mx-auto text-amber-500" />
                <p className="text-sm">No document file attached for this student profile.</p>
              </div>
            )}
          </div>

          {/* Student Info & Approval Decision Column */}
          <div className="p-6 flex flex-col justify-between bg-white dark:bg-slate-900 overflow-y-auto space-y-6">
            <div className="space-y-5">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Student Verification Details
                </span>
                <h4 className="text-lg font-black text-slate-900 dark:text-white">
                  {studentName}
                </h4>
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  <Mail className="w-3.5 h-3.5" />
                  <span>{studentEmail}</span>
                </div>
              </div>

              {/* Student Details Grid */}
              <div className="space-y-3">
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <GraduationCap className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    <span>Enrolled Grade</span>
                  </div>
                  <span className="text-xs font-bold text-purple-700 dark:text-purple-300 bg-purple-100 dark:bg-purple-950/60 px-2.5 py-0.5 rounded-lg">
                    {gradeLevel}
                  </span>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Required Certificate</span>
                  </div>
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {documentType}
                  </span>
                </div>

                {dateOfBirth && (
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <Calendar className="w-4 h-4 text-slate-400" />
                      <span>Date of Birth</span>
                    </div>
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      {new Date(dateOfBirth).toLocaleDateString()}
                    </span>
                  </div>
                )}
              </div>

              {/* Verification Assessment Tip */}
              <div className="p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/60 dark:border-blue-900/40 text-xs text-blue-900 dark:text-blue-200 leading-snug">
                <span className="font-bold block mb-0.5">Admin Review Checklist:</span>
                Verify that the certificate is authentic, matches the student&apos;s name, and confirms completion of the prerequisite grade level.
              </div>

              {/* Rejection input box if triggered */}
              {showRejectInput && (
                <div className="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 space-y-2 animate-in fade-in">
                  <label className="block text-xs font-bold text-red-800 dark:text-red-300">
                    Reason for Rejection:
                  </label>
                  <textarea
                    rows={2}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="e.g. Certificate is illegible, please upload a clear scanned copy."
                    className="w-full text-xs p-2 rounded-xl border border-red-200 dark:border-red-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-red-400"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowRejectInput(false)}
                      className="px-2.5 py-1 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={handleReject}
                      className="px-3 py-1 rounded-lg text-xs font-bold text-white bg-red-600 hover:bg-red-700 transition-colors"
                    >
                      Confirm Reject
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Decision Action Buttons */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="flex items-center gap-2">
                {!showRejectInput && onReject && (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => setShowRejectInput(true)}
                    className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 border border-red-200 dark:border-red-800/80 transition-all cursor-pointer"
                  >
                    Reject
                  </button>
                )}

                {onApprove && (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={handleApprove}
                    className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-4 h-4 stroke-[2.5]" />
                    <span>Approve Student</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
