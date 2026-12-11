"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Mail,
  Search,
  RefreshCw,
  XCircle,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Filter,
  RotateCcw,
} from "lucide-react";
import {
  institutionService,
  InstitutionEducatorInvitation,
  InstitutionRole,
} from "@/features/institution/services/institutionService";
import { ApiError } from "@/lib/api";

interface InstitutionInvitationsSectionProps {
  institutionId?: string;
  onOpenInviteModal?: () => void;
  showToast?: (msg: string) => void;
}

export const InstitutionInvitationsSection: React.FC<InstitutionInvitationsSectionProps> = ({
  institutionId,
  showToast,
}) => {
  const [invitations, setInvitations] = useState<InstitutionEducatorInvitation[]>([]);
  const [roles, setRoles] = useState<InstitutionRole[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [pageSize] = useState<number>(10);

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [membershipTypeFilter, setMembershipTypeFilter] = useState<string>("all");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Action loading states
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Fetch institution roles for role filter dropdown
  useEffect(() => {
    if (!institutionId) return;
    institutionService
      .getInstitutionRoles(institutionId)
      .then((data) => {
        setRoles(data || []);
      })
      .catch((err) => {
        console.warn("Could not load roles for invitations filter:", err);
      });
  }, [institutionId]);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setCurrentPage(1);
    }, 350);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  const loadInvitations = useCallback(async () => {
    if (!institutionId) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await institutionService.listInvitations(institutionId, {
        page: currentPage,
        limit: pageSize,
        status: statusFilter === "all" ? undefined : statusFilter,
        membership_type: membershipTypeFilter === "all" ? undefined : membershipTypeFilter,
        role_id: roleFilter === "all" ? undefined : roleFilter,
        search: debouncedSearch || undefined,
      });
      setInvitations(res.items || []);
      setTotalCount(res.total || 0);
      setTotalPages(res.total_pages || 1);
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : "Failed to load invitations";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [institutionId, currentPage, pageSize, statusFilter, membershipTypeFilter, roleFilter, debouncedSearch]);

  useEffect(() => {
    loadInvitations();
  }, [loadInvitations]);

  const hasActiveFilters =
    statusFilter !== "all" ||
    membershipTypeFilter !== "all" ||
    roleFilter !== "all" ||
    Boolean(debouncedSearch) ||
    Boolean(searchQuery);

  const handleClearFilters = () => {
    setStatusFilter("all");
    setMembershipTypeFilter("all");
    setRoleFilter("all");
    setSearchQuery("");
    setDebouncedSearch("");
    setCurrentPage(1);
  };

  const handleResend = async (inv: InstitutionEducatorInvitation) => {
    if (actionLoadingId || !institutionId) return;
    setActionLoadingId(`resend-${inv.id}`);
    try {
      await institutionService.resendInvitation(institutionId, inv.id);
      showToast?.(`Fresh invitation token and email sent to ${inv.email}`);
      loadInvitations();
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : "Failed to resend invitation";
      showToast?.(`Error: ${msg}`);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRevoke = async (inv: InstitutionEducatorInvitation) => {
    if (actionLoadingId || !institutionId) return;
    if (!confirm(`Are you sure you want to revoke the invitation for ${inv.email}? The link will no longer be usable.`)) {
      return;
    }
    setActionLoadingId(`revoke-${inv.id}`);
    try {
      await institutionService.revokeInvitation(institutionId, inv.id);
      showToast?.(`Invitation for ${inv.email} has been revoked.`);
      loadInvitations();
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : "Failed to revoke invitation";
      showToast?.(`Error: ${msg}`);
    } finally {
      setActionLoadingId(null);
    }
  };

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200/80">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            Pending
          </span>
        );
      case "accepted":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Accepted
          </span>
        );
      case "expired":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            Expired
          </span>
        );
      case "revoked":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/80">
            <XCircle className="w-3.5 h-3.5 text-rose-500" />
            Revoked
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
            {status}
          </span>
        );
    }
  };

  const formatDate = (isoString?: string | null) => {
    if (!isoString) return "-";
    try {
      const date = new Date(isoString);
      return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(date);
    } catch {
      return isoString;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with Title and Refresh Action (Invite Educator button removed) */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-8 h-8 rounded-xl bg-orange-100 text-primary-hover flex items-center justify-center">
              <Mail className="w-4 h-4 stroke-[2.2]" />
            </div>
            <h2 className="font-heading font-extrabold text-lg text-slate-900 tracking-tight">
              Educator Invitations
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
              {totalCount} total
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Manage invitations sent to educators, track acceptance lifecycles, and resend or revoke links.
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
          <button
            type="button"
            onClick={loadInvitations}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-xs transition-all disabled:opacity-50 cursor-pointer"
            title="Refresh list"
            aria-label="Refresh invitations"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Dropdown Filters and Search Bar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3.5 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        {/* Dropdowns Row */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Filters:</span>
          </div>

          {/* Status Dropdown */}
          <div className="flex items-center gap-1.5">
            <label htmlFor="inv-status-filter" className="text-xs text-slate-600 font-medium">
              Status:
            </label>
            <div className="relative">
              <select
                id="inv-status-filter"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="appearance-none pl-3 pr-8 py-2 rounded-xl text-xs font-semibold bg-slate-50 border border-slate-200 text-slate-800 hover:bg-slate-100/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange transition-all cursor-pointer"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="accepted">Accepted</option>
                <option value="expired">Expired</option>
                <option value="revoked">Revoked</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Membership Type Dropdown */}
          <div className="flex items-center gap-1.5">
            <label htmlFor="inv-type-filter" className="text-xs text-slate-600 font-medium">
              Type:
            </label>
            <div className="relative">
              <select
                id="inv-type-filter"
                value={membershipTypeFilter}
                onChange={(e) => {
                  setMembershipTypeFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="appearance-none pl-3 pr-8 py-2 rounded-xl text-xs font-semibold bg-slate-50 border border-slate-200 text-slate-800 hover:bg-slate-100/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange transition-all cursor-pointer"
              >
                <option value="all">All Types</option>
                <option value="employee">Employee</option>
                <option value="contractor">Contractor</option>
                <option value="guest">Guest</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Role Dropdown */}
          {roles.length > 0 && (
            <div className="flex items-center gap-1.5">
              <label htmlFor="inv-role-filter" className="text-xs text-slate-600 font-medium">
                Role:
              </label>
              <div className="relative">
                <select
                  id="inv-role-filter"
                  value={roleFilter}
                  onChange={(e) => {
                    setRoleFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="appearance-none pl-3 pr-8 py-2 rounded-xl text-xs font-semibold bg-slate-50 border border-slate-200 text-slate-800 hover:bg-slate-100/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange transition-all cursor-pointer max-w-[180px] truncate"
                >
                  <option value="all">All Roles</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          )}

          {/* Reset Filters button */}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary-hover hover:text-primary-hover-hover hover:underline py-1 px-1.5 transition-all cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        {/* Email Search */}
        <div className="relative min-w-[220px] lg:max-w-xs w-full lg:w-auto">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search educator email..."
            className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange outline-none transition-all"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              title="Clear search"
            >
              <XCircle className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Table / Content Area */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-primary-hover" />
            <p className="text-xs font-medium">Loading invitations...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-3">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h4 className="font-heading font-bold text-sm text-slate-800 mb-1">
              Could not load invitations
            </h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mb-4">{error}</p>
            <button
              type="button"
              onClick={loadInvitations}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
            >
              Try Again
            </button>
          </div>
        ) : invitations.length === 0 ? (
          <div className="py-20 px-4 text-center">
            <div className="w-14 h-14 rounded-3xl bg-orange-50 text-primary-hover flex items-center justify-center mx-auto mb-3.5">
              <Mail className="w-7 h-7 stroke-[1.8]" />
            </div>
            <h4 className="font-heading font-extrabold text-base text-slate-900 mb-1">
              No educator invitations found
            </h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mb-5 leading-relaxed">
              {hasActiveFilters
                ? "No invitations matched your active search or filters. Try resetting filters to view all records."
                : "There are currently no educator invitations sent for this institution."}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/75 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Educator Email</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Invited Date</th>
                  <th className="py-3.5 px-4">Expiration</th>
                  <th className="py-3.5 px-4">Accepted Date</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {invitations.map((inv) => {
                  const isPending = inv.status === "pending";
                  const isExpired = inv.status === "expired";
                  const isAccepted = inv.status === "accepted";
                  const isRevoked = inv.status === "revoked";

                  const isResending = actionLoadingId === `resend-${inv.id}`;
                  const isRevoking = actionLoadingId === `revoke-${inv.id}`;

                  return (
                    <tr
                      key={inv.id}
                      className="hover:bg-slate-50/70 transition-colors group"
                    >
                      {/* Educator Email */}
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-xs uppercase flex-shrink-0">
                            {inv.email.slice(0, 2)}
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900 group-hover:text-primary-hover transition-colors">
                              {inv.email}
                            </div>
                            {inv.invited_by_email && (
                              <div className="text-[10px] text-slate-400">
                                Invited by: {inv.invited_by_email}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-4">{renderStatusBadge(inv.status)}</td>

                      {/* Role */}
                      <td className="py-4 px-4">
                        <span className="inline-block px-2 py-0.5 rounded-lg bg-slate-100 font-medium text-slate-800 text-[11px]">
                          {inv.role_name || "Educator"}
                        </span>
                      </td>

                      {/* Membership Type */}
                      <td className="py-4 px-4">
                        <span className="capitalize font-medium text-slate-600 text-xs">
                          {inv.membership_type}
                        </span>
                      </td>

                      {/* Sent Date */}
                      <td className="py-4 px-4 text-slate-500 whitespace-nowrap">
                        {formatDate(inv.created_at)}
                      </td>

                      {/* Expiration Date */}
                      <td className="py-4 px-4 text-slate-500 whitespace-nowrap">
                        {formatDate(inv.expires_at)}
                      </td>

                      {/* Accepted Date */}
                      <td className="py-4 px-4 text-slate-500 whitespace-nowrap">
                        {inv.accepted_at ? (
                          <span className="text-emerald-700 font-medium">
                            {formatDate(inv.accepted_at)}
                          </span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Resend button (available for pending and expired) */}
                          {(isPending || isExpired) && (
                            <button
                              type="button"
                              onClick={() => handleResend(inv)}
                              disabled={Boolean(actionLoadingId)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:text-primary-hover hover:bg-orange-50/50 hover:border-orange-200 text-xs font-semibold transition-all disabled:opacity-50"
                              title="Resend invitation email with new token"
                            >
                              {isResending ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <RefreshCw className="w-3.5 h-3.5" />
                              )}
                              <span>Resend</span>
                            </button>
                          )}

                          {/* Revoke button (available for pending) */}
                          {isPending && (
                            <button
                              type="button"
                              onClick={() => handleRevoke(inv)}
                              disabled={Boolean(actionLoadingId)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 text-rose-600 hover:bg-rose-50 hover:border-rose-200 text-xs font-semibold transition-all disabled:opacity-50"
                              title="Revoke invitation link"
                            >
                              {isRevoking ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-600" />
                              ) : (
                                <XCircle className="w-3.5 h-3.5" />
                              )}
                              <span>Revoke</span>
                            </button>
                          )}

                          {isAccepted && (
                            <span className="text-[11px] text-slate-400 italic">
                              Joined
                            </span>
                          )}

                          {isRevoked && (
                            <span className="text-[11px] text-slate-400 italic">
                              Revoked
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <div>
              Showing page <span className="font-bold text-slate-900">{currentPage}</span> of{" "}
              <span className="font-bold text-slate-900">{totalPages}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1 || isLoading}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                aria-label="Previous page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages || isLoading}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                aria-label="Next page"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
