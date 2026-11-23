"use client";

import React, { useState, useMemo } from "react";
import {
  Check,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import {
  RoleItem,
  PermissionItem,
  adminService,
} from "@/features/admin/services/adminService";

interface RolesPermissionsMatrixProps {
  roles: RoleItem[];
  permissions: PermissionItem[];
  onBackToCards: () => void;
  onRoleUpdated: (updatedRole: RoleItem) => void;
}

export const RolesPermissionsMatrix: React.FC<RolesPermissionsMatrixProps> = ({
  roles,
  permissions,
  onBackToCards,
  onRoleUpdated,
}) => {
  const [localRoles, setLocalRoles] = useState<RoleItem[]>(roles);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Sync roles when prop updates
  React.useEffect(() => {
    setLocalRoles(roles);
  }, [roles]);

  // Group permissions by module
  const groupedPermissions = useMemo(() => {
    const groups: { [module: string]: PermissionItem[] } = {};
    permissions.forEach((p) => {
      const mod = p.module || "General";
      if (!groups[mod]) {
        groups[mod] = [];
      }
      groups[mod].push(p);
    });
    return groups;
  }, [permissions]);

  // Format module name for clean category headers (e.g. "admin" -> "Administration", "institution" -> "Institutions")
  const formatModuleName = (mod: string) => {
    const map: { [k: string]: string } = {
      auth: "Authentication & Security",
      admin: "Platform Administration",
      institution: "Institutions & Members",
      student: "Student & Learning",
      learner: "Learner Records",
      educator: "Educator & Teaching",
      parent: "Parent & Guardian",
      content: "Courses & Content",
      billing: "Billing & Subscriptions",
      notification: "Notifications & Alerts",
    };
    return map[mod.toLowerCase()] || mod.charAt(0).toUpperCase() + mod.slice(1);
  };

  // Format permission code into human-friendly label (e.g. "users:read" -> "View users", "institution:members:manage" -> "Manage institution members")
  const formatPermissionTitle = (p: PermissionItem) => {
    if (p.description && p.description.length < 50) return p.description;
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
        approve: "Approve",
        reject: "Reject",
      };
      const verb = actionLabels[action] || action;
      return `${verb} ${entity}`.replace(/_/g, " ");
    }
    return p.code.replace(/[:_]/g, " ");
  };

  // Rule engine: Determine if a permission applies to a role
  const isPermissionApplicable = (role: RoleItem, perm: PermissionItem): boolean => {
    const rName = role.name.toLowerCase();
    const code = perm.code.toLowerCase();
    const mod = (perm.module || "").toLowerCase();

    // 1. Learner / Student roles cannot hold administrative, verification, or institution management permissions
    if (rName.includes("student") || rName.includes("learner")) {
      if (
        mod === "admin" ||
        mod === "institution" ||
        code.includes("manage") ||
        code.includes("delete") ||
        code.includes("approve") ||
        code.includes("reject") ||
        code.includes("write") ||
        code.includes("create")
      ) {
        return false;
      }
    }

    // 2. Parent roles cannot hold grading, curriculum teaching, or administrative platform permissions
    if (rName.includes("parent")) {
      if (
        mod === "admin" ||
        mod === "institution" ||
        code.includes("teach") ||
        code.includes("grade") ||
        code.includes("curriculum") ||
        code.includes("delete")
      ) {
        return false;
      }
    }

    // 3. Viewer / Guest roles cannot hold delete or mutation permissions
    if (rName.includes("viewer") || rName.includes("guest")) {
      if (
        code.includes("delete") ||
        code.includes("manage") ||
        code.includes("write") ||
        code.includes("create")
      ) {
        return false;
      }
    }

    // 4. Educator role cannot hold superadmin platform management
    if (rName === "educator") {
      if (
        code.includes("superadmin") ||
        (mod === "admin" && (code.includes("delete") || code.includes("role")))
      ) {
        return false;
      }
    }

    // 5. Institution representative cannot hold core platform superadmin
    if (rName.includes("representative")) {
      if (code.includes("superadmin") || (mod === "admin" && code.includes("system"))) {
        return false;
      }
    }

    return true;
  };

  // Handle permission toggle for a role
  const handleToggle = async (role: RoleItem, perm: PermissionItem) => {
    const cellKey = `${role.id}-${perm.id}`;
    if (savingKey) return;

    const currentPermIds = role.permissions?.map((p) => p.id) || [];
    const isGranted = currentPermIds.includes(perm.id);

    const updatedPermIds = isGranted
      ? currentPermIds.filter((id) => id !== perm.id)
      : [...currentPermIds, perm.id];

    // Optimistic update
    const updatedPermissions = isGranted
      ? (role.permissions || []).filter((p) => p.id !== perm.id)
      : [...(role.permissions || []), perm];

    const updatedRole: RoleItem = {
      ...role,
      permissions: updatedPermissions,
    };

    setLocalRoles((prev) =>
      prev.map((r) => (r.id === role.id ? updatedRole : r))
    );

    setSavingKey(cellKey);
    setSaveSuccess(false);
    setErrorMessage(null);

    try {
      const saved = await adminService.updateRole(role.id, {
        name: role.name,
        description: role.description || "",
        permission_ids: updatedPermIds,
      });
      onRoleUpdated(saved);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err: unknown) {
      // Revert optimistic update
      setLocalRoles((prev) =>
        prev.map((r) => (r.id === role.id ? role : r))
      );
      setErrorMessage(err instanceof Error ? err.message : "Failed to update role permissions");
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Header Bar matching screenshot */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-heading font-extrabold text-xl text-slate-900 dark:text-white tracking-tight">
            Roles and permissions
          </h2>
          <p className="text-xs text-slate-400 dark:text-slate-400 mt-1">
            Audited screen, {roles.length} roles and {permissions.length} permissions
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
                <th className="py-4 px-6 font-bold w-[300px]">Permission</th>
                {localRoles.map((role) => (
                  <th
                    key={role.id}
                    className="py-4 px-4 font-bold text-center capitalize min-w-[110px]"
                  >
                    {role.name}
                  </th>
                ))}
              </tr>
            </thead>

            {/* Table Body Grouped by Module */}
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {Object.entries(groupedPermissions).map(([moduleName, perms]) => (
                <React.Fragment key={moduleName}>
                  {/* Category Section Header Row */}
                  <tr className="bg-slate-50/60 dark:bg-slate-800/40 border-y border-slate-100 dark:border-slate-800">
                    <td
                      colSpan={localRoles.length + 1}
                      className="py-2 px-6 font-bold text-[11px] text-slate-400 dark:text-slate-400 uppercase tracking-wider"
                    >
                      {formatModuleName(moduleName)}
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
                          <p className="font-medium text-xs text-slate-800 dark:text-slate-200">
                            {formatPermissionTitle(p)}
                          </p>
                          <span className="font-mono text-[10px] text-slate-400 block truncate">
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
                                className="w-5 h-5 mx-auto rounded-md border-2 border-purple-200 dark:border-purple-800/60 bg-purple-50/30 dark:bg-purple-950/20 flex items-center justify-center cursor-not-allowed text-purple-400 dark:text-purple-400"
                                title={`Permission does not apply to ${role.name}`}
                              >
                                <span className="w-2.5 h-0.5 bg-purple-400 dark:bg-purple-400 rounded-full" />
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
              ))}
            </tbody>
          </table>
        </div>

        {/* 3. Bottom Legend matching screenshot */}
        <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-50/50 dark:bg-slate-800/30 text-xs">
          {/* Legend Items */}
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

            {/* Uncheckable / Own items only */}
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-md border-2 border-purple-200 dark:border-purple-800/60 bg-purple-50/30 dark:bg-purple-950/20 flex items-center justify-center text-purple-400">
                <span className="w-2.5 h-0.5 bg-purple-400 rounded-full" />
              </div>
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Not applicable (Uncheckable)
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

          {/* Instant Save Indicator */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {savingKey ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#674FF5]">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Saving changes...</span>
              </span>
            ) : saveSuccess ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Changes saved instantly</span>
              </span>
            ) : (
              <div className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Changes save instantly</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
