"use client";

import React, { useState, useMemo } from "react";
import {
  X,
  Search,
  Building2,
  Users,
  UserPlus,
  Check,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import {
  InstitutionRole,
  InstitutionMember,
  institutionService,
} from "@/features/institution/services/institutionService";

interface InstitutionAssignMemberRoleModalProps {
  institutionId: string;
  role: InstitutionRole | null;
  isOpen: boolean;
  onClose: () => void;
  members: InstitutionMember[];
  onMemberAssigned: (updatedMember: InstitutionMember) => void;
  showToast?: (msg: string, type?: "success" | "info" | "error") => void;
}

export const InstitutionAssignMemberRoleModal: React.FC<
  InstitutionAssignMemberRoleModalProps
> = ({
  institutionId,
  role,
  isOpen,
  onClose,
  members,
  onMemberAssigned,
  showToast,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterMode, setFilterMode] = useState<"unassigned" | "all">("unassigned");
  const [assigningMemberId, setAssigningMemberId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const roleNameLower = role?.name?.toLowerCase() || "";
  const roleSlugLower = role?.slug?.toLowerCase() || "";

  const handleAssign = async (member: InstitutionMember) => {
    if (!role || !institutionId) return;
    setAssigningMemberId(member.id);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const updated = await institutionService.assignMemberRole(
        institutionId,
        member.id,
        role.id
      );
      onMemberAssigned(updated);
      const msg = `"${member.name || member.email}" successfully assigned to "${role.name}"!`;
      setSuccessMsg(msg);
      if (showToast) showToast(msg, "success");
      setTimeout(() => setSuccessMsg(null), 3500);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to assign role to member";
      setErrorMsg(msg);
      if (showToast) showToast(msg, "error");
    } finally {
      setAssigningMemberId(null);
    }
  };

  const filteredMembers = useMemo(() => {
    if (!members) return [];
    let list = members;

    // Filter unassigned vs all
    if (filterMode === "unassigned" && role) {
      list = list.filter((m) => {
        const hasRole =
          (m.roles || []).some(
            (r) =>
              r.id === role.id ||
              r.slug?.toLowerCase() === roleSlugLower ||
              r.name?.toLowerCase() === roleNameLower
          ) ||
          m.primary_role?.toLowerCase() === roleNameLower ||
          m.primary_role?.toLowerCase() === roleSlugLower;
        return !hasRole;
      });
    }

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      list = list.filter(
        (m) =>
          m.name.toLowerCase().includes(term) ||
          m.email.toLowerCase().includes(term) ||
          (m.department && m.department.toLowerCase().includes(term))
      );
    }

    return list;
  }, [members, filterMode, role, roleNameLower, roleSlugLower, searchTerm]);

  if (!isOpen || !role) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-xl max-h-[85vh] shadow-2xl p-6 sm:p-7 flex flex-col animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-[#674FF5] flex items-center justify-center">
                <UserPlus className="w-4 h-4" />
              </div>
              <h3 className="font-heading font-extrabold text-base text-slate-900 dark:text-white capitalize">
                Assign Members to &ldquo;{role.name}&rdquo;
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Select educators from your institution to grant the privileges of this role.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Feedback alerts */}
        {successMsg && (
          <div className="mt-3 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="mt-3 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs font-semibold text-red-700 dark:text-red-300 flex items-center gap-2">
            <X className="w-4 h-4 flex-shrink-0 text-red-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Search & Filter bar */}
        <div className="space-y-3 my-4">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search educators by name, email or department..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-[#674FF5]"
            />
          </div>

          {/* Filter toggle */}
          <div className="flex items-center justify-between text-xs pt-1">
            <div className="inline-flex rounded-xl p-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              <button
                type="button"
                onClick={() => setFilterMode("unassigned")}
                className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                  filterMode === "unassigned"
                    ? "bg-white dark:bg-slate-700 text-[#674FF5] dark:text-purple-300 shadow-2xs"
                    : "hover:text-slate-900"
                }`}
              >
                Not in this Role
              </button>
              <button
                type="button"
                onClick={() => setFilterMode("all")}
                className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                  filterMode === "all"
                    ? "bg-white dark:bg-slate-700 text-[#674FF5] dark:text-purple-300 shadow-2xs"
                    : "hover:text-slate-900"
                }`}
              >
                All Members ({members.length})
              </button>
            </div>

            <span className="text-[11px] text-slate-400">
              {filteredMembers.length} available
            </span>
          </div>
        </div>

        {/* Member List */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-[220px]">
          {filteredMembers.length === 0 ? (
            <div className="p-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col items-center justify-center">
              <Users className="w-8 h-8 text-slate-300 mb-2" />
              <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
                No institution members found matching your search.
              </p>
              {filterMode === "unassigned" && (
                <button
                  type="button"
                  onClick={() => setFilterMode("all")}
                  className="mt-2 text-xs text-[#674FF5] font-semibold hover:underline cursor-pointer"
                >
                  View all members
                </button>
              )}
            </div>
          ) : (
            filteredMembers.map((m) => {
              const alreadyHas =
                (m.roles || []).some(
                  (r) =>
                    r.id === role.id ||
                    r.slug?.toLowerCase() === roleSlugLower ||
                    r.name?.toLowerCase() === roleNameLower
                ) ||
                m.primary_role?.toLowerCase() === roleNameLower ||
                m.primary_role?.toLowerCase() === roleSlugLower;

              const isAssigning = assigningMemberId === m.id;
              const initial = (m.name || m.email).slice(0, 2).toUpperCase();

              return (
                <div
                  key={m.id}
                  className="p-3 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-3 hover:border-purple-200 dark:hover:border-purple-900 transition-colors"
                >
                  {/* Left: Info */}
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-[#674FF5] dark:text-purple-300 font-bold text-xs flex items-center justify-center flex-shrink-0">
                      {initial}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-slate-900 dark:text-white truncate">
                          {m.name || m.email.split("@")[0]}
                        </span>
                        {m.department && (
                          <span className="text-[10px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 px-1.5 py-0.2 rounded border border-blue-200/60 dark:border-blue-800/50 inline-flex items-center gap-1 flex-shrink-0">
                            <Building2 className="w-2.5 h-2.5" />
                            <span className="truncate max-w-[130px]">{m.department}</span>
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[11px] text-slate-400 truncate">
                          {m.email}
                        </span>
                        {m.primary_role && (
                          <span className="text-[10px] text-slate-400 font-medium">
                            • {m.primary_role}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Action */}
                  <div className="flex-shrink-0">
                    {alreadyHas ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-xl">
                        <Check className="w-3 h-3 stroke-[2.5]" />
                        <span>Assigned</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={isAssigning}
                        onClick={() => handleAssign(m)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-[#674FF5] hover:bg-[#583fdf] shadow-xs transition-all cursor-pointer disabled:opacity-50"
                      >
                        {isAssigning ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <>
                            <UserPlus className="w-3 h-3" />
                            <span>Assign</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 mt-4 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
