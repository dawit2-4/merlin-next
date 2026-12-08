"use client";

import React, { useRef, useState } from "react";
import { UploadCloud, CheckCircle2, X, AlertCircle, FileCheck, Eye } from "lucide-react";
import { authService } from "@/features/auth/services/authService";
import { getRequiredCertificate } from "@/utils/verification";
import { ENV } from "@/config/env";

export interface DocumentUploadFieldProps {
  gradeLevel: string;
  documentUrl: string;
  documentName: string;
  documentType: string;
  onDocumentChange: (data: { url: string; name: string; type: string }) => void;
  required?: boolean;
}

export const DocumentUploadField: React.FC<DocumentUploadFieldProps> = ({
  gradeLevel,
  documentUrl,
  documentName,
  documentType,
  onDocumentChange,
  required = true,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const req = getRequiredCertificate(gradeLevel);
  const currentDocType = documentType || req.certificateName;

  const handleFileSelect = async (file: File) => {
    setError(null);

    // Validation
    if (file.size > 10 * 1024 * 1024) {
      setError("File exceeds 10MB limit. Please upload a smaller file.");
      return;
    }

    const allowedExtensions = ["pdf", "png", "jpg", "jpeg", "webp", "doc", "docx"];
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!ext || !allowedExtensions.includes(ext)) {
      setError("Supported file types: PDF, PNG, JPG, JPEG, WEBP, DOC, DOCX");
      return;
    }

    setUploading(true);
    try {
      const res = await authService.uploadDocument(file);
      onDocumentChange({
        url: res.file_url,
        name: res.file_name || file.name,
        type: req.certificateName,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to upload document. Please try again.";
      setError(msg);
    } finally {
      setUploading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleClear = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    onDocumentChange({ url: "", name: "", type: "" });
  };

  const backendOrigin = ENV.API_URL.replace(/\/api\/v1\/?$/, "");
  const fullDocUrl = documentUrl.startsWith("http")
    ? documentUrl
    : `${backendOrigin}${documentUrl.startsWith("/") ? documentUrl : `/${documentUrl}`}`;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700">
          Required Document:{" "}
          <span className="text-primary-hover normal-case font-bold">{req.certificateName}</span>
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
        <span className="text-[10px] text-slate-400 font-medium">Max 10MB (PDF, PNG, JPG)</span>
      </div>

      <p className="text-[11px] text-slate-500 leading-snug">
        {req.description} This will be reviewed and approved by an administrator.
      </p>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx"
        onChange={handleInputChange}
        className="hidden"
      />

      {/* If document already uploaded */}
      {documentUrl ? (
        <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 flex items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
              <FileCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-900 truncate">
                  {documentName || "Uploaded Document"}
                </span>
                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-200/60 text-emerald-800">
                  {currentDocType}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[10px] text-emerald-700 mt-0.5">
                <CheckCircle2 className="w-3 h-3" />
                <span>Uploaded & ready for administrator approval</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 flex-shrink-0">
            <a
              href={fullDocUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded-lg text-slate-600 hover:text-emerald-700 hover:bg-emerald-100 transition-colors"
              title="Preview document"
            >
              <Eye className="w-4 h-4" />
            </a>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-[10px] font-semibold text-primary-hover hover:underline px-2 py-1"
            >
              Replace
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
              title="Remove document"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        /* Upload Drag & Drop Box */
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => fileInputRef.current?.click()}
          className={`relative border-2 border-dashed rounded-2xl p-4 sm:p-5 text-center cursor-pointer transition-all ${
            isDragging
              ? "border-[#FF6000] bg-orange-50/60 scale-[1.01]"
              : "border-slate-200 hover:border-orange-300 hover:bg-slate-50/60 bg-white"
          }`}
        >
          {uploading ? (
            <div className="flex flex-col items-center justify-center py-2 space-y-2">
              <div className="w-7 h-7 border-2 border-[#FF6000] border-t-transparent rounded-full animate-spin" />
              <span className="text-xs font-semibold text-slate-700">Uploading {req.certificateName}...</span>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center space-y-1.5">
              <div className="w-10 h-10 rounded-2xl bg-orange-100 text-primary-hover flex items-center justify-center mb-0.5">
                <UploadCloud className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-800">
                  Click to upload{" "}
                  <span className="text-primary-hover underline">{req.certificateName}</span>
                </span>
                <span className="text-xs text-slate-400"> or drag and drop</span>
              </div>
              <p className="text-[10px] text-slate-400">
                PDF, JPG, PNG, or Word certificate from {req.priorGrade}
              </p>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="p-2 rounded-xl bg-red-50 border border-red-200 text-xs text-red-600 flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};
