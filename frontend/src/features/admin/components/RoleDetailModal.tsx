"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  X,
  Shield,
  ShieldCheck,
  Users,
  UserMinus,
  Key,
  Check,
  Calendar,
  Search,
  GraduationCap,
  BookOpen,
  Heart,
  Lock,
  CheckCircle2,
  ExternalLink,
  Building2,
  Loader2,
  AlertCircle,
} from "lucide-react";
import {
  RoleItem,
  AdminUserListItem,
  PermissionItem,
  AdminInstitutionListItem,
  adminService,
} from "@/features/admin/services/adminService";

interface RoleDetailModalProps {
  role: RoleItem | null;
  assignedUsers?: AdminUserListItem[];
  isOpen: boolean;
  onClose: () => void;
  onEditRole?: (role: RoleItem) => void;
  onSelectUser?: (user: AdminUserListItem) => void;
  onUserRemoved?: (updatedUser: AdminUserListItem, roleId: number) => void;
  initialTab?: "permissions" | "users" | "institutions";
}

export const RoleDetailModal: React.FC<RoleDetailModalProps> = ({
  role,
  assignedUsers = [],
  isOpen,
  onClose,
  onSelectUser,
  onUserRemoved,
  initialTab = "permissions",
}) => {
  const [activeTab, setActiveTab] = useState<"permissions" | "users" | "institutions">(
    initialTab || "permissions"
  );
  const [userSearch, setUserSearch] = useState("");
  const [userInstFilter, setUserInstFilter] = useState<string>("all");

  // Users for this role
  const [usersList, setUsersList] = useState<AdminUserListItem[]>(assignedUsers);
  const [usersLoading, setUsersLoading] = useState(false);
  const [removingUserId, setRemovingUserId] = useState<string | null>(null);
  const [confirmingUserId, setConfirmingUserId] = useState<string | null>(null);
  const [removeSuccessMsg, setRemoveSuccessMsg] = useState<string | null>(null);
  const [removeErrorMsg, setRemoveErrorMsg] = useState<string | null>(null);

  // Sync activeTab when modal opens or initialTab changes
  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab || "permissions");
    }
  }, [isOpen, initialTab]);

  // Load complete list of users assigned to this role
  useEffect(() => {
    if (isOpen && role) {
      setUsersLoading(true);
      setConfirmingUserId(null);
      setRemovingUserId(null);
      setRemoveSuccessMsg(null);
      setRemoveErrorMsg(null);
      adminService
        .getUsers({ role: role.name, limit: 100 })
        .then((res) => {
          setUsersList(res.users || []);
        })
        .catch(() => {
          setUsersList(assignedUsers || []);
        })
        .finally(() => {
          setUsersLoading(false);
        });
    } else if (!isOpen) {
      setUsersList([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, role?.id, role?.name]);

  // Assign to Institutions state
  const [institutions, setInstitutions] = useState<AdminInstitutionListItem[]>([]);
  const [selectedInstIds, setSelectedInstIds] = useState<Set<string>>(new Set());
  const [instLoading, setInstLoading] = useState(false);
  const [instSearch, setInstSearch] = useState("");
  const [isAssigningInsts, setIsAssigningInsts] = useState(false);
  const [assignSuccessMsg, setAssignSuccessMsg] = useState<string | null>(null);
  const [assignErrorMsg, setAssignErrorMsg] = useState<string | null>(null);

  // Load institutions whenever modal is open
  useEffect(() => {
    if (isOpen) {
      setInstLoading(true);
      adminService
        .getAdminInstitutions({ limit: 100 })
        .then((res) => setInstitutions(res.institutions || []))
        .catch(() => {})
        .finally(() => setInstLoading(false));
    }
  }, [isOpen]);

  const handleRemoveUserFromRole = async (user: AdminUserListItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!role) return;

    setRemovingUserId(user.id);
    setRemoveSuccessMsg(null);
    setRemoveErrorMsg(null);

    try {
      const updatedUser = await adminService.toggleUserRole(user.id, role.id, false);

      // Immediately remove from local list
      setUsersList((prev) => prev.filter((u) => u.id !== user.id));
      setConfirmingUserId(null);

      const userName = user.learner_profile
        ? `${user.learner_profile.first_name} ${user.learner_profile.last_name}`
        : user.educator_profile
        ? user.educator_profile.display_name
        : user.email;

      setRemoveSuccessMsg(`Removed "${userName}" from role "${role.name}".`);
      setTimeout(() => setRemoveSuccessMsg(null), 3500);

      if (onUserRemoved) {
        onUserRemoved(updatedUser, role.id);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to remove user from role";
      setRemoveErrorMsg(msg);
    } finally {
      setRemovingUserId(null);
    }
  };

  const handleAssignToInstitutions = async () => {
    if (!role || selectedInstIds.size === 0) return;
    setIsAssigningInsts(true);
    setAssignSuccessMsg(null);
    setAssignErrorMsg(null);
    try {
      const res = await adminService.assignPlatformRoleToInstitutions(
        role.id,
        Array.from(selectedInstIds)
      );
      setAssignSuccessMsg(`Role "${role.name}" successfully assigned to ${res.assigned_count} institution(s)!`);
      setSelectedInstIds(new Set());
    } catch (err: unknown) {
      setAssignErrorMsg(err instanceof Error ? err.message : "Failed to assign role to institutions");
    } finally {
      setIsAssigningInsts(false);
    }
  };

  const filteredInstitutions = useMemo(() => {
    if (!instSearch.trim()) return institutions;
    const term = instSearch.toLowerCase();
    return institutions.filter(
      (inst) =>
        inst.name.toLowerCase().includes(term) ||
        inst.slug.toLowerCase().includes(term) ||
        inst.contact_email?.toLowerCase().includes(term)
    );
  }, [institutions, instSearch]);

  const filteredUsers = useMemo(() => {
    let list = usersList;
    if (userInstFilter !== "all") {
      if (userInstFilter === "unaffiliated") {
        list = list.filter((u) => !u.institution_id && !u.institution_name);
      } else {
        list = list.filter(
          (u) =>
            u.institution_id === userInstFilter ||
            u.institution_name?.toLowerCase() === userInstFilter.toLowerCase()
        );
      }
    }
    if (userSearch.trim()) {
      const term = userSearch.toLowerCase();
      list = list.filter(
        (u) =>
          u.email.toLowerCase().includes(term) ||
          (u.learner_profile &&
            `${u.learner_profile.first_name} ${u.learner_profile.last_name}`
              .toLowerCase()
              .includes(term)) ||
          (u.educator_profile &&
            u.educator_profile.display_name.toLowerCase().includes(term)) ||
          (u.institution_name && u.institution_name.toLowerCase().includes(term))
      );
    }
    return list;
  }, [usersList, userInstFilter, userSearch]);

  // Group role permissions by module
  const groupedPermissions = useMemo(() => {
    if (!role?.permissions) return {};
    const groups: { [key: string]: PermissionItem[] } = {};
    role.permissions.forEach((p) => {
      const mod = p.module || "General";
      if (!groups[mod]) {
        groups[mod] = [];
      }
      groups[mod].push(p);
    });
    return groups;
  }, [role]);

  if (!isOpen || !role) return null;

  const getRoleBadgeStyle = (name: string) => {
    switch (name.toLowerCase()) {
      case "admin":
        return "bg-purple-100 dark:bg-purple-950/60 text-[#674FF5] dark:text-purple-300 border-purple-200 dark:border-purple-800";
      case "student":
        return "bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800";
      case "content-creator":
        return "bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800";
      case "curriculum-lead":
        return "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800";
      default:
        return "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700";
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex items-start justify-between pb-5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-purple-100 dark:bg-purple-950/60 text-[#674FF5] dark:text-purple-300 flex items-center justify-center flex-shrink-0 shadow-sm">
              <Shield className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-black text-slate-900 dark:text-white capitalize truncate">
                  {role.name}
                </h2>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getRoleBadgeStyle(
                    role.name
                  )}`}
                >
                  {role.is_system ? "System Built-In" : "Custom Role"}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {role.description || "No description provided for this role."}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex-shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Meta Cards */}
        <div className="grid grid-cols-3 gap-3 my-5">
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
              <span>Assigned Users</span>
            </div>
            <span className="text-xl font-black text-slate-900 dark:text-white">
              {usersLoading ? (
                <Loader2 className="w-4 h-4 animate-spin inline text-slate-400" />
              ) : (
                usersList.length
              )}
            </span>
            <span className="text-[10px] text-slate-400 block mt-0.5">Active holders</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
            <div className="flex items-center gap-1.5 text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">
              <Calendar className="w-3.5 h-3.5 text-emerald-500" />
              <span>Created</span>
            </div>
            <span className="text-xs font-bold text-slate-900 dark:text-white block truncate">
              {new Date(role.created_at).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </span>
            <span className="text-[10px] text-slate-400 block mt-0.5">Role established</span>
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
            onClick={() => setActiveTab("users")}
            className={`pb-3 px-4 text-xs font-bold transition-all border-b-2 cursor-pointer flex items-center gap-2 ${
              activeTab === "users"
                ? "border-[#674FF5] text-[#674FF5] dark:text-purple-300"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Assigned Users ({usersLoading ? "..." : usersList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("institutions")}
            className={`pb-3 px-4 text-xs font-bold transition-all border-b-2 cursor-pointer flex items-center gap-2 ${
              activeTab === "institutions"
                ? "border-[#674FF5] text-[#674FF5] dark:text-purple-300"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Assign to Institutions</span>
          </button>
        </div>

        {/* Tab 1: Permissions Details */}
        {activeTab === "permissions" && (
          <div className="space-y-4 flex-1 overflow-y-auto pr-1">
            {Object.keys(groupedPermissions).length === 0 ? (
              <div className="p-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                <ShieldCheck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
                  No permissions currently assigned to this role.
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Use the Roles &amp; Permissions matrix to allocate functional access privileges.
                </p>
              </div>
            ) : (
              Object.entries(groupedPermissions).map(([moduleName, perms]) => (
                <div
                  key={moduleName}
                  className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 p-4"
                >
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-200/60 dark:border-slate-800">
                    <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      {moduleName.replace("_", " ")}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">
                      {perms.length} permission{perms.length !== 1 ? "s" : ""}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {perms.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-start justify-between gap-3 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 text-xs shadow-2xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-[#674FF5] dark:text-purple-300 text-[11px]">
                              {p.code}
                            </span>
                          </div>
                          <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">
                            {p.description || "Standard platform capability."}
                          </p>
                        </div>
                        <div className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0 mt-0.5">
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

        {/* Tab 2: Assigned Users */}
        {activeTab === "users" && (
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
                  className="p-1 hover:bg-emerald-100 dark:hover:bg-emerald-900 rounded-lg text-emerald-600 cursor-pointer"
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
                  className="p-1 hover:bg-red-100 dark:hover:bg-red-900 rounded-lg text-red-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search assigned users by email or name..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-[#674FF5]"
                />
              </div>

              {/* Institution Filter Dropdown */}
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <Building2 className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={userInstFilter}
                  onChange={(e) => setUserInstFilter(e.target.value)}
                  className="text-xs font-semibold px-2.5 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-[#674FF5]/20 cursor-pointer"
                >
                  <option value="all">All Institutions ({usersList.length})</option>
                  {institutions.map((inst) => {
                    const count = usersList.filter(
                      (u) =>
                        u.institution_id === inst.id ||
                        u.institution_name?.toLowerCase() === inst.name.toLowerCase()
                    ).length;
                    return (
                      <option key={inst.id} value={inst.id}>
                        {inst.name} ({count})
                      </option>
                    );
                  })}
                  <option value="unaffiliated">Unaffiliated / Independent</option>
                </select>
              </div>
            </div>

            {usersLoading ? (
              <div className="p-12 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-[#674FF5] mb-2" />
                <p className="text-xs text-slate-500 font-semibold">Loading assigned users...</p>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="p-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
                  {userSearch || userInstFilter !== "all"
                    ? "No users match your filter criteria."
                    : "No users currently assigned to this role."}
                </p>
                {(userSearch || userInstFilter !== "all") && (
                  <button
                    type="button"
                    onClick={() => {
                      setUserSearch("");
                      setUserInstFilter("all");
                    }}
                    className="mt-2 text-xs text-[#674FF5] font-semibold hover:underline cursor-pointer"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {filteredUsers.map((u) => {
                  const initial = u.email.slice(0, 2).toUpperCase();
                  const name = u.learner_profile
                    ? `${u.learner_profile.first_name} ${u.learner_profile.last_name}`
                    : u.educator_profile
                    ? u.educator_profile.display_name
                    : u.email.split("@")[0];

                  return (
                    <div
                      key={u.id}
                      className="p-3 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 hover:border-purple-300 dark:hover:border-purple-800 transition-all flex items-center justify-between gap-3 group"
                    >
                      {/* Left: User info (clickable to view details) */}
                      <div
                        onClick={() => onSelectUser && onSelectUser(u)}
                        className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
                      >
                        <div className="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-[#674FF5] dark:text-purple-300 font-bold text-xs flex items-center justify-center flex-shrink-0">
                          {initial}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-slate-900 dark:text-white truncate group-hover:text-[#674FF5] transition-colors">
                              {name}
                            </span>
                            {u.status === "active" ? (
                              <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-emerald-600 dark:text-emerald-400">
                                <CheckCircle2 className="w-2.5 h-2.5" />
                                Active
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-red-500">
                                <Lock className="w-2.5 h-2.5" />
                                {u.status}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[11px] text-slate-400 truncate">
                              {u.email}
                            </span>
                            {u.institution_name && (
                              <span className="text-[10px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 px-1.5 py-0.2 rounded border border-blue-200/60 dark:border-blue-800/50 inline-flex items-center gap-1 flex-shrink-0">
                                <Building2 className="w-2.5 h-2.5" />
                                <span className="truncate max-w-[140px]">{u.institution_name}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right: Profile icons + Remove Action + Details */}
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {u.has_learner_profile && (
                          <span className="p-1 rounded-md bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400" title="Student">
                            <GraduationCap className="w-3.5 h-3.5" />
                          </span>
                        )}
                        {u.has_educator_profile && (
                          <span className="p-1 rounded-md bg-purple-50 text-purple-600 dark:bg-purple-950/50 dark:text-purple-400" title="Educator">
                            <BookOpen className="w-3.5 h-3.5" />
                          </span>
                        )}
                        {u.has_parent_profile && (
                          <span className="p-1 rounded-md bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400" title="Parent">
                            <Heart className="w-3.5 h-3.5" />
                          </span>
                        )}

                        {/* Remove from Role action */}
                        {confirmingUserId === u.id ? (
                          <div
                            className="flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/60 p-1 rounded-xl border border-rose-200 dark:border-rose-800 animate-in fade-in"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <span className="text-[10px] font-semibold text-rose-700 dark:text-rose-300 pl-1">
                              Remove?
                            </span>
                            <button
                              type="button"
                              disabled={removingUserId === u.id}
                              onClick={(e) => handleRemoveUserFromRole(u, e)}
                              className="px-2 py-0.5 rounded-lg text-[11px] font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition-all flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              {removingUserId === u.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <span>Yes</span>
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={removingUserId === u.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmingUserId(null);
                              }}
                              className="px-1.5 py-0.5 rounded-lg text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={removingUserId === u.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmingUserId(u.id);
                            }}
                            title={`Remove user from role "${role.name}"`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50/70 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 border border-rose-200/70 dark:border-rose-900/50 transition-colors cursor-pointer"
                          >
                            <UserMinus className="w-3.5 h-3.5 text-rose-500" />
                            <span className="hidden sm:inline">Remove</span>
                          </button>
                        )}

                        {onSelectUser && (
                          <button
                            type="button"
                            onClick={() => onSelectUser(u)}
                            title="View user details"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[#674FF5] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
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

        {/* Tab 3: Assign to Institutions */}
        {activeTab === "institutions" && (
          <div className="space-y-4 flex-1 overflow-y-auto pr-1">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  Batch Assign &quot;{role.name}&quot; to Institutions
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Select institutions that should receive this role. Their representatives will be able to assign it to educators.
                </p>
              </div>

              <button
                type="button"
                onClick={handleAssignToInstitutions}
                disabled={isAssigningInsts || selectedInstIds.size === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#674FF5] hover:bg-[#583fdf] shadow-md shadow-purple-500/20 disabled:opacity-50 transition-all cursor-pointer whitespace-nowrap self-stretch sm:self-auto justify-center"
              >
                {isAssigningInsts && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Assign to Selected ({selectedInstIds.size})</span>
              </button>
            </div>

            {assignSuccessMsg && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{assignSuccessMsg}</span>
              </div>
            )}

            {assignErrorMsg && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{assignErrorMsg}</span>
              </div>
            )}

            {/* Institution Search Filter */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={instSearch}
                onChange={(e) => setInstSearch(e.target.value)}
                placeholder="Search registered institutions by name, slug, email..."
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#674FF5]/20 focus:border-[#674FF5]"
              />
            </div>

            {instLoading ? (
              <div className="py-12 text-center text-slate-400">
                <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#674FF5] mb-2" />
                <p className="text-xs">Loading institutions...</p>
              </div>
            ) : filteredInstitutions.length === 0 ? (
              <div className="py-10 text-center text-slate-400 text-xs border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                <Building2 className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p>No institutions found.</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                <div className="flex items-center justify-between px-2 text-[11px] text-slate-400">
                  <span>Available Institutions ({filteredInstitutions.length})</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedInstIds.size === filteredInstitutions.length) {
                        setSelectedInstIds(new Set());
                      } else {
                        setSelectedInstIds(new Set(filteredInstitutions.map((i) => i.id)));
                      }
                    }}
                    className="text-[#674FF5] hover:underline font-semibold cursor-pointer"
                  >
                    {selectedInstIds.size === filteredInstitutions.length ? "Deselect All" : "Select All"}
                  </button>
                </div>

                {filteredInstitutions.map((inst) => {
                  const isChecked = selectedInstIds.has(inst.id);
                  return (
                    <label
                      key={inst.id}
                      className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                        isChecked
                          ? "bg-purple-50/60 dark:bg-purple-950/30 border-[#674FF5]"
                          : "bg-white dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-700/80 hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {
                            const next = new Set(selectedInstIds);
                            if (isChecked) {
                              next.delete(inst.id);
                            } else {
                              next.add(inst.id);
                            }
                            setSelectedInstIds(next);
                          }}
                          className="w-4 h-4 rounded text-[#674FF5] focus:ring-[#674FF5] border-slate-300 cursor-pointer"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {inst.name}
                          </p>
                          <p className="text-[10px] text-slate-400 truncate">
                            <span className="font-mono">{inst.slug}</span>
                            {inst.contact_email && ` • ${inst.contact_email}`}
                          </p>
                        </div>
                      </div>

                      <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                        {inst.institution_type?.replace(/_/g, " ")}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Modal Footer */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 mt-5 flex items-center justify-between gap-3">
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
