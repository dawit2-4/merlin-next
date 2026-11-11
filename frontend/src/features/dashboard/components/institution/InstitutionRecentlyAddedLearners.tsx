/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useState, useMemo } from "react";
import {
  ChevronDown,
  Trash2,
  Edit2,
  UserPlus,
  GraduationCap,
  Loader2,
} from "lucide-react";
import { LearnerItem } from "./types";

interface InstitutionRecentlyAddedLearnersProps {
  learners: LearnerItem[];
  onAddLearnerClick: () => void;
  onEditLearner: (learner: LearnerItem) => void;
  onDeleteLearner: (id: string) => void;
  searchFilter?: string;
  isLoading?: boolean;
}

export const InstitutionRecentlyAddedLearners: React.FC<
  InstitutionRecentlyAddedLearnersProps
> = ({
  learners,
  onAddLearnerClick,
  onEditLearner,
  onDeleteLearner,
  searchFilter = "",
  isLoading = false,
}) => {
  const [selectedPeriod, setSelectedPeriod] = useState("Last 7 Months");
  const [isPeriodDropdownOpen, setIsPeriodDropdownOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const periods = ["Last 30 Days", "Last 7 Months", "This Academic Year", "All Time"];

  // Filtered learners based on external searchFilter
  const filteredLearners = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    if (!q) return learners;
    return learners.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.handle.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        l.department.toLowerCase().includes(q)
    );
  }, [learners, searchFilter]);

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(filteredLearners.map((l) => l.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const getStatusBadge = (status: LearnerItem["status"]) => {
    switch (status) {
      case "active":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>Active</span>
          </span>
        );
      case "pending":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200/60">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            <span>Pending</span>
          </span>
        );
      case "suspended":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/60">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
            <span>Suspended</span>
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs">
      {/* Header: Title and Period selector */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-5">
        <div>
          <h3 className="font-heading font-extrabold text-lg text-slate-900 tracking-tight">
            Recently Added Learners
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Active admissions and enrolled learner profiles
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Period dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsPeriodDropdownOpen(!isPeriodDropdownOpen)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors"
            >
              <span>{selectedPeriod}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {isPeriodDropdownOpen && (
              <div className="absolute right-0 mt-1.5 w-44 rounded-xl bg-white shadow-card border border-slate-200/80 py-1.5 z-30 text-xs">
                {periods.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setSelectedPeriod(p);
                      setIsPeriodDropdownOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-1.5 transition-colors ${
                      selectedPeriod === p
                        ? "bg-slate-50 font-bold text-brand-orange"
                        : "text-slate-700 hover:bg-slate-50 font-medium"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onAddLearnerClick}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-semibold shadow-xs transition-all active:scale-[0.98]"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Add Learner</span>
          </button>
        </div>
      </div>

      {/* Bulk actions banner if rows selected */}
      {selectedIds.length > 0 && (
        <div className="mb-4 p-3 rounded-2xl bg-orange-50 border border-orange-200/70 flex items-center justify-between text-xs text-slate-800">
          <span className="font-semibold text-brand-orange">
            {selectedIds.length} {selectedIds.length === 1 ? "learner" : "learners"} selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-2.5 py-1 rounded-lg text-slate-600 hover:bg-white text-xs font-medium"
            >
              Deselect
            </button>
            <button
              type="button"
              onClick={() => {
                alert(`Exporting ${selectedIds.length} learner records`);
              }}
              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 font-semibold text-xs"
            >
              Export
            </button>
          </div>
        </div>
      )}

      {/* Table Container with horizontal scrolling */}
      <div className="overflow-x-auto -mx-5 px-5 sm:mx-0 sm:px-0">
        <table className="w-full text-left border-collapse min-w-[620px]">
          <thead>
            <tr className="border-b border-slate-200/80 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              <th className="py-3 px-3 w-10">
                <input
                  type="checkbox"
                  checked={
                    filteredLearners.length > 0 &&
                    selectedIds.length === filteredLearners.length
                  }
                  onChange={handleSelectAll}
                  className="rounded border-slate-300 text-brand-orange focus:ring-brand-orange/20 cursor-pointer"
                  aria-label="Select all learners"
                />
              </th>
              <th className="py-3 px-3">Name</th>
              <th className="py-3 px-3">Status</th>
              <th className="py-3 px-3">Email address</th>
              <th className="py-3 px-3">Department / Program</th>
              <th className="py-3 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-slate-500">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Loader2 className="w-6 h-6 animate-spin text-brand-orange" />
                    <span className="text-xs font-medium text-slate-500">
                      Loading institution learners...
                    </span>
                  </div>
                </td>
              </tr>
            ) : filteredLearners.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center">
                  <div className="flex flex-col items-center justify-center max-w-sm mx-auto text-center px-4">
                    <div className="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center text-brand-orange mb-3">
                      <GraduationCap className="w-6 h-6" />
                    </div>
                    <h4 className="font-heading font-bold text-sm text-slate-900 mb-1">
                      {searchFilter ? "No matching learners" : "No learners enrolled yet"}
                    </h4>
                    <p className="text-xs text-slate-500 leading-relaxed mb-4">
                      {searchFilter
                        ? `No learners found matching "${searchFilter}". Try adjusting your keywords.`
                        : "There are currently no learners enrolled in this institution. When learners join or are admitted, their profiles will appear here."}
                    </p>
                    {!searchFilter && (
                      <button
                        type="button"
                        onClick={onAddLearnerClick}
                        className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-semibold shadow-xs transition-all"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Enroll First Learner</span>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              filteredLearners.map((learner) => {
                const isSelected = selectedIds.includes(learner.id);
                return (
                  <tr
                    key={learner.id}
                    className={`hover:bg-slate-50/60 transition-colors group ${
                      isSelected ? "bg-orange-50/30" : ""
                    }`}
                  >
                    <td className="py-3 px-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleSelect(learner.id)}
                        className="rounded border-slate-300 text-brand-orange focus:ring-brand-orange/20 cursor-pointer"
                        aria-label={`Select ${learner.name}`}
                      />
                    </td>

                    {/* Name + Avatar + Handle */}
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={
                            learner.avatarUrl ||
                            "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=64&h=64&fit=crop&crop=faces"
                          }
                          alt={learner.name}
                          className="w-8 h-8 rounded-full object-cover border border-slate-200 flex-shrink-0"
                        />
                        <div className="flex flex-col min-w-0">
                          <span className="font-heading font-bold text-sm text-slate-900 truncate">
                            {learner.name}
                          </span>
                          <span className="text-xs text-slate-400 truncate">
                            {learner.handle}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      {getStatusBadge(learner.status)}
                    </td>

                    {/* Email */}
                    <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                      {learner.email}
                    </td>

                    {/* Department badge */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="inline-flex px-2.5 py-0.5 rounded-lg text-xs font-medium bg-[#E0EDFF] text-[#1D4ED8]">
                        {learner.department}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => onDeleteLearner(learner.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Delete learner"
                          aria-label={`Delete ${learner.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditLearner(learner)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                          title="Edit learner"
                          aria-label={`Edit ${learner.name}`}
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
