"use client";

import React, { useState, useEffect } from "react";
import { Mail, X, Loader2, AlertCircle, ShieldCheck, Briefcase } from "lucide-react";
import {
  institutionService,
  InstitutionRole,
  InstitutionEducatorInvitation,
} from "@/features/institution/services/institutionService";
import { ApiError } from "@/lib/api";

interface InviteEducatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  institutionId?: string;
  onSuccess?: (inv: InstitutionEducatorInvitation) => void;
}

export const InviteEducatorModal: React.FC<InviteEducatorModalProps> = ({
  isOpen,
  onClose,
  institutionId,
  onSuccess,
}) => {
  const [email, setEmail] = useState("");
  const [membershipType, setMembershipType] = useState<"employee" | "contractor" | "guest">("employee");
  const [roles, setRoles] = useState<InstitutionRole[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<string>("");
  const [isLoadingRoles, setIsLoadingRoles] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch institution roles when modal opens
  useEffect(() => {
    if (!isOpen || !institutionId) return;

    let mounted = true;
    setIsLoadingRoles(true);
    setError(null);

    institutionService
      .getInstitutionRoles(institutionId)
      .then((data) => {
        if (!mounted) return;
        // Exclude platform admin and institution_representative from candidate educator roles
        const candidateRoles = data.filter(
          (r) => r.slug !== "institution_representative" && r.slug !== "admin"
        );
        setRoles(candidateRoles);

        // Pick default educator role if available
        const defaultRole = candidateRoles.find(
          (r) => r.slug === "institution_educator" || r.name.toLowerCase() === "educator"
        );
        if (defaultRole) {
          setSelectedRoleId(defaultRole.id);
        } else if (candidateRoles.length > 0) {
          setSelectedRoleId(candidateRoles[0].id);
        }
      })
      .catch((err) => {
        if (!mounted) return;
        console.error("Failed to fetch institution roles:", err);
      })
      .finally(() => {
        if (mounted) setIsLoadingRoles(false);
      });

    return () => {
      mounted = false;
    };
  }, [isOpen, institutionId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!institutionId) {
      setError("Institution context is missing. Please refresh and try again.");
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError("Educator email address is required.");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      setError("Please provide a valid email address (e.g. educator@example.com).");
      return;
    }

    setIsSubmitting(true);
    try {
      const inv = await institutionService.inviteEducator(institutionId, {
        email: cleanEmail,
        membership_type: membershipType,
        role_id: selectedRoleId || undefined,
      });

      setEmail("");
      setMembershipType("employee");
      onSuccess?.(inv);
      onClose();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        if (err.status === 409) {
          setError(
            err.message ||
              "An active invitation or active membership already exists for this email address."
          );
        } else if (err.status === 403) {
          setError("You do not have permission to invite educators to this institution.");
        } else {
          setError(err.message || "Failed to send invitation. Please try again.");
        }
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("An unexpected error occurred while sending the invitation.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-card border border-slate-200/80 p-6 sm:p-7 overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-100 text-primary-hover flex items-center justify-center">
              <Mail className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h3 className="font-heading font-extrabold text-base text-slate-900">
                Invite Educator
              </h3>
              <p className="text-[11px] text-slate-500">
                Send an official email invitation to join your academic institution
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors disabled:opacity-50"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200/80 flex items-start gap-2.5 text-xs text-rose-800 animate-in fade-in duration-150">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
            <div className="leading-relaxed">{error}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Educator Email Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Educator Email Address <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input
                type="email"
                required
                disabled={isSubmitting}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. educator@example.com"
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange outline-none transition-all disabled:bg-slate-50"
              />
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              An invitation token and acceptance link will be emailed to this address.
            </p>
          </div>

          {/* Membership Type */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-slate-500" />
              <span>Membership Type</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { type: "employee" as const, label: "Employee", sub: "Standard staff" },
                { type: "contractor" as const, label: "Contractor", sub: "Term-based" },
                { type: "guest" as const, label: "Guest", sub: "Visiting educator" },
              ].map((item) => (
                <button
                  key={item.type}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setMembershipType(item.type)}
                  className={`py-2 px-3 rounded-xl border text-left transition-all ${
                    membershipType === item.type
                      ? "bg-brand-orange text-on-primary border-brand-orange shadow-xs font-semibold"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50 font-medium"
                  }`}
                >
                  <div className="text-xs">{item.label}</div>
                  <div
                    className={`text-[10px] truncate ${
                      membershipType === item.type ? "text-white/80" : "text-slate-400"
                    }`}
                  >
                    {item.sub}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Institution-Scoped Role */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-slate-500" />
              <span>Assigned Institution Role</span>
            </label>
            {isLoadingRoles ? (
              <div className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-500">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Loading available roles...</span>
              </div>
            ) : roles.length > 0 ? (
              <select
                value={selectedRoleId}
                disabled={isSubmitting}
                onChange={(e) => setSelectedRoleId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 bg-white focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange outline-none transition-all disabled:bg-slate-50 cursor-pointer"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} {r.slug === "institution_educator" ? "(Default Educator Role)" : ""}
                  </option>
                ))}
              </select>
            ) : (
              <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-600">
                Default: Educator (Standard teaching permissions)
              </div>
            )}
            <p className="text-[10px] text-slate-400 mt-1">
              Role permissions are strictly scoped to your institution and will not grant system administrator rights.
            </p>
          </div>

          {/* Actions */}
          <div className="pt-3.5 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-brand-orange hover:bg-brand-orange-hover hover:text-on-primary-hover text-on-primary shadow-button transition-all disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Sending Invitation...</span>
                </>
              ) : (
                <>
                  <Mail className="w-3.5 h-3.5 stroke-[2.2]" />
                  <span>Send Invitation</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
