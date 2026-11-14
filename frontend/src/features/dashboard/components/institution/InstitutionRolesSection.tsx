"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Shield,
  RefreshCw,
  Loader2,
  Lock,
  CheckCircle2,
  AlertCircle,
  Layers,
  Building2,
  Plus,
  Sliders,
  MoreHorizontal,
} from "lucide-react";
import {
  institutionService,
  InstitutionRole,
  InstitutionPermission,
  InstitutionMember,
} from "@/features/institution/services/institutionService";
import { InstitutionRolesPermissionsMatrix } from "./InstitutionRolesPermissionsMatrix";
import { InstitutionRoleDetailModal } from "./InstitutionRoleDetailModal";
import { InstitutionAssignMemberRoleModal } from "./InstitutionAssignMemberRoleModal";
import { InstitutionCreateRoleModal } from "./InstitutionCreateRoleModal";

interface InstitutionRolesSectionProps {
  institutionId?: string;
  showToast?: (msg: string, type?: "success" | "info" | "error") => void;
}

export const InstitutionRolesSection: React.FC<InstitutionRolesSectionProps> = ({
  institutionId,
  showToast,
}) => {
  const [roles, setRoles] = useState<InstitutionRole[]>([]);
  const [allPermissions, setAllPermissions] = useState<InstitutionPermission[]>([]);
  const [members, setMembers] = useState<InstitutionMember[]>([]);

  const [rolesViewMode, setRolesViewMode] = useState<"cards" | "matrix">("cards");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isRoleMenuOpen, setIsRoleMenuOpen] = useState<boolean>(false);

  // Modals state
  const [selectedRoleForDetail, setSelectedRoleForDetail] = useState<InstitutionRole | null>(null);
  const [selectedRoleDetailTab, setSelectedRoleDetailTab] = useState<"permissions" | "members">("members");
  const [roleForMemberAssignment, setRoleForMemberAssignment] = useState<InstitutionRole | null>(null);
  const [isCreateRoleModalOpen, setIsCreateRoleModalOpen] = useState<boolean>(false);

  // Close role menu on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest("[data-role-menu]")) {
        setIsRoleMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch roles, permissions, and members for this institution
  const loadData = useCallback(async (isBackground = false) => {
    if (!institutionId) return;
    if (!isBackground) setIsLoading(true);
    setError(null);
    try {
      const [fetchedRoles, fetchedPerms, fetchedMembers] = await Promise.all([
        institutionService.getInstitutionRoles(institutionId),
        institutionService.getInstitutionPermissions(institutionId),
        institutionService.listMembers(institutionId, { limit: 100 }),
      ]);

      setRoles(fetchedRoles);
      setAllPermissions(fetchedPerms);
      setMembers(fetchedMembers.items || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load roles and permissions";
      setError(msg);
      if (showToast) showToast(msg, "error");
    } finally {
      if (!isBackground) setIsLoading(false);
    }
  }, [institutionId, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Base educator role id for fallback demotion
  const baseEducatorRole = useMemo(() => {
    return (
      roles.find((r) => r.slug === "institution_educator") ||
      roles.find((r) => r.slug?.includes("educator")) ||
      roles[roles.length - 1]
    );
  }, [roles]);

  // Helper to count members holding a role
  const getRoleMemberCount = useCallback(
    (role: InstitutionRole) => {
      const matched = members.filter((m) => {
        const inRoles = (m.roles || []).some(
          (r) =>
            r.id === role.id ||
            r.slug === role.slug ||
            r.name.toLowerCase() === role.name.toLowerCase()
        );
        const inPrimary =
          m.primary_role?.toLowerCase() === role.name.toLowerCase() ||
          m.primary_role?.toLowerCase() === role.slug.toLowerCase();
        return inRoles || inPrimary;
      });
      return matched.length || role.user_count || 0;
    },
    [members]
  );

  // Computed Quick Stats matching Admin Roles & Permissions
  const roleStats = useMemo(() => {
    const totalRoles = roles.length;
    const totalPerms = allPermissions.length;
    const activeRoles = roles.filter((r) => getRoleMemberCount(r) > 0).length;
    const assignedPerms = new Set(
      roles.flatMap((r) => r.permissions?.map((p) => p.id) || [])
    ).size;
    const coreRoles = roles.filter(
      (r) =>
        r.slug === "institution_representative" ||
        r.slug === "institution_educator" ||
        r.slug?.startsWith("system")
    ).length;
    const customRoles = Math.max(0, totalRoles - coreRoles);

    return {
      totalRoles,
      totalPerms,
      activeRoles,
      assignedPerms,
      coreRoles,
      customRoles,
    };
  }, [roles, allPermissions, getRoleMemberCount]);

  return (
    <div className="space-y-6">
      {/* ============================================================== */}
      {/* 6 QUICK STATS CARDS matching platform admin                    */}
      {/* ============================================================== */}
      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Institution Role &amp; Permission Stats
          </span>
          <button
            type="button"
            onClick={() => loadData(true)}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
            title="Refresh statistics"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {/* CARD 1: Total Roles */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-xs hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-[11px] font-semibold">Total Roles</span>
              <div className="w-6 h-6 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-[#674FF5] flex items-center justify-center">
                <Shield className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight mb-2">
              {roleStats.totalRoles}
            </div>
            <div className="inline-flex items-center gap-1 text-[10px] font-bold text-[#674FF5] bg-purple-50 dark:bg-purple-950/40 px-2 py-0.5 rounded-full">
              <span>Institution Scoped</span>
            </div>
          </div>

          {/* CARD 2: Total Permissions */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-xs hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-[11px] font-semibold">Total Perms</span>
              <div className="w-6 h-6 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
                <Lock className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight mb-2">
              {roleStats.totalPerms}
            </div>
            <div className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded-full">
              <span>Granular actions</span>
            </div>
          </div>

          {/* CARD 3: Active Roles */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-xs hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-[11px] font-semibold">Active Roles</span>
              <div className="w-6 h-6 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight mb-2">
              {roleStats.activeRoles}
            </div>
            <div className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full">
              <span>In active use</span>
            </div>
          </div>

          {/* CARD 4: Assigned Perms */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-xs hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-[11px] font-semibold">Assigned Perms</span>
              <div className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center">
                <Sliders className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight mb-2">
              {roleStats.assignedPerms}
            </div>
            <div className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded-full">
              <span>Active in roles</span>
            </div>
          </div>

          {/* CARD 5: Core Roles */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-xs hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-[11px] font-semibold">Core Roles</span>
              <div className="w-6 h-6 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
                <Layers className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight mb-2">
              {roleStats.coreRoles}
            </div>
            <div className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-full">
              <span>Platform base</span>
            </div>
          </div>

          {/* CARD 6: Scoped Roles */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-xs hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-[11px] font-semibold">Scoped Roles</span>
              <div className="w-6 h-6 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center">
                <Building2 className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight mb-2">
              {roleStats.customRoles}
            </div>
            <div className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-full">
              <span>Custom / Scoped</span>
            </div>
          </div>
        </div>
      </div>

      {/* Error alert */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-600 mt-0.5" />
          <div className="flex-1 text-xs space-y-1">
            <p className="font-semibold">Unable to load institution roles</p>
            <p className="text-rose-700">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => loadData()}
            className="text-xs font-semibold text-rose-800 underline hover:text-rose-900"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading indicator */}
      {isLoading ? (
        <div className="p-16 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-8 h-8 text-[#674FF5] animate-spin" />
          <p className="text-xs text-slate-500 font-semibold">Loading institution roles &amp; permissions...</p>
        </div>
      ) : (
        <>
          {rolesViewMode === "matrix" ? (
            /* Matrix View */
            institutionId && (
              <InstitutionRolesPermissionsMatrix
                institutionId={institutionId}
                roles={roles}
                permissions={allPermissions}
                onBackToCards={() => setRolesViewMode("cards")}
                onRoleUpdated={(updated) => {
                  setRoles((prev) =>
                    prev.map((r) => (r.id === updated.id ? updated : r))
                  );
                  loadData(true);
                }}
                showToast={showToast}
              />
            )
          ) : (
            /* Cards View */
            <div className="space-y-6">
              {/* 1. Header Card matching admin view */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-heading font-extrabold text-xl text-slate-900 dark:text-white tracking-tight">
                    Roles &amp; Permissions
                  </h2>
                  <p className="text-xs text-slate-400 dark:text-slate-400 mt-1">
                    Review your members roles and allocate permissions
                  </p>
                </div>

                <div className="flex items-center gap-2.5 relative" data-role-menu>
                  <button
                    type="button"
                    onClick={() => setRolesViewMode("matrix")}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#674FF5] hover:bg-[#583fdf] shadow-sm transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <span>Manage Roles</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsRoleMenuOpen(!isRoleMenuOpen)}
                    className={`p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer ${
                      isRoleMenuOpen ? "border-[#674FF5]/50 text-[#674FF5]" : ""
                    }`}
                    title="More options"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>

                  {isRoleMenuOpen && (
                    <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 shadow-xl py-1.5 z-40 text-xs animate-in fade-in zoom-in-95 duration-100">
                      <button
                        type="button"
                        onClick={() => {
                          setIsRoleMenuOpen(false);
                          setRolesViewMode("matrix");
                        }}
                        className="w-full text-left px-3.5 py-2 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5 text-[#674FF5]" />
                        <span>View Roles Matrix</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsRoleMenuOpen(false);
                          setIsCreateRoleModalOpen(true);
                        }}
                        className="w-full text-left px-3.5 py-2 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 text-[#674FF5]" />
                        <span>Create New Role</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsRoleMenuOpen(false);
                          loadData(true);
                        }}
                        className="w-full text-left px-3.5 py-2 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-slate-400" />
                        <span>Refresh Roles &amp; Stats</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* 2. Roles 2-Column Cards Grid Matching Reference */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {roles.map((role) => {
                  const assignedMembersCount = getRoleMemberCount(role);

                  const countLabel =
                    /admin|representative|lead/i.test(role.name) ||
                    /representative|admin/i.test(role.slug)
                      ? `${assignedMembersCount} Manager${assignedMembersCount === 1 ? "" : "s"}`
                      : `${assignedMembersCount} Member${assignedMembersCount === 1 ? "" : "s"}`;

                  const scopeMatch = role.description?.match(/\[Scope:\s*([^\]]+)\]/i);
                  const scopeLabel =
                    scopeMatch && scopeMatch[1]
                      ? scopeMatch[1].trim()
                      : role.slug === "institution_representative"
                      ? "Institution"
                      : "Department";

                  const cleanDescription =
                    (role.description || "")
                      .replace(/\[Scope:\s*[^\]]+\]\s*/i, "")
                      .trim() ||
                    "Full access to manage role members, curriculum permissions, and scoped institution settings.";

                  const addNewBtnLabel =
                    /representative/i.test(role.name) || /admin/i.test(role.name)
                      ? "Add New Manager"
                      : `Add New ${role.name}`;

                  return (
                    <div
                      key={role.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col justify-between hover:border-[#674FF5]/30 hover:shadow-md transition-all group"
                    >
                      <div>
                        {/* Top row: Role Name & Count Pill Badge */}
                        <div className="flex items-start justify-between gap-3 mb-1">
                          <h3 className="font-heading font-extrabold text-base text-slate-900 dark:text-white capitalize tracking-tight group-hover:text-[#674FF5] transition-colors">
                            {role.name}
                          </h3>
                          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex-shrink-0">
                            {countLabel}
                          </span>
                        </div>

                        {/* Second row: Scope */}
                        <p className="text-xs font-medium text-slate-400">
                          Scope: {scopeLabel}
                        </p>

                        {/* Third row: Description */}
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 mb-6 line-clamp-2 min-h-[36px]">
                          {cleanDescription}
                        </p>
                      </div>

                      {/* Bottom row: Action Buttons */}
                      <div className="flex items-center justify-between gap-3 pt-2">
                        {/* Left: View Managers */}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedRoleDetailTab("members");
                            setSelectedRoleForDetail(role);
                          }}
                          className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold shadow-2xs transition-all cursor-pointer"
                        >
                          View Managers
                        </button>

                        {/* Right: Add New ... */}
                        <button
                          type="button"
                          onClick={() => setRoleForMemberAssignment(role)}
                          className="px-4 py-2 rounded-xl border border-[#674FF5]/30 text-[#674FF5] dark:text-purple-300 hover:bg-[#674FF5]/5 text-xs font-semibold transition-all cursor-pointer"
                        >
                          {addNewBtnLabel}
                        </button>
                      </div>
                    </div>
                  );
                })}

                {/* Dashed Create New Role Card */}
                <button
                  type="button"
                  onClick={() => setIsCreateRoleModalOpen(true)}
                  className="border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-[#674FF5]/60 dark:hover:border-purple-600 rounded-2xl bg-white/40 dark:bg-slate-900/30 hover:bg-white dark:hover:bg-slate-900/70 transition-all flex flex-col items-center justify-center p-8 cursor-pointer group min-h-[190px] text-center"
                >
                  <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/50 text-[#674FF5] flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                    <Plus className="w-6 h-6" />
                  </div>
                  <span className="font-heading font-extrabold text-sm text-slate-900 dark:text-white group-hover:text-[#674FF5] transition-colors">
                    Create New Institution Role
                  </span>
                  <span className="text-xs text-slate-400 mt-1">
                    Set up custom roles scoped specifically to your institution
                  </span>
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* ============================================================== */}
      {/* MODALS                                                         */}
      {/* ============================================================== */}

      {/* Role Detail Modal */}
      {selectedRoleForDetail && institutionId && (
        <InstitutionRoleDetailModal
          institutionId={institutionId}
          role={selectedRoleForDetail}
          allMembers={members}
          baseEducatorRoleId={baseEducatorRole?.id}
          initialTab={selectedRoleDetailTab}
          isOpen={Boolean(selectedRoleForDetail)}
          onClose={() => setSelectedRoleForDetail(null)}
          onMemberRemoved={(updatedMember, roleId) => {
            setMembers((prev) =>
              prev.map((m) => (m.id === updatedMember.id ? updatedMember : m))
            );
            setRoles((prev) =>
              prev.map((r) =>
                r.id === roleId
                  ? { ...r, user_count: Math.max(0, (r.user_count || 1) - 1) }
                  : r
              )
            );
            loadData(true);
          }}
          showToast={showToast}
        />
      )}

      {/* Assign Member to Role Modal */}
      {roleForMemberAssignment && institutionId && (
        <InstitutionAssignMemberRoleModal
          institutionId={institutionId}
          role={roleForMemberAssignment}
          members={members}
          isOpen={Boolean(roleForMemberAssignment)}
          onClose={() => setRoleForMemberAssignment(null)}
          onMemberAssigned={(updatedMember) => {
            setMembers((prev) =>
              prev.map((m) => (m.id === updatedMember.id ? updatedMember : m))
            );
            setRoles((prev) =>
              prev.map((r) =>
                r.id === roleForMemberAssignment.id
                  ? { ...r, user_count: (r.user_count || 0) + 1 }
                  : r
              )
            );
            loadData(true);
          }}
          showToast={showToast}
        />
      )}

      {/* Create Role Modal */}
      {institutionId && (
        <InstitutionCreateRoleModal
          institutionId={institutionId}
          permissions={allPermissions}
          isOpen={isCreateRoleModalOpen}
          onClose={() => setIsCreateRoleModalOpen(false)}
          onRoleCreated={(newRole) => {
            setRoles((prev) => [...prev, newRole]);
            loadData(true);
          }}
          showToast={showToast}
        />
      )}
    </div>
  );
};
