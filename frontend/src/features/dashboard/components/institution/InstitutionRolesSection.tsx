"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  Search,
  RefreshCw,
  Loader2,
  Lock,
  CheckCircle2,
  AlertCircle,
  Layers,
  Sparkles,
  Info,
  Building2,
  BookOpen,
  BarChart3,
  Users,
  ChevronDown,
  Filter,
} from "lucide-react";
import {
  institutionService,
  InstitutionRole,
  InstitutionPermission,
} from "@/features/institution/services/institutionService";

interface InstitutionRolesSectionProps {
  institutionId?: string;
  showToast?: (msg: string, type?: "success" | "info" | "error") => void;
}

// Module display metadata
const MODULE_CONFIG: Record<
  string,
  { label: string; icon: React.FC<{ className?: string }>; color: string }
> = {
  institution: {
    label: "Institution Administration",
    icon: Building2,
    color: "bg-blue-50 text-blue-700 border-blue-200",
  },
  content: {
    label: "Content & Curriculum",
    icon: BookOpen,
    color: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  grade_levels: {
    label: "Grade Levels & Programs",
    icon: Layers,
    color: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  analytics: {
    label: "Analytics & Reports",
    icon: BarChart3,
    color: "bg-amber-50 text-amber-700 border-amber-200",
  },
  users: {
    label: "User Management",
    icon: Users,
    color: "bg-purple-50 text-purple-700 border-purple-200",
  },
  rbac: {
    label: "Access Control & RBAC",
    icon: ShieldCheck,
    color: "bg-rose-50 text-rose-700 border-rose-200",
  },
  verifications: {
    label: "Verification Processing",
    icon: ShieldAlert,
    color: "bg-teal-50 text-teal-700 border-teal-200",
  },
};

export const InstitutionRolesSection: React.FC<InstitutionRolesSectionProps> = ({
  institutionId,
  showToast,
}) => {
  const [roles, setRoles] = useState<InstitutionRole[]>([]);
  const [allPermissions, setAllPermissions] = useState<InstitutionPermission[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedModule, setSelectedModule] = useState<string>("all");

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Tracks permission IDs currently in flight for toggle
  const [pendingToggles, setPendingToggles] = useState<Record<number, boolean>>({});
  const [isBatchUpdating, setIsBatchUpdating] = useState<boolean>(false);

  // Fetch roles and available permissions
  const loadData = useCallback(async () => {
    if (!institutionId) return;
    setIsLoading(true);
    setError(null);
    try {
      const [fetchedRoles, fetchedPerms] = await Promise.all([
        institutionService.getInstitutionRoles(institutionId),
        institutionService.getInstitutionPermissions(institutionId),
      ]);

      setRoles(fetchedRoles);
      setAllPermissions(fetchedPerms);

      // Select first role by default if none selected or not present
      if (fetchedRoles.length > 0) {
        setSelectedRoleId((prev) => {
          const exists = fetchedRoles.some((r) => r.id === prev);
          return exists ? prev : fetchedRoles[0].id;
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load roles and permissions";
      setError(msg);
      if (showToast) showToast(msg, "error");
    } finally {
      setIsLoading(false);
    }
  }, [institutionId, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Current active role object
  const activeRole = useMemo(() => {
    return roles.find((r) => r.id === selectedRoleId) || null;
  }, [roles, selectedRoleId]);

  // Set of granted permission IDs for the active role
  const activeRolePermissionIds = useMemo(() => {
    if (!activeRole?.permissions) return new Set<number>();
    return new Set(activeRole.permissions.map((p) => p.id));
  }, [activeRole]);

  // Supported permissions strictly from institution_roles model
  const institutionSupportedPermissions = useMemo(() => {
    const permMap = new Map<number, InstitutionPermission>();
    // Gather permissions present across institution-supported roles
    roles.forEach((r) => {
      r.permissions?.forEach((p) => {
        if (!permMap.has(p.id)) {
          permMap.set(p.id, p);
        }
      });
    });
    // Supplement with permissions fetched from backend for this institution
    allPermissions.forEach((p) => {
      if (!permMap.has(p.id)) {
        permMap.set(p.id, p);
      }
    });
    return Array.from(permMap.values()).sort((a, b) => {
      if (a.module !== b.module) return a.module.localeCompare(b.module);
      return a.code.localeCompare(b.code);
    });
  }, [roles, allPermissions]);

  // Available modules extracted strictly from institution supported role permissions
  const availableModules = useMemo(() => {
    const set = new Set<string>();
    institutionSupportedPermissions.forEach((p) => {
      if (p.module) set.add(p.module);
    });
    return Array.from(set).sort();
  }, [institutionSupportedPermissions]);

  // Filtered permissions by search and selected module
  const filteredPermissions = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return institutionSupportedPermissions.filter((perm) => {
      const matchesSearch =
        !q ||
        perm.code.toLowerCase().includes(q) ||
        (perm.description && perm.description.toLowerCase().includes(q)) ||
        perm.module.toLowerCase().includes(q);

      const matchesModule = selectedModule === "all" || perm.module === selectedModule;

      return matchesSearch && matchesModule;
    });
  }, [institutionSupportedPermissions, searchQuery, selectedModule]);

  // Group filtered permissions by module
  const groupedPermissions = useMemo(() => {
    const groups: Record<string, InstitutionPermission[]> = {};
    filteredPermissions.forEach((perm) => {
      const mod = perm.module || "other";
      if (!groups[mod]) groups[mod] = [];
      groups[mod].push(perm);
    });
    return groups;
  }, [filteredPermissions]);

  // Handle single permission toggle
  const handleToggle = async (permission: InstitutionPermission) => {
    if (!institutionId || !activeRole) return;

    // Check safeguard: representative cannot disable roles:manage
    const isRep = activeRole.slug === "institution_representative";
    const isManageRoles = permission.code === "institution:roles:manage";
    const isCurrentlyGranted = activeRolePermissionIds.has(permission.id);

    if (isRep && isManageRoles && isCurrentlyGranted) {
      if (showToast) {
        showToast("Cannot remove core role-management permission from the representative role", "error");
      }
      return;
    }

    const nextState = !isCurrentlyGranted;

    // Set pending state
    setPendingToggles((prev) => ({ ...prev, [permission.id]: true }));

    // Optimistic UI update
    setRoles((prevRoles) =>
      prevRoles.map((r) => {
        if (r.id !== activeRole.id) return r;
        const currentPerms = r.permissions || [];
        const nextPerms = nextState
          ? [...currentPerms, permission]
          : currentPerms.filter((p) => p.id !== permission.id);
        return { ...r, permissions: nextPerms };
      })
    );

    try {
      const updated = await institutionService.toggleRolePermission(
        institutionId,
        activeRole.id,
        permission.id,
        nextState
      );
      // Synchronize with server response
      setRoles((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      if (showToast) {
        showToast(
          `${permission.code} ${nextState ? "granted to" : "revoked from"} ${activeRole.name}`,
          "success"
        );
      }
    } catch (err: unknown) {
      // Revert optimistic update
      setRoles((prevRoles) =>
        prevRoles.map((r) => {
          if (r.id !== activeRole.id) return r;
          const currentPerms = r.permissions || [];
          const revertedPerms = isCurrentlyGranted
            ? [...currentPerms, permission]
            : currentPerms.filter((p) => p.id !== permission.id);
          return { ...r, permissions: revertedPerms };
        })
      );
      const msg = err instanceof Error ? err.message : "Failed to toggle permission";
      if (showToast) showToast(msg, "error");
    } finally {
      setPendingToggles((prev) => {
        const next = { ...prev };
        delete next[permission.id];
        return next;
      });
    }
  };

  // Grant or Revoke all permissions in a module for the active role
  const handleModuleBatch = async (moduleKey: string, grant: boolean) => {
    if (!institutionId || !activeRole || isBatchUpdating) return;

    const modulePerms = allPermissions.filter((p) => p.module === moduleKey);
    const modulePermIds = new Set(modulePerms.map((p) => p.id));

    let updatedPermIds: number[];
    if (grant) {
      const combined = new Set([...Array.from(activeRolePermissionIds), ...Array.from(modulePermIds)]);
      updatedPermIds = Array.from(combined);
    } else {
      updatedPermIds = Array.from(activeRolePermissionIds).filter((id) => !modulePermIds.has(id));
      // Safeguard: keep roles:manage for representative
      if (activeRole.slug === "institution_representative") {
        const managePerm = allPermissions.find((p) => p.code === "institution:roles:manage");
        if (managePerm && !updatedPermIds.includes(managePerm.id)) {
          updatedPermIds.push(managePerm.id);
        }
      }
    }

    setIsBatchUpdating(true);
    try {
      const updated = await institutionService.updateRolePermissions(
        institutionId,
        activeRole.id,
        updatedPermIds
      );
      setRoles((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      if (showToast) {
        showToast(
          `${grant ? "Granted" : "Revoked"} all ${MODULE_CONFIG[moduleKey]?.label || moduleKey} permissions for ${activeRole.name}`,
          "success"
        );
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to batch update permissions";
      if (showToast) showToast(msg, "error");
    } finally {
      setIsBatchUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Header */}
      <div className="p-6 md:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-blue-50 text-[#2563EB] border border-blue-100">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h2 className="font-heading font-extrabold text-xl text-slate-900">
                Roles & Permissions
              </h2>
            </div>
            <p className="text-xs text-slate-500 max-w-2xl">
              Configure fine-grained role-based access control (RBAC). Toggle permissions on or off
              for each role associated with your institution. Changes take effect immediately.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadData}
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors disabled:opacity-50"
              title="Refresh roles and permissions"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Roles Quick Summary Badges */}
        <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-100">
            <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider block">
              Institution Roles
            </span>
            <span className="font-heading font-extrabold text-lg text-slate-800">
              {roles.length}
            </span>
          </div>
          <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-100">
            <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider block">
              Total Permissions
            </span>
            <span className="font-heading font-extrabold text-lg text-slate-800">
              {allPermissions.length}
            </span>
          </div>
          <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-100">
            <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider block">
              Configured Modules
            </span>
            <span className="font-heading font-extrabold text-lg text-slate-800">
              {availableModules.length}
            </span>
          </div>
          <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-100">
            <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider block">
              Current Role Active
            </span>
            <span className="font-heading font-extrabold text-lg text-blue-600">
              {activeRolePermissionIds.size} / {allPermissions.length}
            </span>
          </div>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-600 mt-0.5" />
          <div className="flex-1 text-xs space-y-1">
            <p className="font-semibold">Unable to load roles & permissions</p>
            <p className="text-rose-700">{error}</p>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="text-xs font-semibold text-rose-800 underline hover:text-rose-900"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading State */}
      {isLoading ? (
        <div className="p-12 rounded-3xl bg-white border border-slate-200/80 shadow-xs flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-8 h-8 text-[#2563EB] animate-spin" />
          <p className="text-xs text-slate-500 font-medium">Loading institution roles and permissions...</p>
        </div>
      ) : (
        <>
          {/* Role Selection Tabs / Cards */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block px-1">
              Select Role to Configure
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {roles.map((role) => {
                const isSelected = role.id === selectedRoleId;
                const grantedCount = role.permissions?.length || 0;
                const totalCount = allPermissions.length;
                const isRep = role.slug === "institution_representative";

                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => setSelectedRoleId(role.id)}
                    className={`p-4 rounded-2xl text-left border transition-all relative overflow-hidden group ${
                      isSelected
                        ? "bg-white border-[#2563EB] ring-2 ring-blue-500/20 shadow-sm"
                        : "bg-white border-slate-200/80 hover:border-slate-300 hover:shadow-xs"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs ${
                            isSelected
                              ? "bg-blue-600 text-white"
                              : "bg-slate-100 text-slate-600 group-hover:bg-slate-200"
                          }`}
                        >
                          {role.name.charAt(0)}
                        </div>
                        <div>
                          <h3 className="font-heading font-bold text-sm text-slate-900 leading-tight">
                            {role.name}
                          </h3>
                          <span className="text-[11px] font-mono text-slate-400">
                            {role.slug}
                          </span>
                        </div>
                      </div>
                      {isRep && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                          <Sparkles className="w-2.5 h-2.5 text-amber-600" />
                          Admin
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-500 line-clamp-2 mb-3 min-h-[32px]">
                      {role.description || "Institution scoped access role."}
                    </p>

                    <div className="flex items-center justify-between text-[11px] pt-2 border-t border-slate-100">
                      <span className="text-slate-400">Permissions</span>
                      <span
                        className={`font-semibold ${
                          isSelected ? "text-blue-600" : "text-slate-700"
                        }`}
                      >
                        {grantedCount} / {totalCount} enabled
                      </span>
                    </div>

                    {/* Active role indicator stripe */}
                    {isSelected && (
                      <div className="absolute top-0 left-0 right-0 h-1 bg-[#2563EB]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Permissions Matrix for Active Role */}
          {activeRole && (
            <div className="rounded-3xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
              {/* Controls Header */}
              <div className="p-6 border-b border-slate-100 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h3 className="font-heading font-extrabold text-base text-slate-900 flex items-center gap-2">
                      <span>Permissions for {activeRole.name}</span>
                      <span className="text-xs font-normal text-slate-400 font-mono">
                        ({activeRole.slug})
                      </span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Toggle specific permission switches below to dynamically update this role&apos;s capabilities.
                    </p>
                  </div>

                  {/* Search Input */}
                  <div className="relative w-full md:w-72">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search permissions or code..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>

                {/* Module Selection Drop Down Menu */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-slate-100">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                      <Filter className="w-3.5 h-3.5 text-slate-500" />
                      <span>Select Module:</span>
                    </div>
                    <div className="relative min-w-[240px] sm:min-w-[280px]">
                      <select
                        value={selectedModule}
                        onChange={(e) => setSelectedModule(e.target.value)}
                        className="w-full appearance-none pl-3.5 pr-9 py-2 bg-slate-50 hover:bg-slate-100/80 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all cursor-pointer shadow-2xs"
                      >
                        <option value="all">
                          All Modules ({institutionSupportedPermissions.length} permissions)
                        </option>
                        {availableModules.map((mod) => {
                          const count = institutionSupportedPermissions.filter((p) => p.module === mod).length;
                          const meta = MODULE_CONFIG[mod] || {
                            label: mod.charAt(0).toUpperCase() + mod.slice(1),
                          };
                          return (
                            <option key={mod} value={mod}>
                              {meta.label} ({count} {count === 1 ? "permission" : "permissions"})
                            </option>
                          );
                        })}
                      </select>
                      <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  {selectedModule !== "all" && (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg">
                        Selected: {MODULE_CONFIG[selectedModule]?.label || selectedModule}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedModule("all")}
                        className="text-[11px] font-semibold text-slate-400 hover:text-slate-600 underline"
                      >
                        Show All
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Notice for Representative role safeguard */}
              {activeRole.slug === "institution_representative" && (
                <div className="mx-6 mt-6 p-3.5 rounded-2xl bg-blue-50/70 border border-blue-100 flex items-start gap-2.5 text-xs text-blue-900">
                  <Info className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">Security Safeguard:</span> As the primary
                    institution representative role, the core role-management permission (
                    <code className="px-1 py-0.5 rounded bg-blue-100 text-blue-800 font-mono text-[11px]">
                      institution:roles:manage
                    </code>
                    ) cannot be disabled to prevent accidental lockout from your administration panel.
                  </div>
                </div>
              )}

              {/* Grouped Permissions Content */}
              <div className="p-6 space-y-6">
                {Object.keys(groupedPermissions).length === 0 ? (
                  <div className="py-12 text-center space-y-2">
                    <ShieldAlert className="w-8 h-8 text-slate-300 mx-auto" />
                    <p className="text-sm font-semibold text-slate-700">No permissions match your filter</p>
                    <p className="text-xs text-slate-400">
                      Try clearing your search query or selecting another module.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setSelectedModule("all");
                      }}
                      className="mt-2 inline-flex px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition-colors"
                    >
                      Clear Filters
                    </button>
                  </div>
                ) : (
                  Object.entries(groupedPermissions).map(([modKey, perms]) => {
                    const meta = MODULE_CONFIG[modKey] || {
                      label: modKey.charAt(0).toUpperCase() + modKey.slice(1),
                      icon: Layers,
                      color: "bg-slate-100 text-slate-700 border-slate-200",
                    };
                    const Icon = meta.icon;

                    const grantedInGroup = perms.filter((p) => activeRolePermissionIds.has(p.id)).length;
                    const allGrantedInGroup = grantedInGroup === perms.length;

                    return (
                      <div
                        key={modKey}
                        className="rounded-2xl border border-slate-200/70 overflow-hidden bg-slate-50/40"
                      >
                        {/* Module Sub-Header */}
                        <div className="px-5 py-3.5 bg-white border-b border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <div className="p-1.5 rounded-lg bg-slate-100 text-slate-700">
                              <Icon className="w-4 h-4" />
                            </div>
                            <h4 className="font-heading font-bold text-sm text-slate-900">
                              {meta.label}
                            </h4>
                            <span className="text-[11px] font-semibold text-slate-400">
                              ({grantedInGroup}/{perms.length} active)
                            </span>
                          </div>

                          {/* Module Quick Batch Actions */}
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleModuleBatch(modKey, true)}
                              disabled={isBatchUpdating || allGrantedInGroup}
                              className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 hover:underline disabled:opacity-40 disabled:no-underline"
                            >
                              Grant All
                            </button>
                            <span className="text-slate-300">|</span>
                            <button
                              type="button"
                              onClick={() => handleModuleBatch(modKey, false)}
                              disabled={isBatchUpdating || grantedInGroup === 0}
                              className="text-[11px] font-semibold text-slate-500 hover:text-slate-700 hover:underline disabled:opacity-40 disabled:no-underline"
                            >
                              Revoke All
                            </button>
                          </div>
                        </div>

                        {/* Module Permissions Grid */}
                        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                          {perms.map((permission) => {
                            const isGranted = activeRolePermissionIds.has(permission.id);
                            const isPending = !!pendingToggles[permission.id];
                            const isRep = activeRole.slug === "institution_representative";
                            const isLocked = isRep && permission.code === "institution:roles:manage";

                            return (
                              <div
                                key={permission.id}
                                className={`p-3.5 rounded-xl border transition-all flex items-start justify-between gap-3 ${
                                  isGranted
                                    ? "bg-white border-blue-200 shadow-xs"
                                    : "bg-white/70 border-slate-200/70 opacity-80"
                                }`}
                              >
                                <div className="space-y-1 min-w-0 flex-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-mono text-xs font-semibold text-slate-900">
                                      {permission.code}
                                    </span>
                                    {isGranted && (
                                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                                        <CheckCircle2 className="w-2.5 h-2.5" />
                                        Granted
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-slate-500 leading-relaxed">
                                    {permission.description || "No description provided."}
                                  </p>
                                </div>

                                {/* Toggle Switch */}
                                <div className="flex-shrink-0 pt-0.5">
                                  {isLocked ? (
                                    <div
                                      className="p-1 text-slate-400"
                                      title="This essential administrative permission cannot be revoked from the representative role."
                                    >
                                      <Lock className="w-4 h-4 text-slate-400" />
                                    </div>
                                  ) : isPending ? (
                                    <div className="w-11 h-6 flex items-center justify-center">
                                      <Loader2 className="w-4 h-4 text-[#2563EB] animate-spin" />
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      role="switch"
                                      aria-checked={isGranted}
                                      onClick={() => handleToggle(permission)}
                                      disabled={isBatchUpdating}
                                      className={`w-11 h-6 rounded-full transition-colors relative flex items-center px-0.5 focus:outline-none focus:ring-2 focus:ring-blue-500/30 ${
                                        isGranted ? "bg-[#2563EB]" : "bg-slate-200"
                                      }`}
                                      title={`Click to ${isGranted ? "revoke" : "grant"} ${permission.code}`}
                                    >
                                      <span
                                        className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform transform ${
                                          isGranted ? "translate-x-5" : "translate-x-0"
                                        }`}
                                      />
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
