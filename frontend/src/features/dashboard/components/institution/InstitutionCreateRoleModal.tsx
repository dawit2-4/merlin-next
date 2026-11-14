"use client";

import React, { useState } from "react";
import {
  X,
  Shield,
  Loader2,
  AlertCircle,
} from "lucide-react";
import {
  InstitutionRole,
  InstitutionPermission,
  institutionService,
} from "@/features/institution/services/institutionService";

interface InstitutionCreateRoleModalProps {
  institutionId: string;
  permissions: InstitutionPermission[];
  isOpen: boolean;
  onClose: () => void;
  onRoleCreated: (newRole: InstitutionRole) => void;
  showToast?: (msg: string, type?: "success" | "info" | "error") => void;
}

export const InstitutionCreateRoleModal: React.FC<InstitutionCreateRoleModalProps> = ({
  institutionId,
  permissions,
  isOpen,
  onClose,
  onRoleCreated,
  showToast,
}) => {
  const [roleName, setRoleName] = useState("");
  const [scopeWord, setScopeWord] = useState("Institution");
  const [description, setDescription] = useState("");
  const [selectedPermissionIds, setSelectedPermissionIds] = useState<Set<number>>(new Set());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Group permissions by module
  const groupedPermissions = React.useMemo(() => {
    const groups: { [key: string]: InstitutionPermission[] } = {};
    permissions.forEach((p) => {
      const mod = p.module || "general";
      if (!groups[mod]) groups[mod] = [];
      groups[mod].push(p);
    });
    return groups;
  }, [permissions]);

  const togglePermission = (id: number) => {
    setSelectedPermissionIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleModuleAll = (perms: InstitutionPermission[]) => {
    const allSelected = perms.every((p) => selectedPermissionIds.has(p.id));
    setSelectedPermissionIds((prev) => {
      const next = new Set(prev);
      perms.forEach((p) => {
        if (allSelected) next.delete(p.id);
        else next.add(p.id);
      });
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleName.trim()) {
      setErrorMsg("Please enter a role name.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const fullDesc = `[Scope: ${scopeWord.trim() || "Institution"}] ${description.trim()}`.trim();
      const slug = roleName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

      const created = await institutionService.createInstitutionRole(institutionId, {
        name: roleName.trim(),
        slug,
        description: fullDesc,
        permission_ids: Array.from(selectedPermissionIds),
      });

      onRoleCreated(created);
      if (showToast) {
        showToast(`Role "${created.name}" successfully created!`, "success");
      }
      onClose();
      // Reset form
      setRoleName("");
      setScopeWord("Institution");
      setDescription("");
      setSelectedPermissionIds(new Set());
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create institution role";
      setErrorMsg(msg);
      if (showToast) showToast(msg, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-2xl max-h-[90vh] shadow-2xl p-6 sm:p-7 flex flex-col animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-100 dark:bg-purple-950/60 text-[#674FF5] flex items-center justify-center font-bold">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-heading font-extrabold text-lg text-slate-900 dark:text-white">
                Create Institution Role
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Define a custom role scoped to your institution and assign capabilities.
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

        {errorMsg && (
          <div className="mt-3 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs font-semibold text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0 mt-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Role Name *
              </label>
              <input
                type="text"
                placeholder="e.g. Department Head, Curriculum Lead"
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-[#674FF5]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Scope Tag
              </label>
              <input
                type="text"
                placeholder="e.g. STEM Dept, Grade 9, Institution"
                value={scopeWord}
                onChange={(e) => setScopeWord(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-[#674FF5]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Description
            </label>
            <textarea
              rows={2}
              placeholder="Responsibilities, department ownership, and notes..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-[#674FF5] resize-none"
            />
          </div>

          {/* Permissions selection */}
          <div className="flex-1 flex flex-col min-h-0 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Grant Permissions ({selectedPermissionIds.size} selected)
              </span>
              <button
                type="button"
                onClick={() => {
                  if (selectedPermissionIds.size === permissions.length) {
                    setSelectedPermissionIds(new Set());
                  } else {
                    setSelectedPermissionIds(new Set(permissions.map((p) => p.id)));
                  }
                }}
                className="text-[11px] font-semibold text-[#674FF5] hover:underline cursor-pointer"
              >
                {selectedPermissionIds.size === permissions.length ? "Deselect All" : "Select All"}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1 min-h-[160px]">
              {Object.entries(groupedPermissions).map(([mod, perms]) => {
                const isAllModule = perms.every((p) => selectedPermissionIds.has(p.id));

                return (
                  <div
                    key={mod}
                    className="p-3 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200/60 dark:border-slate-700">
                      <span className="text-xs font-bold capitalize text-slate-800 dark:text-slate-200">
                        {mod.replace(/_/g, " ")}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleModuleAll(perms)}
                        className="text-[10px] font-semibold text-[#674FF5] hover:underline cursor-pointer"
                      >
                        {isAllModule ? "Deselect" : "Select all"}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {perms.map((p) => {
                        const checked = selectedPermissionIds.has(p.id);

                        return (
                          <label
                            key={p.id}
                            className={`flex items-start gap-2 p-2 rounded-xl text-xs transition-colors cursor-pointer border ${
                              checked
                                ? "bg-white dark:bg-slate-800 border-[#674FF5]/30 text-slate-900 dark:text-white"
                                : "bg-white/50 dark:bg-slate-900/40 border-slate-200/60 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => togglePermission(p.id)}
                              className="mt-0.5 rounded text-[#674FF5] focus:ring-[#674FF5]"
                            />
                            <div className="min-w-0">
                              <span className="font-mono text-[10px] font-bold text-[#674FF5] block truncate">
                                {p.code}
                              </span>
                              <span className="text-[11px] text-slate-500 line-clamp-1">
                                {p.description || p.code}
                              </span>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting || !roleName.trim()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-[#674FF5] hover:bg-[#583fdf] shadow-md shadow-purple-500/20 disabled:opacity-50 transition-all cursor-pointer"
            >
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Create Role</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
