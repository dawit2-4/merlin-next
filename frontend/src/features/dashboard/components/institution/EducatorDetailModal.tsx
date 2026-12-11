"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Mail,
  Phone,
  Calendar,
  Building,
  Briefcase,
  Award,
  AlertTriangle,
  PauseCircle,
  PlayCircle,
  UserX,
  ShieldCheck,
  Loader2,
  FileText,
  AlertCircle,
  ChevronDown,
} from "lucide-react";
import {
  InstitutionMember,
  InstitutionRole,
  institutionService,
} from "@/features/institution/services/institutionService";

interface EducatorDetailModalProps {
  member: InstitutionMember | null;
  institutionId?: string;
  onClose: () => void;
  onMemberUpdated?: (updatedMember: InstitutionMember) => void;
  showToast?: (msg: string, type?: "success" | "info") => void;
  initialConfirmAction?: "suspend" | "revoke" | "reactivate" | null;
  initialChangeRole?: boolean;
}

export const EducatorDetailModal: React.FC<EducatorDetailModalProps> = ({
  member,
  institutionId,
  onClose,
  onMemberUpdated,
  showToast,
  initialConfirmAction = null,
  initialChangeRole = false,
}) => {
  const [currentMember, setCurrentMember] = useState<InstitutionMember | null>(member);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Active confirmation dialog: null | "suspend" | "revoke" | "reactivate"
  const [confirmAction, setConfirmAction] = useState<"suspend" | "revoke" | "reactivate" | null>(
    initialConfirmAction
  );
  const [actionReason, setActionReason] = useState<string>("");
  const [selectedModule, setSelectedModule] = useState<string>("all");
  const [institutionRoles, setInstitutionRoles] = useState<InstitutionRole[]>([]);
  const [isChangingRole, setIsChangingRole] = useState(initialChangeRole);
  const [selectedRoleId, setSelectedRoleId] = useState<string>("");
  const [isSubmittingRole, setIsSubmittingRole] = useState(false);
  const [roleError, setRoleError] = useState<string | null>(null);

  useEffect(() => {
    if (!institutionId) return;
    institutionService
      .getInstitutionRoles(institutionId)
      .then((roles) => setInstitutionRoles(roles))
      .catch(() => {});
  }, [institutionId]);

  useEffect(() => {
    setCurrentMember(member);
    setConfirmAction(initialConfirmAction || null);
    setIsChangingRole(Boolean(initialChangeRole));
    setActionReason("");
    setActionError(null);
  }, [member, initialConfirmAction, initialChangeRole]);

  // When changing role is initialized, pick current member role
  useEffect(() => {
    if (isChangingRole && currentMember && institutionRoles.length > 0 && !selectedRoleId) {
      const memberRoleIds = new Set(currentMember.roles?.map((r) => r.id) || []);
      const matched =
        institutionRoles.find((r) => memberRoleIds.has(r.id)) ||
        institutionRoles.find((r) => r.slug === "institution_educator");
      if (matched) {
        setSelectedRoleId(matched.id);
      }
    }
  }, [isChangingRole, currentMember, institutionRoles, selectedRoleId]);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (confirmAction) {
          setConfirmAction(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [confirmAction, onClose]);

  // Find educator role and permissions from institution_roles model
  const educatorRole = React.useMemo(() => {
    if (!currentMember) return null;
    const memberRoleIds = new Set(currentMember.roles?.map((r) => r.id) || []);
    return (
      institutionRoles.find((r) => memberRoleIds.has(r.id)) ||
      institutionRoles.find((r) => r.slug === "institution_educator") ||
      null
    );
  }, [currentMember, institutionRoles]);

  const educatorPermissions = React.useMemo(() => {
    return educatorRole?.permissions || [];
  }, [educatorRole]);

  const educatorModules = React.useMemo(() => {
    const set = new Set<string>();
    educatorPermissions.forEach((p) => {
      if (p.module) set.add(p.module);
    });
    return Array.from(set).sort();
  }, [educatorPermissions]);

  const filteredEducatorPermissions = React.useMemo(() => {
    if (selectedModule === "all") return educatorPermissions;
    return educatorPermissions.filter((p) => p.module === selectedModule);
  }, [educatorPermissions, selectedModule]);

  if (!currentMember) return null;

  const isRepresentative = currentMember.roles?.some(
    (r) => r.slug === "institution_representative"
  );

  const joinedDateStr = currentMember.joined_at
    ? new Date(currentMember.joined_at).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : currentMember.created_at
    ? new Date(currentMember.created_at).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "Recently joined";

  const endedDateStr = currentMember.ended_at
    ? new Date(currentMember.ended_at).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : null;

  const getStatusBadge = (status: InstitutionMember["status"]) => {
    switch (status) {
      case "active":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Active Member</span>
          </span>
        );
      case "suspended":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200/60">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            <span>Suspended</span>
          </span>
        );
      case "revoked":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/60">
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            <span>Revoked</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
            <span>{status}</span>
          </span>
        );
    }
  };

  const handleExecuteStatusChange = async (
    targetStatus: "active" | "suspended" | "revoked"
  ) => {
    if (!institutionId || !currentMember) return;
    setIsSubmitting(true);
    setActionError(null);

    try {
      await institutionService.updateMemberStatus(
        institutionId,
        currentMember.id,
        targetStatus,
        actionReason
      );

      const updated: InstitutionMember = {
        ...currentMember,
        status: targetStatus,
        reason: actionReason.trim() ? actionReason.trim() : targetStatus === "active" ? null : currentMember.reason,
        ended_at: targetStatus === "suspended" || targetStatus === "revoked" ? new Date().toISOString() : null,
      };

      setCurrentMember(updated);
      onMemberUpdated?.(updated);

      const actionWord =
        targetStatus === "suspended"
          ? "suspended"
          : targetStatus === "revoked"
          ? "revoked"
          : "reactivated";

      showToast?.(
        `${currentMember.name || currentMember.email} has been successfully ${actionWord}.`
      );

      setConfirmAction(null);
      setActionReason("");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update status";
      setActionError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAssignRole = async () => {
    if (!institutionId || !currentMember || !selectedRoleId) return;
    setIsSubmittingRole(true);
    setRoleError(null);
    try {
      const updated = await institutionService.assignMemberRole(
        institutionId,
        currentMember.id,
        selectedRoleId
      );
      setCurrentMember(updated);
      onMemberUpdated?.(updated);
      setIsChangingRole(false);
      showToast?.(
        `Role updated to "${updated.primary_role}" successfully.`,
        "success"
      );
    } catch (err: unknown) {
      setRoleError(err instanceof Error ? err.message : "Failed to update role");
    } finally {
      setIsSubmittingRole(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-6 right-6 p-2 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Profile Section */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pb-6 border-b border-slate-100">
          <div className="relative">
            {currentMember.avatar_url ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={currentMember.avatar_url}
                alt={currentMember.name}
                className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shadow-xs"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-orange to-amber-500 text-white font-heading font-extrabold text-2xl flex items-center justify-center shadow-md">
                {(currentMember.name || currentMember.email).charAt(0).toUpperCase()}
              </div>
            )}
            {isRepresentative && (
              <span
                title="Primary Institution Representative"
                className="absolute -bottom-1 -right-1 bg-amber-500 text-on-primary p-1 rounded-full shadow-xs"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
              </span>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-heading font-extrabold text-xl text-slate-900 truncate">
                {currentMember.name || "Educator"}
              </h3>
              {getStatusBadge(currentMember.status)}
              {isRepresentative && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100/70 text-amber-800">
                  <ShieldCheck className="w-3 h-3 text-amber-600" />
                  <span>Representative</span>
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 font-medium mt-1 truncate">
              {currentMember.email}
            </p>
            {currentMember.headline && (
              <p className="text-xs text-primary-hover font-semibold mt-1">
                {currentMember.headline}
              </p>
            )}
          </div>
        </div>

        {/* Status Alert Reason Banner if Suspended or Revoked */}
        {currentMember.reason && (currentMember.status === "suspended" || currentMember.status === "revoked") && (
          <div className="mt-5 p-4 rounded-2xl bg-amber-50/80 border border-amber-200/80 flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900">
              <p className="font-semibold">
                {currentMember.status === "suspended" ? "Suspension Reason / Note:" : "Revocation Reason / Note:"}
              </p>
              <p className="mt-0.5 text-amber-800 leading-relaxed">{currentMember.reason}</p>
            </div>
          </div>
        )}

        {/* Action Error Banner */}
        {actionError && (
          <div className="mt-5 p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-xs text-rose-700">
            <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold">Action Failed</p>
              <p className="mt-0.5">{actionError}</p>
            </div>
          </div>
        )}

        {/* Metadata Grid */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Institution Role */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-3">
            <div className="p-2 rounded-xl bg-orange-100/60 text-primary-hover">
              <Award className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Institution Role
                </span>
                {!isRepresentative && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsChangingRole(!isChangingRole);
                      setSelectedRoleId(educatorRole?.id || "");
                      setRoleError(null);
                    }}
                    className="text-[11px] font-bold text-primary-hover hover:text-[#e05500] hover:underline cursor-pointer"
                  >
                    {isChangingRole ? "Cancel" : "Change Role"}
                  </button>
                )}
              </div>

              {!isChangingRole ? (
                <>
                  <p className="text-xs font-bold text-slate-800 mt-0.5 truncate">
                    {currentMember.primary_role}
                  </p>
                  {currentMember.roles?.length > 1 && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {currentMember.roles.map((r) => (
                        <span
                          key={r.id || r.slug}
                          className="px-2 py-0.5 text-[10px] font-medium bg-white rounded-md border border-slate-200 text-slate-600"
                        >
                          {r.name}
                        </span>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="mt-2 space-y-2">
                  <div className="relative">
                    <select
                      value={selectedRoleId}
                      onChange={(e) => setSelectedRoleId(e.target.value)}
                      className="w-full appearance-none pl-3 pr-8 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange cursor-pointer shadow-2xs"
                    >
                      <option value="" disabled>Select Role</option>
                      {institutionRoles
                        .filter((r) => r.slug !== "institution_representative")
                        .map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name} ({r.permissions?.length || 0} permissions)
                          </option>
                        ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>

                  {roleError && (
                    <p className="text-[11px] text-rose-600 font-medium">{roleError}</p>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleAssignRole}
                      disabled={isSubmittingRole || !selectedRoleId}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-brand-orange hover:bg-primary-hover text-on-primary text-xs font-bold transition-all disabled:opacity-50 cursor-pointer shadow-2xs"
                    >
                      {isSubmittingRole && <Loader2 className="w-3 h-3 animate-spin" />}
                      <span>Save Role</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsChangingRole(false);
                        setRoleError(null);
                      }}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold transition-all cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Membership Type */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-3">
            <div className="p-2 rounded-xl bg-blue-100/60 text-blue-600">
              <Briefcase className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Membership Type
              </span>
              <p className="text-xs font-bold text-slate-800 mt-0.5 capitalize">
                {currentMember.membership_type}
              </p>
              <span className="text-[11px] text-slate-400">
                Scoped to this institution
              </span>
            </div>
          </div>

          {/* Email */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-3">
            <div className="p-2 rounded-xl bg-slate-200/70 text-slate-600">
              <Mail className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Email Address
              </span>
              <p className="text-xs font-semibold text-slate-800 mt-0.5 truncate">
                {currentMember.email}
              </p>
            </div>
          </div>

          {/* Phone Number */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-3">
            <div className="p-2 rounded-xl bg-slate-200/70 text-slate-600">
              <Phone className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Phone Number
              </span>
              <p className="text-xs font-semibold text-slate-800 mt-0.5">
                {currentMember.phone || (
                  <span className="text-slate-400 italic">Not provided</span>
                )}
              </p>
            </div>
          </div>

          {/* Department / Subject */}
          {currentMember.department && (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-3">
              <div className="p-2 rounded-xl bg-slate-200/70 text-slate-600">
                <Building className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Department / Specialization
                </span>
                <p className="text-xs font-semibold text-slate-800 mt-0.5">
                  {currentMember.department}
                </p>
              </div>
            </div>
          )}

          {/* Joined Date */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-3">
            <div className="p-2 rounded-xl bg-slate-200/70 text-slate-600">
              <Calendar className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Date Joined
              </span>
              <p className="text-xs font-semibold text-slate-800 mt-0.5">
                {joinedDateStr}
              </p>
              {endedDateStr && (
                <p className="text-[11px] text-rose-500 mt-0.5">
                  Ended: {endedDateStr}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Bio & Professional Info */}
        {(currentMember.bio || currentMember.qualification_summary) && (
          <div className="mt-5 space-y-3">
            {currentMember.qualification_summary && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold">
                  <FileText className="w-4 h-4 text-primary-hover" />
                  <span>Qualification Summary</span>
                </div>
                <p className="text-xs text-slate-700 mt-1 leading-relaxed whitespace-pre-line">
                  {currentMember.qualification_summary}
                </p>
              </div>
            )}

            {currentMember.bio && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold">
                  <FileText className="w-4 h-4 text-primary-hover" />
                  <span>Educator Bio</span>
                </div>
                <p className="text-xs text-slate-700 mt-1 leading-relaxed whitespace-pre-line">
                  {currentMember.bio}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Role Permissions Section (from institution_roles model) */}
        {educatorPermissions.length > 0 && (
          <div className="mt-5 p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-slate-800 text-xs font-bold">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                <span>Role Permissions ({educatorRole?.name || currentMember.primary_role})</span>
              </div>

              {/* Module Selection Drop Down Menu */}
              <div className="relative min-w-[200px]">
                <select
                  value={selectedModule}
                  onChange={(e) => setSelectedModule(e.target.value)}
                  className="w-full appearance-none pl-3 pr-8 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all cursor-pointer shadow-2xs"
                >
                  <option value="all">All Modules ({educatorPermissions.length})</option>
                  {educatorModules.map((mod) => (
                    <option key={mod} value={mod}>
                      {mod.charAt(0).toUpperCase() + mod.slice(1)} (
                      {educatorPermissions.filter((p) => p.module === mod).length})
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {filteredEducatorPermissions.map((perm) => (
                <div
                  key={perm.id}
                  className="p-2.5 rounded-xl bg-white border border-slate-200/80 flex items-center justify-between gap-2 shadow-2xs"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-[11px] font-semibold text-slate-800 block truncate">
                      {perm.code}
                    </span>
                    <span className="text-[10px] text-slate-400 truncate block">
                      {perm.description || perm.module}
                    </span>
                  </div>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                    Active
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Confirmation Sub-panel for Suspend / Revoke / Reactivate */}
        {confirmAction && (
          <div className="mt-6 p-5 rounded-2xl border bg-slate-50/80 animate-in fade-in duration-200">
            {confirmAction === "suspend" && (
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-xl bg-amber-100 text-amber-700">
                    <PauseCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-heading font-bold text-sm text-slate-900">
                      Suspend Educator Membership
                    </h4>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      Suspending <strong>{currentMember.name || currentMember.email}</strong> will immediately disable their access to this institution&apos;s courses, grades, and administrative tools. Their global platform account and any other institutions remain intact.
                    </p>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="suspend-reason"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Reason for Suspension (Optional)
                  </label>
                  <textarea
                    id="suspend-reason"
                    rows={2}
                    value={actionReason}
                    onChange={(e) => setActionReason(e.target.value)}
                    placeholder="e.g. Sabbatical leave, administrative review..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 placeholder:text-slate-400"
                  />
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmAction(null);
                      setActionReason("");
                    }}
                    disabled={isSubmitting}
                    className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExecuteStatusChange("suspended")}
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-warning-tint text-on-warning-tint border border-warning/40 text-xs font-bold shadow-xs transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <PauseCircle className="w-4 h-4" />
                    )}
                    <span>Confirm Suspension</span>
                  </button>
                </div>
              </div>
            )}

            {confirmAction === "revoke" && (
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-xl bg-rose-100 text-rose-700">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-heading font-bold text-sm text-rose-900">
                      Revoke Educator Membership
                    </h4>
                    <p className="text-xs text-rose-700/90 mt-1 leading-relaxed">
                      <strong>Warning:</strong> Revoking membership permanently ends <strong>{currentMember.name || currentMember.email}</strong>&apos;s affiliation with this institution. This membership cannot be reactivated and will be retained strictly for historical auditing purposes.
                    </p>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="revoke-reason"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Reason for Revocation (Optional)
                  </label>
                  <textarea
                    id="revoke-reason"
                    rows={2}
                    value={actionReason}
                    onChange={(e) => setActionReason(e.target.value)}
                    placeholder="e.g. Contract terminated, resignation, policy violation..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-rose-200 text-xs text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 placeholder:text-slate-400"
                  />
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmAction(null);
                      setActionReason("");
                    }}
                    disabled={isSubmitting}
                    className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExecuteStatusChange("revoked")}
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <UserX className="w-4 h-4" />
                    )}
                    <span>Confirm Revocation</span>
                  </button>
                </div>
              </div>
            )}

            {confirmAction === "reactivate" && (
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
                    <PlayCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-heading font-bold text-sm text-slate-900">
                      Reactivate Educator Membership
                    </h4>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      Reactivating <strong>{currentMember.name || currentMember.email}</strong> will restore their access to this institution&apos;s resources, classes, and educator dashboard.
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setConfirmAction(null)}
                    disabled={isSubmitting}
                    className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExecuteStatusChange("active")}
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <PlayCircle className="w-4 h-4" />
                    )}
                    <span>Confirm Reactivation</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer Actions (when confirmation subpanel is not active) */}
        {!confirmAction && (
          <div className="mt-8 pt-5 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-400">
              {isRepresentative ? (
                <span>Primary institution representative cannot be suspended or revoked.</span>
              ) : currentMember.status === "revoked" ? (
                <span className="text-rose-600 font-medium">
                  Revoked membership is permanently archived for auditing.
                </span>
              ) : (
                <span>Manage educator membership within this institution.</span>
              )}
            </div>

            <div className="flex items-center gap-2.5 justify-end">
              {/* Active state: can Suspend or Revoke */}
              {currentMember.status === "active" && !isRepresentative && (
                <>
                  <button
                    type="button"
                    onClick={() => setConfirmAction("suspend")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-200/80 bg-amber-50 hover:bg-amber-100/70 text-amber-800 text-xs font-semibold transition-all cursor-pointer"
                  >
                    <PauseCircle className="w-4 h-4 text-amber-600" />
                    <span>Suspend Educator</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAction("revoke")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200/80 bg-rose-50 hover:bg-rose-100/70 text-rose-700 text-xs font-semibold transition-all cursor-pointer"
                  >
                    <UserX className="w-4 h-4 text-rose-600" />
                    <span>Revoke Membership</span>
                  </button>
                </>
              )}

              {/* Suspended state: can Reactivate or Revoke */}
              {currentMember.status === "suspended" && !isRepresentative && (
                <>
                  <button
                    type="button"
                    onClick={() => setConfirmAction("reactivate")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200/80 bg-emerald-50 hover:bg-emerald-100/70 text-emerald-800 text-xs font-semibold transition-all cursor-pointer"
                  >
                    <PlayCircle className="w-4 h-4 text-emerald-600" />
                    <span>Reactivate Educator</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAction("revoke")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200/80 bg-rose-50 hover:bg-rose-100/70 text-rose-700 text-xs font-semibold transition-all cursor-pointer"
                  >
                    <UserX className="w-4 h-4 text-rose-600" />
                    <span>Revoke Membership</span>
                  </button>
                </>
              )}

              {/* Revoked state: terminal state, read-only */}
              {currentMember.status === "revoked" && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-500 text-xs font-medium">
                  <UserX className="w-4 h-4 text-slate-400" />
                  <span>Membership Revoked</span>
                </div>
              )}

              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-all cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
