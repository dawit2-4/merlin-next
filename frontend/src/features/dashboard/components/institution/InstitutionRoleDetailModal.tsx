"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  X,
  Shield,
  Users,
  UserMinus,
  Key,
  Check,
  Search,
  BookOpen,
  Lock,
  CheckCircle2,
  Building2,
  Loader2,
  AlertCircle,
} from "lucide-react";
import {
  InstitutionRole,
  InstitutionMember,
  InstitutionPermission,
  institutionService,
} from "@/features/institution/services/institutionService";

interface InstitutionRoleDetailModalProps {
  institutionId: string;
  role: InstitutionRole | null;
  allMembers: InstitutionMember[];
  baseEducatorRoleId?: string;
  isOpen: boolean;
  onClose: () => void;
  onMemberRemoved?: (updatedMember: InstitutionMember, roleId: string) => void;
  initialTab?: "permissions" | "members";
  showToast?: (msg: string, type?: "success" | "info" | "error") => void;
}

export const InstitutionRoleDetailModal: React.FC<InstitutionRoleDetailModalProps> = ({
  institutionId,
  role,
  allMembers,
  baseEducatorRoleId,
  isOpen,
  onClose,
  onMemberRemoved,
  initialTab = "permissions",
  showToast,
}) => {
  const [activeTab, setActiveTab] = useState<"permissions" | "members">(
    initialTab || "permissions"
  );
  const [memberSearch, setMemberSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState<string>("all");

  // Local assigned members
  const [assignedMembers, setAssignedMembers] = useState<InstitutionMember[]>([]);
  const [removingMemberId, setRemovingMemberId] = useState<string | null>(null);
  const [confirmingMemberId, setConfirmingMemberId] = useState<string | null>(null);
  const [removeSuccessMsg, setRemoveSuccessMsg] = useState<string | null>(null);
  const [removeErrorMsg, setRemoveErrorMsg] = useState<string | null>(null);

  // Sync tab when modal opens or initialTab changes
  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab || "permissions");
      setConfirmingMemberId(null);
      setRemovingMemberId(null);
      setRemoveSuccessMsg(null);
      setRemoveErrorMsg(null);
    }
  }, [isOpen, initialTab]);

  // Compute members who hold this role
  useEffect(() => {
    if (!isOpen || !role) {
      setAssignedMembers([]);
      return;
    }

    const filtered = allMembers.filter((m) => {
      const hasInRoles = (m.roles || []).some(
        (r) =>
          r.id === role.id ||
          r.slug === role.slug ||
          r.name.toLowerCase() === role.name.toLowerCase()
      );
      const isPrimary =
        m.primary_role?.toLowerCase() === role.name.toLowerCase() ||
        m.primary_role?.toLowerCase() === role.slug.toLowerCase();
      return hasInRoles || isPrimary;
    });

    setAssignedMembers(filtered);
  }, [isOpen, role, allMembers]);

  // Distinct departments among assigned members
  const availableDepts = useMemo(() => {
    const set = new Set<string>();
    assignedMembers.forEach((m) => {
      if (m.department) set.add(m.department);
    });
    return Array.from(set).sort();
  }, [assignedMembers]);

  // Filtered members list
  const filteredMembers = useMemo(() => {
    let list = assignedMembers;
    if (deptFilter !== "all") {
      list = list.filter((m) => m.department === deptFilter);
    }
    if (memberSearch.trim()) {
      const term = memberSearch.toLowerCase();
      list = list.filter(
        (m) =>
          m.name.toLowerCase().includes(term) ||
          m.email.toLowerCase().includes(term) ||
          (m.department && m.department.toLowerCase().includes(term))
      );
    }
    return list;
  }, [assignedMembers, deptFilter, memberSearch]);

  // Group role permissions by module
  const groupedPermissions = useMemo(() => {
    if (!role?.permissions) return {};
    const groups: { [key: string]: InstitutionPermission[] } = {};
    role.permissions.forEach((p) => {
      const mod = p.module || "general";
      if (!groups[mod]) groups[mod] = [];
      groups[mod].push(p);
    });
    return groups;
  }, [role]);

  // Remove member from role
  const handleRemoveMember = async (member: InstitutionMember, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!role || !institutionId) return;

    // Representative safeguard
    if (role.slug === "institution_representative") {
      const repCount = assignedMembers.length;
      if (repCount <= 1) {
        setRemoveErrorMsg("Cannot remove the only representative of the institution.");
        return;
      }
    }

    setRemovingMemberId(member.id);
    setRemoveSuccessMsg(null);
    setRemoveErrorMsg(null);

    try {
      // Reassign to base educator role or clear role
      const fallbackRoleId = baseEducatorRoleId || "";
      let updated: InstitutionMember;

      if (fallbackRoleId && fallbackRoleId !== role.id) {
        updated = await institutionService.assignMemberRole(
          institutionId,
          member.id,
          fallbackRoleId
        );
      } else {
        // If no fallback or already base, update member status or re-fetch
        updated = {
          ...member,
          roles: (member.roles || []).filter((r) => r.id !== role.id && r.slug !== role.slug),
          primary_role: "Educator",
        };
      }

      // Optimistically remove from local modal list
      setAssignedMembers((prev) => prev.filter((m) => m.id !== member.id));
      setConfirmingMemberId(null);

      const msg = `Removed "${member.name || member.email}" from role "${role.name}".`;
      setRemoveSuccessMsg(msg);
      if (showToast) showToast(msg, "success");
      setTimeout(() => setRemoveSuccessMsg(null), 3500);

      if (onMemberRemoved) {
        onMemberRemoved(updated, role.id);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to remove member from role";
      setRemoveErrorMsg(msg);
      if (showToast) showToast(msg, "error");
    } finally {
      setRemovingMemberId(null);
    }
  };

  if (!isOpen || !role) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-2xl max-h-[85vh] shadow-2xl p-6 sm:p-7 flex flex-col animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-100 dark:bg-purple-950/60 text-[#674FF5] flex items-center justify-center font-bold">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-heading font-extrabold text-lg text-slate-900 dark:text-white capitalize">
                  {role.name}
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {role.slug}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {role.description || "Institution scoped access role."}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Meta Cards */}
        <div className="grid grid-cols-3 gap-3 my-4">
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
            <div className="flex items-center gap-1.5 text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">
              <Key className="w-3.5 h-3.5 text-[#674FF5]" />
              <span>Permissions</span>
            </div>
            <span className="text-xl font-black text-slate-900 dark:text-white">
              {role.permissions?.length || 0}
            </span>
            <span className="text-[10px] text-slate-400 block mt-0.5">Granted actions</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
            <div className="flex items-center gap-1.5 text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">
              <Users className="w-3.5 h-3.5 text-blue-500" />
              <span>Assigned Members</span>
            </div>
            <span className="text-xl font-black text-slate-900 dark:text-white">
              {assignedMembers.length}
            </span>
            <span className="text-[10px] text-slate-400 block mt-0.5">Active educators</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
            <div className="flex items-center gap-1.5 text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">
              <Building2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>Scope</span>
            </div>
            <span className="text-xs font-bold text-slate-900 dark:text-white block truncate">
              Institution
            </span>
            <span className="text-[10px] text-slate-400 block mt-0.5">Local boundary</span>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-slate-200/80 dark:border-slate-800 mb-4">
          <button
            type="button"
            onClick={() => setActiveTab("permissions")}
            className={`pb-3 px-4 text-xs font-bold transition-all border-b-2 cursor-pointer flex items-center gap-2 ${
              activeTab === "permissions"
                ? "border-[#674FF5] text-[#674FF5] dark:text-purple-300"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Key className="w-3.5 h-3.5" />
            <span>Scoped Permissions ({role.permissions?.length || 0})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("members")}
            className={`pb-3 px-4 text-xs font-bold transition-all border-b-2 cursor-pointer flex items-center gap-2 ${
              activeTab === "members"
                ? "border-[#674FF5] text-[#674FF5] dark:text-purple-300"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Assigned Members ({assignedMembers.length})</span>
          </button>
        </div>

        {/* Tab 1: Permissions */}
        {activeTab === "permissions" && (
          <div className="space-y-4 flex-1 overflow-y-auto pr-1">
            {!role.permissions || role.permissions.length === 0 ? (
              <div className="p-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                <Lock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
                  No permissions currently granted to this role.
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Use the Roles &amp; Permissions matrix to allocate capabilities.
                </p>
              </div>
            ) : (
              Object.entries(groupedPermissions).map(([mod, perms]) => (
                <div key={mod} className="space-y-2">
                  <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      {mod.replace(/_/g, " ")}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400">
                      {perms.length} permission{perms.length !== 1 ? "s" : ""}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {perms.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-start justify-between gap-3 p-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-mono font-bold text-[#674FF5] dark:text-purple-300 text-[11px]">
                            {p.code}
                          </span>
                          <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">
                            {p.description || "Authorized institution capability."}
                          </p>
                        </div>
                        <div className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Check className="w-3 h-3 stroke-[2.5]" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 2: Assigned Members */}
        {activeTab === "members" && (
          <div className="space-y-3 flex-1 overflow-y-auto pr-1">
            {/* Feedback Banners */}
            {removeSuccessMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center justify-between animate-in fade-in">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" />
                  <span>{removeSuccessMsg}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setRemoveSuccessMsg(null)}
                  className="p-1 hover:bg-emerald-100 rounded-lg text-emerald-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {removeErrorMsg && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs font-semibold text-red-700 dark:text-red-300 flex items-center justify-between animate-in fade-in">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-600" />
                  <span>{removeErrorMsg}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setRemoveErrorMsg(null)}
                  className="p-1 hover:bg-red-100 rounded-lg text-red-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Filter / Search */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search members by name or email..."
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-[#674FF5]"
                />
              </div>

              {availableDepts.length > 0 && (
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                  <select
                    value={deptFilter}
                    onChange={(e) => setDeptFilter(e.target.value)}
                    className="text-xs font-semibold px-2.5 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-[#674FF5]/20 cursor-pointer"
                  >
                    <option value="all">All Departments</option>
                    {availableDepts.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {filteredMembers.length === 0 ? (
              <div className="p-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
                  {memberSearch || deptFilter !== "all"
                    ? "No members match your filter criteria."
                    : "No educators currently assigned to this role."}
                </p>
                {(memberSearch || deptFilter !== "all") && (
                  <button
                    type="button"
                    onClick={() => {
                      setMemberSearch("");
                      setDeptFilter("all");
                    }}
                    className="mt-2 text-xs text-[#674FF5] font-semibold hover:underline cursor-pointer"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {filteredMembers.map((m) => {
                  const initial = (m.name || m.email).slice(0, 2).toUpperCase();

                  return (
                    <div
                      key={m.id}
                      className="p-3 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 hover:border-purple-300 dark:hover:border-purple-800 transition-all flex items-center justify-between gap-3 group"
                    >
                      {/* Left: Member info */}
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-[#674FF5] dark:text-purple-300 font-bold text-xs flex items-center justify-center flex-shrink-0">
                          {initial}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-slate-900 dark:text-white truncate">
                              {m.name || m.email.split("@")[0]}
                            </span>
                            {m.status === "active" ? (
                              <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-emerald-600 dark:text-emerald-400">
                                <CheckCircle2 className="w-2.5 h-2.5" />
                                Active
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-slate-400">
                                {m.status}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[11px] text-slate-400 truncate">
                              {m.email}
                            </span>
                            {m.department && (
                              <span className="text-[10px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 px-1.5 py-0.2 rounded border border-blue-200/60 dark:border-blue-800/50 inline-flex items-center gap-1 flex-shrink-0">
                                <Building2 className="w-2.5 h-2.5" />
                                <span className="truncate max-w-[140px]">{m.department}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right: Educator badge + Remove Action */}
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span
                          className="p-1 rounded-md bg-purple-50 text-purple-600 dark:bg-purple-950/50 dark:text-purple-400"
                          title="Institution Educator"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                        </span>

                        {/* Inline Confirm Remove */}
                        {confirmingMemberId === m.id ? (
                          <div
                            className="flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/60 p-1 rounded-xl border border-rose-200 dark:border-rose-800 animate-in fade-in"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <span className="text-[10px] font-semibold text-rose-700 dark:text-rose-300 pl-1">
                              Remove?
                            </span>
                            <button
                              type="button"
                              disabled={removingMemberId === m.id}
                              onClick={(e) => handleRemoveMember(m, e)}
                              className="px-2 py-0.5 rounded-lg text-[11px] font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition-all flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              {removingMemberId === m.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <span>Yes</span>
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={removingMemberId === m.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmingMemberId(null);
                              }}
                              className="px-1.5 py-0.5 rounded-lg text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={removingMemberId === m.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmingMemberId(m.id);
                            }}
                            title={`Remove member from role "${role.name}"`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50/70 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 border border-rose-200/70 dark:border-rose-900/50 transition-colors cursor-pointer"
                          >
                            <UserMinus className="w-3.5 h-3.5 text-rose-500" />
                            <span className="hidden sm:inline">Remove</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Modal Footer */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 mt-4 flex items-center justify-between">
          <span className="text-[11px] text-slate-400">
            {assignedMembers.length} member{assignedMembers.length !== 1 ? "s" : ""} hold this role
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
