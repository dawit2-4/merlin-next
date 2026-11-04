"use client";

import React, { useState, useMemo } from "react";
import {
  X,
  Shield,
  ShieldCheck,
  Users,
  Key,
  Check,
  Calendar,
  Sliders,
  Search,
  GraduationCap,
  BookOpen,
  Heart,
  Lock,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import { RoleItem, AdminUserListItem, PermissionItem } from "@/features/admin/services/adminService";

interface RoleDetailModalProps {
  role: RoleItem | null;
  assignedUsers: AdminUserListItem[];
  isOpen: boolean;
  onClose: () => void;
  onEditRole?: (role: RoleItem) => void;
  onSelectUser?: (user: AdminUserListItem) => void;
}

export const RoleDetailModal: React.FC<RoleDetailModalProps> = ({
  role,
  assignedUsers,
  isOpen,
  onClose,
  onEditRole,
  onSelectUser,
}) => {
  const [activeTab, setActiveTab] = useState<"permissions" | "users">("permissions");
  const [userSearch, setUserSearch] = useState("");

  const filteredUsers = useMemo(() => {
    if (!userSearch.trim()) return assignedUsers;
    const term = userSearch.toLowerCase();
    return assignedUsers.filter(
      (u) =>
        u.email.toLowerCase().includes(term) ||
        (u.learner_profile &&
          `${u.learner_profile.first_name} ${u.learner_profile.last_name}`
            .toLowerCase()
            .includes(term)) ||
        (u.educator_profile &&
          u.educator_profile.display_name.toLowerCase().includes(term))
    );
  }, [assignedUsers, userSearch]);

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
              {role.user_count}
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
            <span>Assigned Users ({assignedUsers.length})</span>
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
                  Click &ldquo;Edit Role Permissions&rdquo; below to assign functional access privileges.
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
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search assigned users by email or name..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-[#674FF5]"
              />
            </div>

            {filteredUsers.length === 0 ? (
              <div className="p-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
                  {userSearch ? "No users match your search." : "No users currently assigned to this role."}
                </p>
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
                      onClick={() => onSelectUser && onSelectUser(u)}
                      className="p-3 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 hover:border-purple-300 dark:hover:border-purple-800 transition-all flex items-center justify-between gap-3 cursor-pointer group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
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
                          <span className="text-[11px] text-slate-400 block truncate">
                            {u.email}
                          </span>
                        </div>
                      </div>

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
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#674FF5] transition-colors ml-1" />
                      </div>
                    </div>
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

          {onEditRole && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onEditRole(role);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-[#674FF5] hover:bg-[#583fdf] shadow-md shadow-purple-500/25 transition-all cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Edit Role & Permissions</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
