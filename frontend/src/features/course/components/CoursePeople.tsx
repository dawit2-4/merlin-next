"use client";

import React from "react";
import { Building2, User } from "lucide-react";
import { getInitials } from "@/utils/formatters";
import { cn } from "@/utils/cn";

/**
 * Instructor / institution display, using only what the course API
 * actually returns: educator_name and institution_name. The API returns
 * no avatar, bio, logo or description for either, so those are never
 * invented — the fallback is initials + name only.
 */

export const InstructorAvatar: React.FC<{
  name?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}> = ({ name, size = "md", className }) => (
  <span
    className={cn(
      "flex shrink-0 items-center justify-center rounded-full bg-[#FFF7ED] font-bold text-[#C2410C] ring-1 ring-[#FF7A00]/20",
      size === "sm" && "h-8 w-8 text-xs",
      size === "md" && "h-12 w-12 text-sm",
      size === "lg" && "h-16 w-16 text-xl",
      className,
    )}
    aria-hidden="true"
  >
    {getInitials(name || "Educator")}
  </span>
);

export const InstructorLine: React.FC<{
  name?: string | null;
  size?: "sm" | "md" | "lg";
  showRole?: boolean;
}> = ({ name, size = "md", showRole = true }) => (
  <div className="flex min-w-0 items-center gap-2.5">
    <InstructorAvatar name={name} size={size} />
    <div className="min-w-0">
      <p className="truncate text-sm font-semibold text-[#1E293B]">
        {name || "Educator"}
      </p>
      {showRole && (
        <p className="flex items-center gap-1 text-xs text-[#64748B]">
          <User className="h-3 w-3" />
          Instructor
        </p>
      )}
    </div>
  </div>
);

export const InstitutionLine: React.FC<{
  name?: string | null;
  size?: "sm" | "md";
}> = ({ name, size = "md" }) => (
  <div className="flex min-w-0 items-center gap-2.5">
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-[8px] bg-[#F8FAFC] text-[#475569] ring-1 ring-[#E2E8F0]",
        size === "sm" ? "h-8 w-8" : "h-12 w-12",
      )}
      aria-hidden="true"
    >
      <Building2 className={size === "sm" ? "h-4 w-4" : "h-5 w-5"} />
    </span>
    <div className="min-w-0">
      <p className="text-xs text-[#64748B]">Institution</p>
      <p className="truncate text-sm font-semibold text-[#1E293B]">
        {name || "Not specified"}
      </p>
    </div>
  </div>
);

/**
 * Dedicated instructor + institution card for the course detail page
 * (and reuse on review detail / manage overview). Distinct sections,
 * real names only; no bio, avatar or logo is shown because the API
 * does not return any of those fields.
 */
export const InstructorInstitutionCard: React.FC<{
  educatorName?: string | null;
  institutionName?: string | null;
}> = ({ educatorName, institutionName }) => (
  <div className="space-y-5">
    <div>
      <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
        Instructor
      </p>
      <div className="flex items-center gap-4 rounded-[12px] bg-[#F8FAFC] p-4 ring-1 ring-[#E2E8F0]">
        <InstructorAvatar name={educatorName} size="lg" />
        <div className="min-w-0">
          <p className="truncate font-bold text-[#1E293B]">
            {educatorName || "Educator"}
          </p>
          <p className="mt-0.5 text-sm text-[#64748B]">
            Course instructor
          </p>
        </div>
      </div>
    </div>
    <div>
      <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
        Institution
      </p>
      <div className="flex items-center gap-4 rounded-[12px] bg-[#F8FAFC] p-4 ring-1 ring-[#E2E8F0]">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[12px] bg-white text-[#475569] ring-1 ring-[#E2E8F0]">
          <Building2 className="h-7 w-7" />
        </span>
        <div className="min-w-0">
          <p className="truncate font-bold text-[#1E293B]">
            {institutionName || "Not specified"}
          </p>
          <p className="mt-0.5 text-sm text-[#64748B]">
            Offering institution
          </p>
        </div>
      </div>
    </div>
  </div>
);
