"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Building2,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  Info,
  ChevronLeft,
  ChevronRight,
  Eye,
  RefreshCw,
  FileCheck,
  Mail,
  Phone,
  ArrowUpDown,
} from "lucide-react";
import {
  adminService,
  AdminInstitutionListItem,
  AdminInstitutionListFilter,
} from "@/features/admin/services/adminService";
import { InstitutionDetailModal } from "./InstitutionDetailModal";
import { InstitutionVerificationReviewModal } from "./InstitutionVerificationReviewModal";

interface InstitutionListTableProps {
  onSelectInstitution?: (institutionId: string) => void;
}

export const InstitutionListTable: React.FC<InstitutionListTableProps> = () => {
  const [institutions, setInstitutions] = useState<AdminInstitutionListItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [page, setPage] = useState<number>(1);
  const [limit] = useState<number>(10);

  // Filters
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [operationalStatusFilter, setOperationalStatusFilter] = useState<string>("all");
  const [verificationStatusFilter, setVerificationStatusFilter] = useState<string>("all");
  const [institutionTypeFilter, setInstitutionTypeFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("created_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  // Selected modals
  const [selectedInstitutionId, setSelectedInstitutionId] = useState<string | null>(null);
  const [reviewRequestId, setReviewRequestId] = useState<string | null>(null);

  const fetchInstitutions = useCallback(async () => {
    try {
      setLoading(true);
      const filter: AdminInstitutionListFilter = {
        page,
        limit,
        search: searchTerm.trim() || undefined,
        operational_status: operationalStatusFilter !== "all" ? operationalStatusFilter : undefined,
        verification_status: verificationStatusFilter !== "all" ? verificationStatusFilter : undefined,
        institution_type: institutionTypeFilter !== "all" ? institutionTypeFilter : undefined,
        sort_by: sortBy,
        sort_order: sortOrder,
      };

      const res = await adminService.getAdminInstitutions(filter);
      setInstitutions(res.institutions || []);
      setTotal(res.total || 0);
    } catch (err: unknown) {
      console.error("Failed to fetch institutions list:", err);
    } finally {
      setLoading(false);
    }
  }, [page, limit, searchTerm, operationalStatusFilter, verificationStatusFilter, institutionTypeFilter, sortBy, sortOrder]);

  useEffect(() => {
    fetchInstitutions();
  }, [fetchInstitutions]);

  const totalPages = Math.ceil(total / limit) || 1;

  const getVerificationBadge = (status?: string) => {
    const s = status || "unverified";
    switch (s) {
      case "verified":
      case "approved":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
            <CheckCircle2 className="w-3 h-3" /> Verified
          </span>
        );
      case "rejected":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300">
            <XCircle className="w-3 h-3" /> Rejected
          </span>
        );
      case "under_review":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
            <Clock className="w-3 h-3" /> Under Review
          </span>
        );
      case "requires_information":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300">
            <Info className="w-3 h-3" /> Requires Info
          </span>
        );
      case "pending":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
            <AlertCircle className="w-3 h-3" /> Pending Review
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <Clock className="w-3 h-3" /> Unverified
          </span>
        );
    }
  };

  const getOperationalBadge = (status?: string) => {
    const s = status || "pending";
    switch (s) {
      case "active":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Active
          </span>
        );
      case "suspended":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" /> Suspended
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Pending
          </span>
        );
    }
  };

  const toggleSort = (column: string) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(column);
      setSortOrder("desc");
    }
    setPage(1);
  };

  return (
    <div className="space-y-4">
      {/* Search and Filters Header */}
      <div className="flex flex-col gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search Bar */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              placeholder="Search by name, legal name, reg number, or email..."
              className="w-full text-xs pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#FF6000]"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchInstitutions()}
              title="Refresh list"
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors ml-auto md:ml-0"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* Multi-Filters Row */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
            <Filter className="w-3.5 h-3.5" />
            <span>Filters:</span>
          </div>

          {/* Operational Status Filter */}
          <div className="flex items-center gap-1">
            <span className="text-[11px] text-slate-400">Operation:</span>
            <select
              value={operationalStatusFilter}
              onChange={(e) => {
                setOperationalStatusFilter(e.target.value);
                setPage(1);
              }}
              className="text-xs font-medium px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-[#FF6000]"
            >
              <option value="all">All Operational</option>
              <option value="active">Active</option>
              <option value="pending">Pending</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>

          {/* Verification Status Filter */}
          <div className="flex items-center gap-1">
            <span className="text-[11px] text-slate-400">Verification:</span>
            <select
              value={verificationStatusFilter}
              onChange={(e) => {
                setVerificationStatusFilter(e.target.value);
                setPage(1);
              }}
              className="text-xs font-medium px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-[#FF6000]"
            >
              <option value="all">All Verification</option>
              <option value="verified">Verified</option>
              <option value="pending">Pending Review</option>
              <option value="under_review">Under Review</option>
              <option value="requires_information">Requires Info</option>
              <option value="rejected">Rejected</option>
              <option value="unverified">Unverified</option>
            </select>
          </div>

          {/* Institution Type Filter */}
          <div className="flex items-center gap-1">
            <span className="text-[11px] text-slate-400">Type:</span>
            <select
              value={institutionTypeFilter}
              onChange={(e) => {
                setInstitutionTypeFilter(e.target.value);
                setPage(1);
              }}
              className="text-xs font-medium px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-[#FF6000]"
            >
              <option value="all">All Types</option>
              <option value="university">University</option>
              <option value="college">College</option>
              <option value="high_school">High School</option>
              <option value="k12_school">K-12 School</option>
              <option value="elementary_school">Elementary School</option>
              <option value="vocational">Vocational</option>
            </select>
          </div>

          {/* Clear Filters Button if any active */}
          {(operationalStatusFilter !== "all" || verificationStatusFilter !== "all" || institutionTypeFilter !== "all" || searchTerm) && (
            <button
              onClick={() => {
                setOperationalStatusFilter("all");
                setVerificationStatusFilter("all");
                setInstitutionTypeFilter("all");
                setSearchTerm("");
                setPage(1);
              }}
              className="text-xs text-primary-hover hover:underline font-semibold ml-auto"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Institutions Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px] font-bold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th
                  onClick={() => toggleSort("name")}
                  className="py-3 px-4 cursor-pointer hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                >
                  <div className="flex items-center gap-1">
                    <span>Institution</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Contact Info</th>
                <th className="py-3 px-4">Verification</th>
                <th className="py-3 px-4">Operation</th>
                <th
                  onClick={() => toggleSort("created_at")}
                  className="py-3 px-4 cursor-pointer hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                >
                  <div className="flex items-center gap-1">
                    <span>Registered</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {loading && institutions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto text-primary-hover mb-2" />
                    <span>Loading registered institutions...</span>
                  </td>
                </tr>
              ) : institutions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-400">
                    <Building2 className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-700 mb-2" />
                    <p className="font-semibold text-slate-600 dark:text-slate-400">
                      No institutions found
                    </p>
                    <p className="text-[11px] mt-0.5">
                      {searchTerm || operationalStatusFilter !== "all" || verificationStatusFilter !== "all" || institutionTypeFilter !== "all"
                        ? "Try adjusting your search filters"
                        : "Registered institutions will appear here"}
                    </p>
                  </td>
                </tr>
              ) : (
                institutions.map((item) => {
                  const hasPendingVerification =
                    item.active_verification_request_id &&
                    (item.verification_status === "pending" ||
                      item.verification_status === "under_review" ||
                      item.verification_status === "requires_information");

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* Institution Name & Legal Name */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-orange-100 dark:bg-orange-950/40 text-primary-hover flex items-center justify-center font-bold flex-shrink-0">
                            <Building2 className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 dark:text-white">
                              {item.name}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {item.legal_name ? (
                                <span>Legal: {item.legal_name}</span>
                              ) : (
                                <span>Slug: {item.slug}</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Type */}
                      <td className="py-3.5 px-4">
                        <span className="font-semibold capitalize text-slate-800 dark:text-slate-200">
                          {item.institution_type?.replace(/_/g, " ")}
                        </span>
                      </td>

                      {/* Contact Info */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5">
                          {item.contact_email && (
                            <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                              <Mail className="w-3 h-3 text-slate-400 flex-shrink-0" />
                              <span className="truncate max-w-[160px]">{item.contact_email}</span>
                            </div>
                          )}
                          {item.contact_phone && (
                            <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                              <Phone className="w-3 h-3 text-slate-400 flex-shrink-0" />
                              <span>{item.contact_phone}</span>
                            </div>
                          )}
                          {!item.contact_email && !item.contact_phone && (
                            <span className="text-slate-400">—</span>
                          )}
                        </div>
                      </td>

                      {/* Verification Status */}
                      <td className="py-3.5 px-4">
                        {getVerificationBadge(item.verification_status)}
                      </td>

                      {/* Operational Status */}
                      <td className="py-3.5 px-4">
                        {getOperationalBadge(item.operational_status)}
                      </td>

                      {/* Registered Date */}
                      <td className="py-3.5 px-4">
                        <span className="text-slate-700 dark:text-slate-300">
                          {item.created_at ? new Date(item.created_at).toLocaleDateString() : "—"}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedInstitutionId(item.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
                            title="View Full Institution Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Details</span>
                          </button>

                          {hasPendingVerification && item.active_verification_request_id && (
                            <button
                              onClick={() => setReviewRequestId(item.active_verification_request_id!)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-primary hover:bg-primary-hover text-on-primary shadow-2xs transition-colors"
                              title="Review Pending Verification"
                            >
                              <FileCheck className="w-3.5 h-3.5" />
                              <span>Review</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {total > limit && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 text-xs">
            <span className="text-slate-500">
              Showing {(page - 1) * limit + 1} to{" "}
              {Math.min(page * limit, total)} of {total} institutions
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Page {page} of {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Institution Detail Modal */}
      {selectedInstitutionId && (
        <InstitutionDetailModal
          institutionId={selectedInstitutionId}
          onClose={() => setSelectedInstitutionId(null)}
          onReviewVerification={(requestId) => {
            setSelectedInstitutionId(null);
            setReviewRequestId(requestId);
          }}
        />
      )}

      {/* Verification Review Modal */}
      {reviewRequestId && (
        <InstitutionVerificationReviewModal
          requestId={reviewRequestId}
          onClose={() => setReviewRequestId(null)}
          onDecisionApplied={() => {
            fetchInstitutions();
          }}
        />
      )}
    </div>
  );
};
