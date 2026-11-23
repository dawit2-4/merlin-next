"use client";

import React, { useState, useEffect } from "react";
import { X, ShieldCheck, Check, AlertCircle, Loader2 } from "lucide-react";
import {
  PermissionItem,
  RoleItem,
  AdminInstitutionListItem,
  adminService,
} from "@/features/admin/services/adminService";

interface CreateRoleModalProps {
  permissions: PermissionItem[];
  isOpen: boolean;
  onClose: () => void;
  onRoleCreated: () => void;
  roleToEdit?: RoleItem | null;
}

export const CreateRoleModal: React.FC<CreateRoleModalProps> = ({
  permissions,
  isOpen,
  onClose,
  onRoleCreated,
  roleToEdit,
}) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [scopeWord, setScopeWord] = useState("Organization");
  const [selectedInstId, setSelectedInstId] = useState("all");
  const [institutions, setInstitutions] = useState<AdminInstitutionListItem[]>([]);
  const [selectedPermissionIds, setSelectedPermissionIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load institutions list for scoping
  useEffect(() => {
    if (isOpen) {
      adminService
        .getAdminInstitutions({ limit: 100 })
        .then((res) => setInstitutions(res.institutions || []))
        .catch(() => {});
    }
  }, [isOpen]);

  // Sync state whenever roleToEdit or isOpen changes
  useEffect(() => {
    if (roleToEdit) {
      setName(roleToEdit.name);
      // Extract scope if present in description
      const scopeMatch = roleToEdit.description?.match(/\[Scope:\s*([^\]]+)\]/i);
      if (scopeMatch && scopeMatch[1]) {
        setScopeWord(scopeMatch[1].trim());
        setDescription((roleToEdit.description || "").replace(/\[Scope:\s*[^\]]+\]\s*/i, ""));
      } else {
        setScopeWord(roleToEdit.is_system ? "Organization" : "Team");
        setDescription(roleToEdit.description || "");
      }
      setSelectedPermissionIds(roleToEdit.permissions?.map((p) => p.id) || []);
      setSelectedInstId("all");
      setError(null);
    } else {
      setName("");
      setDescription("");
      setScopeWord("Organization");
      setSelectedInstId("all");
      setSelectedPermissionIds([]);
      setError(null);
    }
  }, [roleToEdit, isOpen]);

  if (!isOpen) return null;

  const isEditing = Boolean(roleToEdit);

  const togglePermission = (id: number) => {
    setSelectedPermissionIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const selectAll = () => {
    setSelectedPermissionIds(permissions.map((p) => p.id));
  };

  const clearAll = () => {
    setSelectedPermissionIds([]);
  };

  // Group permissions by module
  const groupedPermissions: { [key: string]: PermissionItem[] } = {};
  permissions.forEach((perm) => {
    const mod = perm.module || "General";
    if (!groupedPermissions[mod]) {
      groupedPermissions[mod] = [];
    }
    groupedPermissions[mod].push(perm);
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please provide a role name");
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const formattedName = name.trim().toLowerCase().replace(/\s+/g, "-");
      const cleanScope = scopeWord.trim() || (selectedInstId !== "all" ? "Institution" : "Organization");
      const fullDescription = `[Scope: ${cleanScope}] ${description.trim()}`.trim();

      let savedRole: RoleItem;
      if (isEditing && roleToEdit) {
        savedRole = await adminService.updateRole(roleToEdit.id, {
          name: formattedName,
          description: fullDescription,
          permission_ids: selectedPermissionIds,
        });
      } else {
        savedRole = await adminService.createRole({
          name: formattedName,
          description: fullDescription,
          permission_ids: selectedPermissionIds,
        });
      }

      // If scoped strictly to an institution, assign the role to that institution
      if (selectedInstId && selectedInstId !== "all" && savedRole?.id) {
        try {
          await adminService.assignPlatformRoleToInstitutions(savedRole.id, [selectedInstId]);
        } catch {
          // Continue if already assigned
        }
      }

      onRoleCreated();
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save role";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-300 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {isEditing ? `Edit Role: ${roleToEdit?.name}` : "Create Platform Role"}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isEditing
                  ? "Update role description and manage assigned operational permissions"
                  : "Define a new role and assign operational permissions"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto py-4 space-y-5 flex-1 pr-1">
          {error && (
            <div className="flex items-center gap-2 p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/80 text-red-600 dark:text-red-300 text-xs">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Role Identifier / Name *
            </label>
            <input
              type="text"
              placeholder="e.g. curriculum-auditor or regional-manager"
              value={name}
              disabled={roleToEdit?.is_system}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/70 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#674FF5]/30 focus:border-[#674FF5] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              required
            />
            {roleToEdit?.is_system ? (
              <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1 font-medium">
                System role names cannot be renamed to protect core platform access control, but all associated permissions can be updated below.
              </p>
            ) : (
              <p className="text-[11px] text-slate-400 mt-1">
                Will be saved as lowercase with hyphens (e.g., student, admin, curriculum-auditor)
              </p>
            )}
          </div>

          {/* Scope and Institution Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Scope Word / Category *
              </label>
              <input
                type="text"
                placeholder="e.g. Organization, Team, College of Science"
                value={scopeWord}
                onChange={(e) => setScopeWord(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/70 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#674FF5]/30 focus:border-[#674FF5] transition-all"
                required
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Displayed as &quot;Scope: [Word]&quot; on the role card
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Applies Strictly to Institution
              </label>
              <select
                value={selectedInstId}
                onChange={(e) => {
                  setSelectedInstId(e.target.value);
                  if (e.target.value !== "all") {
                    const inst = institutions.find((i) => i.id === e.target.value);
                    if (inst && scopeWord === "Organization") {
                      setScopeWord(inst.name);
                    }
                  }
                }}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/70 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#674FF5]/30 focus:border-[#674FF5] transition-all cursor-pointer"
              >
                <option value="all">All Institutions (Global Role)</option>
                {institutions.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.name}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-400 mt-1">
                Select an institution if this role applies only to that institution
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Description
            </label>
            <textarea
              rows={2}
              placeholder="Describe the duties and intended scope of this role..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/70 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#674FF5]/30 focus:border-[#674FF5] transition-all"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Assigned Permissions ({selectedPermissionIds.length} of {permissions.length} selected)
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={selectAll}
                  className="text-xs text-[#674FF5] dark:text-purple-400 hover:underline font-medium"
                >
                  Select All
                </button>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <button
                  type="button"
                  onClick={clearAll}
                  className="text-xs text-slate-500 hover:underline font-medium"
                >
                  Clear All
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {Object.entries(groupedPermissions).map(([moduleName, perms]) => (
                <div
                  key={moduleName}
                  className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 space-y-2.5"
                >
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                    {moduleName} Module
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {perms.map((perm) => {
                      const isChecked = selectedPermissionIds.includes(perm.id);
                      return (
                        <div
                          key={perm.id}
                          onClick={() => togglePermission(perm.id)}
                          className={`flex items-start gap-2.5 p-2 rounded-xl border cursor-pointer select-none transition-all ${
                            isChecked
                              ? "bg-purple-50/80 dark:bg-purple-950/30 border-purple-300 dark:border-purple-800/80 text-purple-900 dark:text-purple-200"
                              : "bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700"
                          }`}
                        >
                          <div
                            className={`w-4 h-4 mt-0.5 rounded flex items-center justify-center flex-shrink-0 transition-colors ${
                              isChecked
                                ? "bg-[#674FF5] text-white"
                                : "border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                            }`}
                          >
                            {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                          <div className="min-w-0">
                            <span className="block text-xs font-semibold leading-tight truncate">
                              {perm.code}
                            </span>
                            <span className="block text-[10px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
                              {perm.description}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer actions */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3 flex-shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#674FF5] hover:bg-[#583fdf] text-white text-xs font-semibold shadow-md shadow-purple-500/20 transition-all disabled:opacity-50 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isEditing ? "Save & Update Permissions" : "Create Role"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
