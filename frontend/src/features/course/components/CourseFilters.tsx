"use client";

import React, { useState } from "react";
import { Search, Filter, X, Clock } from "lucide-react";
import { cn } from "@/utils/cn";
import type { CourseStatus } from "@/types/course";

interface CourseFiltersProps {
  status?: CourseStatus;
  search?: string;
  onStatusChange: (status: CourseStatus | "") => void;
  onSearchChange: (search: string) => void;
  className?: string;
}

const STATUS_OPTIONS: { value: CourseStatus; label: string }[] = [
  { value: "published", label: "Published" },
  { value: "draft", label: "Draft" },
  { value: "archived", label: "Archived" },
];

export const CourseFilters: React.FC<CourseFiltersProps> = ({
  status,
  search,
  onStatusChange,
  onSearchChange,
  className = "",
}) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className={cn("flex flex-col sm:flex-row sm:items-center sm:gap-4", className)}>
      {/* Search */}
      <div className="relative flex-1 sm:w-auto">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="w-4 h-4 text-slate-400" />
        </div>
        <input
          type="search"
          placeholder="Search courses..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="block w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FF6000]/50 focus:border-[#FF6000] outline-none transition-all"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Status filter */}
      <div className="relative mt-3 sm:mt-0">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 w-full sm:w-48 px-3 py-2.5 text-sm border border-slate-200 rounded-xl bg-white text-slate-700 focus:ring-2 focus:ring-[#FF6000]/50 focus:border-[#FF6000] outline-none transition-all"
        >
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <span>{status ? status.charAt(0).toUpperCase() + status.slice(1) : "All statuses"}</span>
          <X className={`w-3 h-3 ml-auto transition-transform ${isOpen ? "rotate-180" : ""}`} />
        </button>

        {isOpen && (
          <div className="absolute z-50 mt-2 w-full sm:w-48 bg-white border border-slate-200 rounded-xl shadow-lg py-2 animate-in fade-in zoom-in-95 duration-200">
            <button
              type="button"
              onClick={() => onStatusChange("")}
              className={`w-full text-left px-3 py-2 text-sm transition-colors ${
                !status ? "bg-[#FF6000]/10 text-[#FF6000] font-bold" : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              All
            </button>
            {STATUS_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onStatusChange(opt.value);
                  setIsOpen(false);
                }}
                className={`w-full text-left px-3 py-2 text-sm transition-colors ${
                  status === opt.value
                    ? "bg-[#FF6000]/10 text-[#FF6000] font-bold"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
