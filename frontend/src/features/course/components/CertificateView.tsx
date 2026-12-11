"use client";

import React from "react";
import { FileText, Clock, CheckCircle2, Check } from "lucide-react";
import { cn } from "@/utils/cn";
import type { CourseCertificate } from "@/types/course";
import type { Enrollment } from "@/types/course";

interface CertificateViewProps {
  certificate: CourseCertificate & {
    // Partial: the certificates list only attaches the course title, not
    // a full enrollment record.
    enrollment?: Partial<Enrollment> & { course?: { title: string } };
  };
  /** Real learner name from the signed-in learner's profile. When it
      cannot be retrieved the display falls back to "Learner". */
  learnerName?: string;
  className?: string;
}

export const CertificateView: React.FC<CertificateViewProps> = ({
  certificate,
  learnerName,
  className = "",
}) => {
  const courseTitle =
    certificate.enrollment?.course?.title || "Course";
  const recipientName =
    learnerName && learnerName.trim() ? learnerName.trim() : "Learner";
  const issuedDate = new Date(certificate.issued_at).toLocaleDateString();

  return (
    <div
      className={cn(
        "bg-white rounded-[12px] border border-[#E2E8F0] shadow-sm overflow-hidden",
        className
      )}
    >
      {/* Certificate header ribbon */}
      <div className="bg-[#FF7A00] px-6 py-3">
        <h2 className="text-on-primary font-bold text-lg tracking-wider">
          Certificate of Completion
        </h2>
      </div>

      {/* Certificate body */}
      <div className="p-8 sm:p-12">
        <div className="flex justify-between items-start mb-8">
          <div>
            <p className="text-slate-500 text-sm uppercase tracking-wider font-semibold">
              This certificate is awarded to
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {recipientName}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">
              Certificate No.
            </p>
            <p className="text-sm font-mono font-bold text-slate-900 mt-1">
              {certificate.certificate_number}
            </p>
          </div>
        </div>

        <div className="bg-slate-50 rounded-[12px] p-6 border border-[#E2E8F0] mb-8">
          <p className="text-slate-600 text-sm mb-2">
            for successfully completing the course
          </p>
          <h3 className="text-xl font-bold text-slate-900 mb-1">
            &ldquo;{courseTitle}&rdquo;
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            AdadiNEXT Learning Platform
          </p>
        </div>

        <div className="flex justify-between items-center pt-6 border-t border-slate-100">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span className="text-sm font-medium text-slate-700">
              Issued on {issuedDate}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

interface EnrollmentCardProps {
  enrollment: Enrollment & { course?: { title: string; slug?: string } };
  hasCertificate?: boolean;
  onViewCertificate?: () => void;
  className?: string;
}

export const EnrollmentCard: React.FC<EnrollmentCardProps> = ({
  enrollment,
  hasCertificate = false,
  onViewCertificate,
  className = "",
}) => {
  const isCompleted = enrollment.status === "completed";
  const courseTitle = enrollment.course?.title || "Course";

  return (
    <div
      className={cn(
        "bg-white rounded-[12px] border border-[#E2E8F0] shadow-sm hover:shadow-md transition-shadow",
        className
      )}
    >
      <div className="p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex-shrink-0 w-12 h-12 rounded-[12px] bg-slate-100 flex items-center justify-center text-slate-500">
            <FileText className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-bold text-slate-900 leading-tight">
              {courseTitle}
            </h3>
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
              isCompleted
                ? "bg-emerald-50 text-emerald-700"
                : "bg-blue-50 text-blue-700"
            }`}>
              {isCompleted ? (
                <>
                  <Check className="w-3 h-3" />
                  Completed
                </>
              ) : (
                <>
                  <Clock className="w-3 h-3" />
                  Active
                </>
              )}
            </span>
          </div>
        </div>

        <p className="text-sm text-slate-500 mb-6">
          {enrollment.progress}% complete
        </p>

        {/* Progress bar */}
        <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden mb-6">
          <div
            className="h-full bg-[#FF7A00] transition-all duration-500"
            style={{ width: `${enrollment.progress}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-600">
            {enrollment.progress}% {isCompleted ? "• Completed" : "• In progress"}
          </span>

          {isCompleted ? (
            <div className="flex items-center gap-2">
              {hasCertificate && onViewCertificate ? (
                <button
                  type="button"
                  onClick={onViewCertificate}
                  className="text-xs font-semibold text-primary-hover hover:underline"
                >
                  View Certificate
                </button>
              ) : (
                // Certificates are issued from the learn page once a
                // course reaches 100% — there is no issue action here.
                <span className="text-xs text-slate-400">
                  No certificate issued yet
                </span>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

interface MaterialListProps {
  materials: Array<{
    id: string;
    title: string;
    file_url: string;
    file_type: string;
    file_size: number;
  }>;
  className?: string;
}

export const MaterialList: React.FC<MaterialListProps> = ({
  materials,
  className = "",
}) => {
  if (materials.length === 0) {
    return (
      <div
        className={cn("text-center py-8 text-slate-400 text-sm", className)}
      >
        No materials available
      </div>
    );
  }

  return (
    <div className={cn("divide-y divide-slate-50", className)}>
      {materials.map((material) => (
        <div
          key={material.id}
          className="flex items-center justify-between gap-3 py-3 px-2"
        >
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 flex-shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 truncate">
                {material.title}
              </p>
              <p className="text-[10px] text-slate-400">
                {material.file_type.toUpperCase()} • {(material.file_size / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>
          </div>
          <a
            href={material.file_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-primary-hover hover:underline px-2"
          >
            Open link
          </a>
        </div>
      ))}
    </div>
  );
};
