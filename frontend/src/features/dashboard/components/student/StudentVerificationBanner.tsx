"use client";

import React, { useState } from "react";
import { Clock, AlertCircle, X } from "lucide-react";

interface StudentVerificationBannerProps {
  isVerified: boolean;
  status: string;
  notes?: string;
  documentType?: string;
  gradeLevel?: string;
}

export const StudentVerificationBanner: React.FC<StudentVerificationBannerProps> = ({
  isVerified,
  status,
  notes,
  documentType,
  gradeLevel,
}) => {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  // Pending verification
  if (!isVerified && status === "pending") {
    return (
      <div className="p-4 rounded-2xl bg-amber-50/90 border border-amber-200/80 flex items-start sm:items-center justify-between gap-3 text-amber-900 shadow-2xs animate-in fade-in">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0 text-amber-700 mt-0.5 sm:mt-0">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-amber-950 flex items-center gap-1.5 flex-wrap">
              <span>Grade Level Verification in Progress</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-200/80 text-amber-900">
                Under Admin Review
              </span>
            </h4>
            <p className="text-[11px] text-amber-800/90 mt-0.5 leading-relaxed">
              Your {documentType || "certificate"} for {gradeLevel || "your grade"} is being verified. Interactive exercises and official quizzes unlock once approved.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="text-amber-500 hover:text-amber-800 p-1 rounded-lg"
          aria-label="Dismiss banner"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  // Rejected verification
  if (!isVerified && status === "rejected") {
    return (
      <div className="p-4 rounded-2xl bg-red-50/90 border border-red-200/80 flex items-start sm:items-center justify-between gap-3 text-red-900 shadow-2xs animate-in fade-in">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0 text-red-700 mt-0.5 sm:mt-0">
            <AlertCircle className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-red-950">
              Verification Document Action Required
            </h4>
            <p className="text-[11px] text-red-800/90 mt-0.5 leading-relaxed">
              {notes ||
                "Your grade level document could not be approved. Please re-submit an official certificate to unlock curriculum materials."}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="text-red-400 hover:text-red-700 p-1 rounded-lg"
          aria-label="Dismiss banner"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return null;
};
