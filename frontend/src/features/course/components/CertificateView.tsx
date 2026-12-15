"use client";

import React from "react";
import { FileText, Clock, CheckCircle2, Check, Award } from "lucide-react";
import { cn } from "@/utils/cn";
import { formatDate } from "@/utils/formatters";
import { useTranslation } from "@/i18n/LanguageContext";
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
  const { t } = useTranslation();
  const courseTitle =
    certificate.enrollment?.course?.title || t("common.course");
  const recipientName =
    learnerName && learnerName.trim() ? learnerName.trim() : t("common.learner");
  const issuedDate = formatDate(certificate.issued_at);

  return (
    <div
      className={cn(
        "flex h-full flex-col overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-white shadow-sm transition-shadow duration-150 motion-safe:hover:shadow-md",
        className
      )}
    >
      {/* Inner frame — the double-border treatment that makes the card
          read as a certificate rather than a generic panel. */}
      <div className="m-2.5 flex flex-1 flex-col rounded-[8px] border border-[#FFEDD5] px-6 py-7 text-center sm:px-8">
        {/* Brand badge */}
        <div className="mx-auto flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#FFEDD5] text-[#C2410C] ring-1 ring-[#FFB366]/70">
          <Award className="h-6 w-6" aria-hidden="true" />
        </div>

        <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.22em] text-[#C2410C]">
          {t("certificate.title")}
        </p>

        {/* Divider with center diamond */}
        <div className="mx-auto mt-5 flex w-full max-w-[220px] items-center gap-2" aria-hidden="true">
          <span className="h-px flex-1 bg-[#E2E8F0]" />
          <span className="h-1.5 w-1.5 rotate-45 bg-[#FF7A00]" />
          <span className="h-px flex-1 bg-[#E2E8F0]" />
        </div>

        <p className="mt-5 text-sm text-[#64748B]">
          {t("certificate.awardedTo")}
        </p>
        <p className="mt-1.5 break-words text-[26px] font-bold leading-8 tracking-tight text-[#1E293B]">
          {recipientName}
        </p>

        <p className="mt-4 text-sm text-[#64748B]">
          {t("certificate.forCompleting")}
        </p>
        <h3 className="mt-1.5 break-words text-xl font-bold leading-7 text-[#1E293B]">
          {courseTitle}
        </h3>
        <p className="mb-6 mt-2 text-xs text-[#64748B]">
          {t("certificate.platform")}
        </p>

        {/* Footer — real issuance record only: date + certificate number */}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-x-4 gap-y-3 border-t border-[#F1F5F9] pt-5 text-left">
          <div className="flex items-center gap-2">
            <CheckCircle2
              className="h-5 w-5 shrink-0 text-[#059669]"
              aria-hidden="true"
            />
            <span className="text-sm font-medium text-[#334155]">
              {t("certificate.issuedOn", { date: issuedDate })}
            </span>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
              {t("certificate.number")}
            </p>
            <p className="mt-0.5 break-all font-mono text-xs font-semibold text-[#475569]">
              {certificate.certificate_number}
            </p>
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
