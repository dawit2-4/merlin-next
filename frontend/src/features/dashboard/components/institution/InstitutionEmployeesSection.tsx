/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Users,
  Search,
  RefreshCw,
  Plus,
  Loader2,
  ShieldCheck,
  AlertCircle,
  MoreVertical,
  User,
  Sliders,
  PauseCircle,
  PlayCircle,
  UserX,
} from "lucide-react";
import {
  institutionService,
  InstitutionMember,
} from "@/features/institution/services/institutionService";
import { EducatorDetailModal } from "./EducatorDetailModal";

interface InstitutionEmployeesSectionProps {
  institutionId?: string;
  initialType?: "employee" | "educator" | "all";
  onInviteClick?: () => void;
  onViewInvitations?: () => void;
  isRestricted?: boolean;
  showToast?: (msg: string, type?: "success" | "info") => void;
}

export const InstitutionEmployeesSection: React.FC<
  InstitutionEmployeesSectionProps
> = ({
  institutionId,
  onInviteClick,
  isRestricted = false,
  showToast,
}) => {
  const [employees, setEmployees] = useState<InstitutionMember[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [pageSize] = useState<number>(10);

  const [statusFilter, setStatusFilter] = useState<string>("active");
  const [membershipTypeFilter, setMembershipTypeFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Selected educator & modal launch options
  const [selectedEducator, setSelectedEducator] = useState<InstitutionMember | null>(null);
  const [modalConfig, setModalConfig] = useState<{
    changeRole?: boolean;
    confirmAction?: "suspend" | "revoke" | "reactivate" | null;
  }>({});

  // Multi-selection checkboxes
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Action dropdown menu state (row ID of open menu)
  const [openActionMenuId, setOpenActionMenuId] = useState<string | null>(null);

  // Toggle switch in-flight state
  const [isTogglingStatusId, setIsTogglingStatusId] = useState<string | null>(null);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setCurrentPage(1);
    }, 350);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Close dropdown on outside click or ESC
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest("[data-action-menu]")) {
        setOpenActionMenuId(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenActionMenuId(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const loadEmployees = useCallback(async () => {
    if (!institutionId) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await institutionService.listMembers(institutionId, {
        page: currentPage,
        limit: pageSize,
        status: statusFilter === "all" ? "all" : statusFilter,
        type: "educator",
        membership_type: membershipTypeFilter === "all" ? undefined : membershipTypeFilter,
        search: debouncedSearch || undefined,
      });
      setEmployees(res.items || []);
      setTotalCount(res.total || 0);
      setTotalPages(res.total_pages || 1);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load educators";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [institutionId, currentPage, pageSize, statusFilter, membershipTypeFilter, debouncedSearch]);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  // Selection handlers
  const isAllSelected =
    employees.length > 0 && employees.every((e) => selectedIds.has(e.id));

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(employees.map((e) => e.id)));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Toggle access (active <-> suspended)
  const handleToggleAccess = async (emp: InstitutionMember) => {
    if (!institutionId) return;
    if (isRestricted) {
      showToast?.("Action restricted for this institution.", "info");
      return;
    }
    const newStatus: "active" | "suspended" =
      emp.status === "active" ? "suspended" : "active";

    setIsTogglingStatusId(emp.id);
    try {
      await institutionService.updateMemberStatus(
        institutionId,
        emp.id,
        newStatus,
        newStatus === "suspended" ? "Access suspended by representative" : undefined
      );
      setEmployees((prev) =>
        prev.map((m) => (m.id === emp.id ? { ...m, status: newStatus } : m))
      );
      showToast?.(
        `Access ${newStatus === "active" ? "enabled" : "suspended"} for ${
          emp.name || emp.email
        }`,
        "success"
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to toggle educator access";
      showToast?.(msg, "info");
    } finally {
      setIsTogglingStatusId(null);
    }
  };

  // Format Add Date (e.g. "March 23, 2024")
  const formatAddDate = (dateStr?: string | null) => {
    if (!dateStr) return "—";
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  // Rounded pill outline status badge matching the screenshot
  const getStatusBadge = (status: InstitutionMember["status"]) => {
    switch (status) {
      case "active":
        return (
          <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold border border-emerald-500 text-emerald-600 bg-emerald-50/40">
            Active
          </span>
        );
      case "suspended":
        return (
          <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold border border-amber-400 text-amber-600 bg-amber-50/40">
            Inactive
          </span>
        );
      case "revoked":
        return (
          <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold border border-rose-400 text-rose-600 bg-rose-50/40">
            Deleted
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold border border-slate-300 text-slate-600 bg-slate-50">
            {status}
          </span>
        );
    }
  };

  const startIndex = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endIndex = Math.min(currentPage * pageSize, totalCount);

  return (
    <div className="w-full space-y-6">
      {/* 1. Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-blue-100 text-blue-700 uppercase tracking-wider">
              Institution Scoped
            </span>
            <span className="text-xs text-slate-400 font-medium">
              {totalCount} {totalCount === 1 ? "Educator" : "Educators"}
            </span>
          </div>
          <h2 className="font-heading font-extrabold text-2xl text-slate-900 tracking-tight mt-1">
            Educator Directory
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage educators and teaching instructors belonging strictly to this institution.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {onInviteClick && (
            <button
              type="button"
              onClick={onInviteClick}
              disabled={isRestricted}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover hover:text-on-primary-hover text-on-primary text-xs font-bold shadow-button transition-all disabled:opacity-50 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Invite Educator</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Search & Filter Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 p-4 rounded-3xl bg-white border border-slate-200/80 shadow-xs">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search educators by name, email, or department..."
            className="w-full pl-9 pr-4 py-2 rounded-xl text-xs bg-slate-50 border border-slate-200/80 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange transition-all placeholder:text-slate-400"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* Membership Type Dropdown */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-slate-500 font-medium">Type:</span>
            <select
              value={membershipTypeFilter}
              onChange={(e) => {
                setMembershipTypeFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="text-xs font-semibold px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-orange/20 cursor-pointer"
            >
              <option value="all">All Types</option>
              <option value="employee">Employee</option>
              <option value="contractor">Contractor</option>
              <option value="guest">Guest</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="inline-flex rounded-xl p-1 bg-slate-100/80 border border-slate-200/60 text-xs">
            <button
              type="button"
              onClick={() => {
                setStatusFilter("active");
                setCurrentPage(1);
              }}
              className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                statusFilter === "active"
                  ? "bg-white text-emerald-800 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Active
            </button>
            <button
              type="button"
              onClick={() => {
                setStatusFilter("suspended");
                setCurrentPage(1);
              }}
              className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                statusFilter === "suspended"
                  ? "bg-white text-amber-800 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Suspended
            </button>
            <button
              type="button"
              onClick={() => {
                setStatusFilter("all");
                setCurrentPage(1);
              }}
              className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                statusFilter === "all"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              All
            </button>
          </div>

          <button
            type="button"
            onClick={() => loadEmployees()}
            disabled={isLoading}
            title="Refresh educators list"
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-slate-700 transition-colors"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`}
            />
          </button>
        </div>
      </div>

      {/* 3. Error Banner */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-3">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <div className="flex-1">
            <p className="font-bold">Failed to load educators</p>
            <p className="text-rose-700">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => loadEmployees()}
            className="px-3 py-1 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-700 text-xs"
          >
            Retry
          </button>
        </div>
      )}

      {/* 4. Loading State */}
      {isLoading && (
        <div className="p-12 rounded-3xl bg-white border border-slate-200/80 shadow-xs flex flex-col items-center justify-center text-center space-y-3">
          <Loader2 className="w-7 h-7 text-primary-hover animate-spin" />
          <p className="text-xs font-semibold text-slate-600">
            Loading institution educators...
          </p>
        </div>
      )}

      {/* 5. Empty State */}
      {!isLoading && !error && employees.length === 0 && (
        <div className="p-12 rounded-3xl bg-white border border-slate-200/80 shadow-xs text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
            <Users className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="font-heading font-extrabold text-base text-slate-900">
              {debouncedSearch || statusFilter !== "active" || membershipTypeFilter !== "all"
                ? "No matching educators found"
                : "No educators found"}
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {debouncedSearch
                ? `No educators matching "${debouncedSearch}". Try a different keyword.`
                : statusFilter !== "active" || membershipTypeFilter !== "all"
                ? "No educators found matching your active filter criteria."
                : "This institution has no active educators yet. You can invite educators using the button above."}
            </p>
          </div>

          {onInviteClick && !debouncedSearch && statusFilter === "active" && (
            <div className="pt-2">
              <button
                type="button"
                onClick={onInviteClick}
                disabled={isRestricted}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover hover:text-on-primary-hover text-on-primary text-xs font-bold shadow-button transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Invite First Educator</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Selection Summary Pill (if items selected) */}
      {!isLoading && !error && selectedIds.size > 0 && (
        <div className="flex items-center justify-between px-4 py-2.5 rounded-2xl bg-slate-900 text-white text-xs">
          <span className="font-semibold">
            {selectedIds.size} {selectedIds.size === 1 ? "educator" : "educators"} selected
          </span>
          <button
            type="button"
            onClick={() => setSelectedIds(new Set())}
            className="text-slate-300 hover:text-white underline text-xs font-medium cursor-pointer"
          >
            Clear selection
          </button>
        </div>
      )}

      {/* 6. Educators Directory Table Matching the Design */}
      {!isLoading && !error && employees.length > 0 && (
        <div className="rounded-3xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto min-h-[360px]">
            <table className="w-full text-left border-collapse min-w-[860px]">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/75 text-xs font-semibold text-slate-500">
                  {/* Select All Checkbox */}
                  <th className="py-4 px-4 w-12 text-center">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      onChange={toggleSelectAll}
                      className="w-4 h-4 rounded border-slate-300 text-primary-hover focus:ring-brand-orange/30 cursor-pointer"
                      aria-label="Select all educators"
                    />
                  </th>
                  <th className="py-4 px-4">User Name</th>
                  <th className="py-4 px-4">Email Address</th>
                  <th className="py-4 px-4">User Role</th>
                  <th className="py-4 px-4">Status</th>
                  <th className="py-4 px-4">Add Date</th>
                  <th className="py-4 px-4 text-center">Access</th>
                  <th className="py-4 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {employees.map((emp, index) => {
                  const isRepresentative = emp.roles.some(
                    (r) => r.slug === "institution_representative"
                  );
                  const isMenuOpen = openActionMenuId === emp.id;
                  const isSelected = selectedIds.has(emp.id);
                  const subtitleText =
                    emp.department ||
                    emp.headline ||
                    (emp.membership_type
                      ? `${emp.membership_type.charAt(0).toUpperCase() + emp.membership_type.slice(1)} Educator`
                      : "Instructor");

                  return (
                    <tr
                      key={emp.id}
                      className={`hover:bg-slate-50/70 transition-colors ${
                        isSelected ? "bg-orange-50/30" : ""
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="py-3.5 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => {
                            e.stopPropagation();
                            toggleSelectOne(emp.id);
                          }}
                          className="w-4 h-4 rounded border-slate-300 text-primary-hover focus:ring-brand-orange/30 cursor-pointer"
                          aria-label={`Select ${emp.name || emp.email}`}
                        />
                      </td>

                      {/* User Name with Circular Avatar & Subtitle */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          {emp.avatar_url ? (
                            <img
                              src={emp.avatar_url}
                              alt={emp.name || emp.email}
                              className="w-9 h-9 rounded-full object-cover border border-slate-200/80 shadow-2xs flex-shrink-0"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-orange-400 to-amber-500 text-white font-heading font-bold text-xs flex items-center justify-center flex-shrink-0 shadow-2xs">
                              {(emp.name || emp.email).charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0 max-w-[200px]">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-slate-900 truncate">
                                {emp.name || "Educator"}
                              </span>
                              {isRepresentative && (
                                <span title="Institution Representative">
                                  <ShieldCheck className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-400 block truncate">
                              {subtitleText}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Email Address */}
                      <td className="py-3.5 px-4 text-slate-600">
                        <span className="truncate block max-w-[210px]">{emp.email}</span>
                      </td>

                      {/* User Role */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-bold text-slate-900">
                          {emp.primary_role || emp.roles?.[0]?.name || "Educator"}
                        </span>
                      </td>

                      {/* Status (Pill outline badge) */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {getStatusBadge(emp.status)}
                      </td>

                      {/* Add Date */}
                      <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                        {formatAddDate(emp.joined_at || emp.created_at)}
                      </td>

                      {/* Access (Interactive Switch) */}
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={emp.status === "active"}
                          disabled={isTogglingStatusId === emp.id || isRestricted}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleAccess(emp);
                          }}
                          className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-brand-orange/30 ${
                            emp.status === "active" ? "bg-emerald-500" : "bg-slate-200"
                          } ${isTogglingStatusId === emp.id ? "opacity-50 cursor-wait" : ""}`}
                          title={
                            emp.status === "active"
                              ? "Active access. Click to suspend access"
                              : "Inactive access. Click to grant active access"
                          }
                        >
                          <span
                            aria-hidden="true"
                            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                              emp.status === "active" ? "translate-x-5" : "translate-x-0"
                            }`}
                          />
                        </button>
                      </td>

                      {/* Action (Three Dots Menu) */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap relative">
                        <div className="relative inline-block text-left" data-action-menu>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenActionMenuId(isMenuOpen ? null : emp.id);
                            }}
                            className={`w-8 h-8 rounded-xl border border-slate-200/80 hover:bg-slate-100 flex items-center justify-center text-slate-500 hover:text-slate-800 transition-colors cursor-pointer ${
                              isMenuOpen ? "bg-slate-100 text-slate-900 border-slate-300" : ""
                            }`}
                            title="Actions menu"
                            aria-label={`Actions for ${emp.name || emp.email}`}
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>

                          {/* Dropdown Floating Menu */}
                          {isMenuOpen && (
                            <div
                              className={`absolute right-0 w-44 rounded-2xl bg-white border border-slate-200 shadow-xl py-1.5 z-40 animate-in fade-in zoom-in-95 duration-100 ${
                                index >= Math.max(employees.length - 2, 0) && employees.length > 2
                                  ? "bottom-full mb-1"
                                  : "top-full mt-1"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionMenuId(null);
                                  setModalConfig({ changeRole: false, confirmAction: null });
                                  setSelectedEducator(emp);
                                }}
                                className="w-full text-left px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-primary-hover flex items-center gap-2.5 transition-colors cursor-pointer"
                              >
                                <User className="w-3.5 h-3.5 text-slate-400" />
                                <span>View Profile</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionMenuId(null);
                                  setModalConfig({ changeRole: true, confirmAction: null });
                                  setSelectedEducator(emp);
                                }}
                                className="w-full text-left px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-primary-hover flex items-center gap-2.5 transition-colors cursor-pointer"
                              >
                                <Sliders className="w-3.5 h-3.5 text-slate-400" />
                                <span>Edit Details</span>
                              </button>

                              <div className="my-1 border-t border-slate-100" />

                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionMenuId(null);
                                  handleToggleAccess(emp);
                                }}
                                className="w-full text-left px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 transition-colors cursor-pointer"
                              >
                                {emp.status === "active" ? (
                                  <>
                                    <PauseCircle className="w-3.5 h-3.5 text-amber-500" />
                                    <span>Suspend Access</span>
                                  </>
                                ) : (
                                  <>
                                    <PlayCircle className="w-3.5 h-3.5 text-emerald-500" />
                                    <span>Enable Access</span>
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionMenuId(null);
                                  setModalConfig({ changeRole: false, confirmAction: "revoke" });
                                  setSelectedEducator(emp);
                                }}
                                className="w-full text-left px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 transition-colors cursor-pointer"
                              >
                                <UserX className="w-3.5 h-3.5 text-rose-500" />
                                <span>Delete User</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 7. Pagination Bar Matching the Design ("Showing 1-10 from 56", Previous / Next) */}
      {!isLoading && !error && totalCount > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 text-xs">
          <div className="text-slate-500 font-medium">
            Showing <span className="font-bold text-slate-900">{startIndex}-{endIndex}</span> from{" "}
            <span className="font-bold text-slate-900">{totalCount}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1 || isLoading}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold transition-all shadow-2xs cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages || isLoading}
              className="px-4 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold transition-all shadow-2xs cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* 8. Educator Detail & Management Modal */}
      {selectedEducator && (
        <EducatorDetailModal
          member={selectedEducator}
          institutionId={institutionId}
          initialConfirmAction={modalConfig.confirmAction}
          initialChangeRole={modalConfig.changeRole}
          onClose={() => {
            setSelectedEducator(null);
            setModalConfig({});
          }}
          onMemberUpdated={(updated) => {
            setSelectedEducator(updated);
            setEmployees((prev) =>
              prev.map((e) => (e.id === updated.id ? updated : e))
            );
            loadEmployees();
          }}
          showToast={showToast}
        />
      )}
    </div>
  );
};

export const InstitutionEducatorsSection = InstitutionEmployeesSection;
