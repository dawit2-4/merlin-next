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
  PauseCircle,
  PlayCircle,
  UserX,
  ChevronLeft,
  ChevronRight,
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
  const [pageSize] = useState<number>(12);

  const [statusFilter, setStatusFilter] = useState<string>("active");
  const [membershipTypeFilter, setMembershipTypeFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [selectedEducator, setSelectedEducator] = useState<InstitutionMember | null>(null);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setCurrentPage(1);
    }, 350);
    return () => clearTimeout(handler);
  }, [searchQuery]);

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

  const handleStatusChange = async (
    member: InstitutionMember,
    newStatus: "active" | "suspended" | "revoked"
  ) => {
    if (!institutionId || actionLoadingId) return;

    const actionWord =
      newStatus === "suspended"
        ? "suspend"
        : newStatus === "revoked"
        ? "revoke membership for"
        : "reactivate";

    if (
      !confirm(
        `Are you sure you want to ${actionWord} ${member.name || member.email}?`
      )
    ) {
      return;
    }

    setActionLoadingId(`status-${member.id}`);
    try {
      await institutionService.updateMemberStatus(
        institutionId,
        member.id,
        newStatus
      );
      showToast?.(
        `${member.name || member.email} has been ${
          newStatus === "suspended"
            ? "suspended"
            : newStatus === "revoked"
            ? "revoked"
            : "reactivated"
        }.`
      );
      loadEmployees();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Status update failed";
      showToast?.(`Error: ${msg}`, "info");
    } finally {
      setActionLoadingId(null);
    }
  };

  const getStatusBadge = (status: InstitutionMember["status"]) => {
    switch (status) {
      case "active":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>Active</span>
          </span>
        );
      case "suspended":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200/60">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            <span>Suspended</span>
          </span>
        );
      case "revoked":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200/60">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
            <span>Revoked</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700">
            <span>{status}</span>
          </span>
        );
    }
  };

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
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold shadow-button transition-all disabled:opacity-50 cursor-pointer"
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
            placeholder="Search educators by name, email, or headline..."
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
            title="Refresh employees list"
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
            <p className="font-bold">Failed to load members</p>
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
          <Loader2 className="w-7 h-7 text-brand-orange animate-spin" />
          <p className="text-xs font-semibold text-slate-600">
            Loading institution members...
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
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold shadow-button transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Invite First Educator</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* 6. Employee Cards Grid */}
      {!isLoading && !error && employees.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {employees.map((emp) => {
            const isRepresentative = emp.roles.some(
              (r) => r.slug === "institution_representative"
            );
            const joinedDateStr = emp.joined_at
              ? new Date(emp.joined_at).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })
              : "Recently joined";

            return (
              <div
                key={emp.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedEducator(emp)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedEducator(emp);
                  }
                }}
                className="group relative p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs hover:border-brand-orange/50 hover:shadow-md transition-all flex flex-col justify-between gap-4 cursor-pointer text-left focus:outline-none focus:ring-2 focus:ring-brand-orange/20"
              >
                {/* Top: Avatar, Name, Email */}
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-400 to-amber-500 text-white font-heading font-bold text-base flex items-center justify-center flex-shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
                        {(emp.name || emp.email).charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h4 className="font-heading font-bold text-sm text-slate-900 group-hover:text-brand-orange transition-colors truncate">
                            {emp.name || "Staff Member"}
                          </h4>
                          {isRepresentative && (
                            <span title="Institution Representative">
                              <ShieldCheck className="w-4 h-4 text-amber-500 flex-shrink-0" />
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 truncate">
                          {emp.email}
                        </p>
                      </div>
                    </div>

                    {/* Status Badge */}
                    <div className="flex-shrink-0">
                      {getStatusBadge(emp.status)}
                    </div>
                  </div>

                  {/* Metadata pills */}
                  <div className="mt-3.5 pt-3.5 border-t border-slate-100 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-slate-600">
                      <span className="text-slate-400">Role</span>
                      <span className="font-semibold text-brand-orange truncate max-w-[170px]">
                        {emp.primary_role}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-slate-600">
                      <span className="text-slate-400">Membership</span>
                      <span className="font-medium text-slate-700 capitalize">
                        {emp.membership_type}
                      </span>
                    </div>

                    {emp.department && (
                      <div className="flex items-center justify-between text-slate-600">
                        <span className="text-slate-400">Department</span>
                        <span className="font-medium text-slate-700 truncate max-w-[170px]">
                          {emp.department}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-slate-400 text-[11px]">
                      <span>Joined</span>
                      <span className="text-slate-600 font-medium">
                        {joinedDateStr}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom: Management Actions & Details Hint */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div
                    className="flex items-center gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {emp.status === "active" && !isRepresentative && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(emp, "suspended")}
                        disabled={actionLoadingId === `status-${emp.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-amber-700 hover:bg-amber-50 border border-amber-200/80 transition-colors cursor-pointer"
                      >
                        {actionLoadingId === `status-${emp.id}` ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <PauseCircle className="w-3.5 h-3.5" />
                        )}
                        <span>Suspend</span>
                      </button>
                    )}

                    {emp.status === "suspended" && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(emp, "active")}
                        disabled={actionLoadingId === `status-${emp.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50 border border-emerald-200/80 transition-colors cursor-pointer"
                      >
                        {actionLoadingId === `status-${emp.id}` ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <PlayCircle className="w-3.5 h-3.5" />
                        )}
                        <span>Reactivate</span>
                      </button>
                    )}

                    {emp.status !== "revoked" && !isRepresentative && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(emp, "revoked")}
                        disabled={actionLoadingId === `status-${emp.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-rose-700 hover:bg-rose-50 border border-rose-200/80 transition-colors cursor-pointer"
                      >
                        {actionLoadingId === `status-${emp.id}` ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <UserX className="w-3.5 h-3.5" />
                        )}
                        <span>Revoke</span>
                      </button>
                    )}

                    {isRepresentative && (
                      <span className="text-[11px] font-medium text-slate-400 italic">
                        Primary Administrator
                      </span>
                    )}
                  </div>

                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-orange group-hover:translate-x-0.5 transition-transform flex-shrink-0">
                    <span>Details</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 7. Pagination Bar */}
      {!isLoading && !error && totalPages > 1 && (
        <div className="flex items-center justify-between p-4 rounded-2xl bg-white border border-slate-200/80 text-xs">
          <span className="text-slate-500">
            Page {currentPage} of {totalPages} ({totalCount} total)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-600"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-600"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 8. Educator Detail & Management Modal */}
      {selectedEducator && (
        <EducatorDetailModal
          member={selectedEducator}
          institutionId={institutionId}
          onClose={() => setSelectedEducator(null)}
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
