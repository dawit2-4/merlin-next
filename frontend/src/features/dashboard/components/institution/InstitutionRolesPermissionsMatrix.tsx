"use client";

import React, { useState, useMemo } from "react";
import {
  Check,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Search,
  Filter,
} from "lucide-react";
import {
  InstitutionRole,
  InstitutionPermission,
  institutionService,
} from "@/features/institution/services/institutionService";

interface InstitutionRolesPermissionsMatrixProps {
  institutionId: string;
  roles: InstitutionRole[];
  permissions: InstitutionPermission[];
  onBackToCards: () => void;
  onRoleUpdated: (updatedRole: InstitutionRole) => void;
  showToast?: (msg: string, type?: "success" | "info" | "error") => void;
}

export const InstitutionRolesPermissionsMatrix: React.FC<
  InstitutionRolesPermissionsMatrixProps
> = ({
  institutionId,
  roles,
  permissions,
  onBackToCards,
  onRoleUpdated,
  showToast,
}) => {
  const [localRoles, setLocalRoles] = useState<InstitutionRole[]>(roles);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedModuleFilter, setSelectedModuleFilter] = useState<string>("all");

  // Sync roles when prop updates
  React.useEffect(() => {
    setLocalRoles(roles);
  }, [roles]);

  // Distinct modules
  const availableModules = useMemo(() => {
    const set = new Set<string>();
    permissions.forEach((p) => {
      if (p.module) set.add(p.module);
    });
    return Array.from(set).sort();
  }, [permissions]);

  // Filter permissions by search query and module filter
  const filteredPermissions = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return permissions.filter((perm) => {
      const matchesSearch =
        !q ||
        perm.code.toLowerCase().includes(q) ||
        (perm.description && perm.description.toLowerCase().includes(q)) ||
        perm.module.toLowerCase().includes(q);

      const matchesModule =
        selectedModuleFilter === "all" || perm.module === selectedModuleFilter;

      return matchesSearch && matchesModule;
    });
  }, [permissions, searchQuery, selectedModuleFilter]);

  // Group permissions by module
  const groupedPermissions = useMemo(() => {
    const groups: { [module: string]: InstitutionPermission[] } = {};
    filteredPermissions.forEach((p) => {
      const mod = p.module || "general";
      if (!groups[mod]) {
        groups[mod] = [];
      }
      groups[mod].push(p);
    });
    return groups;
  }, [filteredPermissions]);

  // Format module name for clean headers
  const formatModuleName = (mod: string) => {
    const map: { [k: string]: string } = {
      institution: "Institution Administration",
      content: "Content & Curriculum",
      grade_levels: "Grade Levels & Programs",
      analytics: "Analytics & Reports",
      users: "User & Member Management",
      rbac: "Access Control & RBAC",
      verifications: "Verification Processing",
      student: "Student & Learning",
      educator: "Educator & Teaching",
      general: "General Settings",
    };
    return map[mod.toLowerCase()] || mod.charAt(0).toUpperCase() + mod.slice(1).replace(/_/g, " ");
  };

  // Format permission title into human-readable text
  const formatPermissionTitle = (p: InstitutionPermission) => {
    if (p.description && p.description.length < 55) return p.description;
    const parts = p.code.split(":");
    if (parts.length >= 2) {
      const action = parts[parts.length - 1];
      const entity = parts.slice(0, -1).join(" ");
      const actionLabels: { [k: string]: string } = {
        read: "View",
        write: "Edit",
        create: "Create",
        delete: "Delete",
        manage: "Manage",
        invite: "Invite",
        assign: "Assign",
        approve: "Approve",
        reject: "Reject",
      };
      const verb = actionLabels[action] || action;
      return `${verb} ${entity}`.replace(/[:_]/g, " ");
    }
    return p.code.replace(/[:_]/g, " ");
  };

  // Check if a permission applies to an institution role
  const isPermissionApplicable = (
    role: InstitutionRole,
    perm: InstitutionPermission
  ): boolean => {
    const slug = (role.slug || "").toLowerCase();
    const code = perm.code.toLowerCase();

    // Safeguard: Representative cannot uncheck core role-management
    if (slug === "institution_representative" && code === "institution:roles:manage") {
      return false; // Locked / Core requirement
    }

    // Base educator role does not hold institution administrative permissions
    if (slug === "institution_educator") {
      if (
        code.includes("roles:manage") ||
        code.includes("institution:delete") ||
        code.includes("institution:billing")
      ) {
        return false;
      }
    }

    return true;
  };

  // Handle toggle
  const handleToggle = async (role: InstitutionRole, perm: InstitutionPermission) => {
    const cellKey = `${role.id}-${perm.id}`;
    if (savingKey) return;

    // Representative safeguard
    if (
      role.slug === "institution_representative" &&
      perm.code === "institution:roles:manage"
    ) {
      if (showToast) {
        showToast(
          "Core role-management permission cannot be revoked from the representative role",
          "error"
        );
      }
      return;
    }

    const currentPermIds = role.permissions?.map((p) => p.id) || [];
    const isGranted = currentPermIds.includes(perm.id);
    const nextState = !isGranted;

    // Optimistic update
    const updatedPermissions = isGranted
      ? (role.permissions || []).filter((p) => p.id !== perm.id)
      : [...(role.permissions || []), perm];

    const updatedRole: InstitutionRole = {
      ...role,
      permissions: updatedPermissions,
    };

    setLocalRoles((prev) =>
      prev.map((r) => (r.id === role.id ? updatedRole : r))
    );

    setSavingKey(cellKey);
    setErrorMessage(null);

    try {
      const saved = await institutionService.toggleRolePermission(
        institutionId,
        role.id,
        perm.id,
        nextState
      );
      onRoleUpdated(saved);
      if (showToast) {
        showToast(
          `Permission "${perm.code}" ${nextState ? "granted to" : "revoked from"} ${role.name}`,
          "success"
        );
      }
    } catch (err: unknown) {
      // Revert optimistic update
      setLocalRoles((prev) =>
        prev.map((r) => (r.id === role.id ? role : r))
      );
      const msg = err instanceof Error ? err.message : "Failed to toggle permission";
      setErrorMessage(msg);
      if (showToast) showToast(msg, "error");
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Header Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-heading font-extrabold text-xl text-slate-900 dark:text-white tracking-tight">
            Roles and permissions
          </h2>
          <p className="text-xs text-slate-400 dark:text-slate-400 mt-1">
            Audited matrix, {roles.length} roles and {permissions.length} institution permissions
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToCards}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold shadow-2xs transition-all cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Role Cards</span>
          </button>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search permissions by name, code or action..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-[#674FF5] shadow-xs"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={selectedModuleFilter}
            onChange={(e) => setSelectedModuleFilter(e.target.value)}
            className="text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-[#674FF5]/20 cursor-pointer shadow-xs"
          >
            <option value="all">All Modules ({availableModules.length})</option>
            {availableModules.map((mod) => (
              <option key={mod} value={mod}>
                {formatModuleName(mod)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Error alert */}
      {errorMessage && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-300 text-xs flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* 2. Matrix Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            {/* Table Header */}
            <thead>
              <tr className="bg-purple-50/70 dark:bg-slate-800/80 border-b border-purple-100 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200">
                <th className="py-4 px-6 font-bold w-[320px]">Permission</th>
                {localRoles.map((role) => (
                  <th
                    key={role.id}
                    className="py-4 px-4 font-bold text-center capitalize min-w-[120px]"
                  >
                    <div>{role.name}</div>
                    <span className="text-[10px] font-mono text-slate-400 font-normal">
                      {role.permissions?.length || 0} active
                    </span>
                  </th>
                ))}
              </tr>
            </thead>

            {/* Table Body Grouped by Module */}
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {Object.keys(groupedPermissions).length === 0 ? (
                <tr>
                  <td
                    colSpan={localRoles.length + 1}
                    className="py-12 text-center text-slate-400 text-xs"
                  >
                    No permissions found matching &quot;{searchQuery}&quot;.
                  </td>
                </tr>
              ) : (
                Object.entries(groupedPermissions).map(([moduleName, perms]) => (
                  <React.Fragment key={moduleName}>
                    {/* Category Section Header Row */}
                    <tr className="bg-slate-50/60 dark:bg-slate-800/40 border-y border-slate-100 dark:border-slate-800">
                      <td
                        colSpan={localRoles.length + 1}
                        className="py-2.5 px-6 font-bold text-[11px] text-slate-500 dark:text-slate-400 uppercase tracking-wider"
                      >
                        {formatModuleName(moduleName)} ({perms.length})
                      </td>
                    </tr>

                    {/* Permission Rows */}
                    {perms.map((p) => (
                      <tr
                        key={p.id}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        {/* Permission Title & Code */}
                        <td className="py-3 px-6 pr-4">
                          <div className="min-w-0">
                            <p className="font-semibold text-xs text-slate-800 dark:text-slate-200">
                              {formatPermissionTitle(p)}
                            </p>
                            <span className="font-mono text-[10px] text-slate-400 block truncate mt-0.5">
                              {p.code}
                            </span>
                          </div>
                        </td>

                        {/* Role Checkbox Cells */}
                        {localRoles.map((role) => {
                          const cellKey = `${role.id}-${p.id}`;
                          const isSaving = savingKey === cellKey;
                          const isApplicable = isPermissionApplicable(role, p);
                          const isGranted = Boolean(
                            role.permissions?.some(
                              (rp) => rp.id === p.id || rp.code === p.code
                            )
                          );

                          return (
                            <td
                              key={role.id}
                              className="py-3 px-4 text-center align-middle"
                            >
                              {/* State 1: Permission does not apply to this role (Uncheckable) */}
                              {!isApplicable ? (
                                <div
                                  className="w-5 h-5 mx-auto rounded-md border-2 border-purple-200 dark:border-purple-800/60 bg-purple-50/30 dark:bg-purple-950/20 flex items-center justify-center cursor-not-allowed text-purple-400"
                                  title={`Core requirement: Locked for ${role.name}`}
                                >
                                  <span className="w-2.5 h-0.5 bg-purple-400 rounded-full" />
                                </div>
                              ) : isSaving ? (
                                <div className="w-5 h-5 mx-auto flex items-center justify-center">
                                  <Loader2 className="w-3.5 h-3.5 text-[#674FF5] animate-spin" />
                                </div>
                              ) : isGranted ? (
                                /* State 2: Allowed / Checked */
                                <button
                                  type="button"
                                  onClick={() => handleToggle(role, p)}
                                  className="w-5 h-5 mx-auto rounded-md bg-[#674FF5] hover:bg-[#583fdf] text-white flex items-center justify-center shadow-2xs transition-colors cursor-pointer"
                                  title={`Granted for ${role.name}. Click to revoke.`}
                                >
                                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                                </button>
                              ) : (
                                /* State 3: Unchecked / No Access */
                                <button
                                  type="button"
                                  onClick={() => handleToggle(role, p)}
                                  className="w-5 h-5 mx-auto rounded-md border-2 border-slate-300 dark:border-slate-600 hover:border-[#674FF5] bg-white dark:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
                                  title={`No access for ${role.name}. Click to grant.`}
                                />
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* 3. Bottom Legend */}
        <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-50/50 dark:bg-slate-800/30 text-xs">
          <div className="flex items-center gap-5 flex-wrap">
            {/* Allowed */}
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-md bg-[#674FF5] text-white flex items-center justify-center shadow-2xs">
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              </div>
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Allowed
              </span>
            </div>

            {/* Uncheckable */}
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-md border-2 border-purple-200 dark:border-purple-800/60 bg-purple-50/30 dark:bg-purple-950/20 flex items-center justify-center text-purple-400">
                <span className="w-2.5 h-0.5 bg-purple-400 rounded-full" />
              </div>
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Core Locked / Non-applicable
              </span>
            </div>

            {/* No Access */}
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-md border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800" />
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                No access
              </span>
            </div>
          </div>

          <div className="text-[11px] text-slate-400">
            Changes are saved in real-time to your institution RBAC engine
          </div>
        </div>
      </div>
    </div>
  );
};
