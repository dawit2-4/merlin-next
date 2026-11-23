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
  Lock,
} from "lucide-react";
import {
  RoleItem,
  AdminUserListItem,
  AdminInstitutionListItem,
  adminService,
} from "@/features/admin/services/adminService";

interface AssignUserToRoleModalProps {
  role: RoleItem | null;
  isOpen: boolean;
  onClose: () => void;
  users: AdminUserListItem[];
  institutions: AdminInstitutionListItem[];
  onUserAssigned: (updatedUser: AdminUserListItem) => void;
}

export const AssignUserToRoleModal: React.FC<AssignUserToRoleModalProps> = ({
  role,
  isOpen,
  onClose,
  users,
  institutions,
  onUserAssigned,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedInstFilter, setSelectedInstFilter] = useState("all");
  const [filterMode, setFilterMode] = useState<"unassigned" | "all">("unassigned");
  const [assigningUserId, setAssigningUserId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const roleNameLower = role?.name?.toLowerCase() || "";

  const handleAssign = async (user: AdminUserListItem) => {
    if (!role) return;
    setAssigningUserId(user.id);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const updated = await adminService.assignUserRole(user.id, role.id, true);
      onUserAssigned(updated);
      setSuccessMsg(`"${user.email}" successfully added to ${role.name}!`);
      setTimeout(() => setSuccessMsg(null), 3500);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to assign role to user");
    } finally {
      setAssigningUserId(null);
    }
  };

  const filteredUsers = useMemo(() => {
    let list = users;

    // Filter by assignment status
    if (filterMode === "unassigned") {
      list = list.filter(
        (u) =>
          !(u.roles || [])
            .map((r) => r.toLowerCase())
            .includes(roleNameLower)
      );
    }

    // Filter by institution
    if (selectedInstFilter !== "all") {
      if (selectedInstFilter === "unaffiliated") {
        list = list.filter((u) => !u.institution_id && !u.institution_name);
      } else {
        list = list.filter(
          (u) =>
            u.institution_id === selectedInstFilter ||
            u.institution_name?.toLowerCase() === selectedInstFilter.toLowerCase()
        );
      }
    }

    // Filter by search query
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter((u) => {
        const name = `${u.learner_profile?.first_name || ""} ${u.learner_profile?.last_name || ""} ${u.educator_profile?.display_name || ""}`.toLowerCase();
        return (
          u.email.toLowerCase().includes(q) ||
          name.includes(q) ||
          (u.institution_name && u.institution_name.toLowerCase().includes(q))
        );
      });
    }

    return list;
  }, [users, filterMode, selectedInstFilter, searchTerm, roleNameLower]);

  if (!isOpen || !role) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-50 dark:bg-purple-950/50 text-[#674FF5] dark:text-purple-300 flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-heading font-extrabold text-base text-slate-900 dark:text-white capitalize">
                Add User to {role.name}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Assign this role to an existing user to grant its permissions and privileges.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Alerts */}
        {successMsg && (
          <div className="mx-6 mt-4 p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="mx-6 mt-4 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-300 text-xs flex items-center gap-2">
            <X className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Filter Bar */}
        <div className="p-6 pb-3 space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search users by email, name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-[#674FF5]"
              />
            </div>

            {/* Institution Filter */}
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <Building2 className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={selectedInstFilter}
                onChange={(e) => setSelectedInstFilter(e.target.value)}
                className="text-xs font-semibold px-2.5 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-[#674FF5]/20 cursor-pointer"
              >
                <option value="all">All Institutions</option>
                {institutions.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.name}
                  </option>
                ))}
                <option value="unaffiliated">Unaffiliated / Independent</option>
              </select>
            </div>
          </div>

          {/* Quick Filter Pill */}
          <div className="flex items-center justify-between text-xs pt-1">
            <div className="inline-flex rounded-xl p-0.5 bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setFilterMode("unassigned")}
                className={`px-3 py-1 rounded-lg transition-all ${
                  filterMode === "unassigned"
                    ? "bg-white dark:bg-slate-700 text-[#674FF5] dark:text-purple-300 shadow-2xs font-bold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                }`}
              >
                Available to Add ({users.filter((u) => !(u.roles || []).map((r) => r.toLowerCase()).includes(roleNameLower)).length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode("all")}
                className={`px-3 py-1 rounded-lg transition-all ${
                  filterMode === "all"
                    ? "bg-white dark:bg-slate-700 text-[#674FF5] dark:text-purple-300 shadow-2xs font-bold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                }`}
              >
                All Users ({users.length})
              </button>
            </div>

            <span className="text-slate-400 text-[11px]">
              Showing {filteredUsers.length} user{filteredUsers.length === 1 ? "" : "s"}
            </span>
          </div>
        </div>

        {/* User List */}
        <div className="flex-1 overflow-y-auto px-6 py-2 space-y-2">
          {filteredUsers.length === 0 ? (
            <div className="p-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
              <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
                No users found matching your search.
              </p>
            </div>
          ) : (
            filteredUsers.map((user) => {
              const isAlreadyAssigned = (user.roles || [])
                .map((r) => r.toLowerCase())
                .includes(roleNameLower);
              const isAssigning = assigningUserId === user.id;

              const name = user.learner_profile
                ? `${user.learner_profile.first_name} ${user.learner_profile.last_name}`
                : user.educator_profile
                ? user.educator_profile.display_name
                : user.email.split("@")[0];

              const initial = user.email.slice(0, 2).toUpperCase();

              return (
                <div
                  key={user.id}
                  className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 hover:border-purple-300 dark:hover:border-purple-800 transition-all flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-[#674FF5] dark:text-purple-300 font-bold text-xs flex items-center justify-center flex-shrink-0">
                      {initial}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-slate-900 dark:text-white truncate">
                          {name}
                        </span>
                        {user.status === "active" ? (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-2.5 h-2.5" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-red-500">
                            <Lock className="w-2.5 h-2.5" />
                            {user.status}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        <span className="text-[11px] text-slate-400 truncate">
                          {user.email}
                        </span>
                        {user.institution_name && (
                          <span className="text-[10px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 px-1.5 py-0.2 rounded border border-blue-200/60 dark:border-blue-800/50 inline-flex items-center gap-1 flex-shrink-0">
                            <Building2 className="w-2.5 h-2.5" />
                            <span className="truncate max-w-[140px]">{user.institution_name}</span>
                          </span>
                        )}
                      </div>
                      {/* Existing roles */}
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {user.roles?.map((r) => (
                          <span
                            key={r}
                            className={`px-1.5 py-0.2 rounded text-[9px] font-medium ${
                              r.toLowerCase() === roleNameLower
                                ? "bg-purple-100 text-[#674FF5] font-bold"
                                : "bg-slate-200/70 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                            }`}
                          >
                            {r}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Action Button */}
                  <div className="flex-shrink-0">
                    {isAlreadyAssigned ? (
                      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-[#674FF5] dark:text-purple-300 border border-purple-200 dark:border-purple-800 text-xs font-bold">
                        <Check className="w-3.5 h-3.5" />
                        <span>Assigned</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleAssign(user)}
                        disabled={isAssigning}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#674FF5] hover:bg-[#583fdf] text-white text-xs font-bold shadow-sm transition-all disabled:opacity-50 cursor-pointer"
                      >
                        {isAssigning ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Adding...</span>
                          </>
                        ) : (
                          <>
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>Add to Role</span>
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
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/30">
          <span className="text-xs text-slate-400">
            Assigned users inherit all permissions associated with this role.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
