"use client";

import React, { useState } from "react";
import { MoreHorizontal, ArrowUpRight, Eye, Download } from "lucide-react";

interface StatItem {
  id: string;
  title: string;
  value: string;
  trendText: string;
  trendPercentage: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  badgeBg: string;
  badgeText: string;
}

interface InstitutionStatsRowProps {
  onFilterChange?: (filter: string) => void;
}

export const InstitutionStatsRow: React.FC<InstitutionStatsRowProps> = ({
  onFilterChange,
}) => {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);

  const stats: StatItem[] = [
    {
      id: "total",
      title: "Total Application",
      value: "4000",
      trendText: "Last 7 Days",
      trendPercentage: "20%",
      bgClass: "bg-[#FFBFE0]/60", // Reference pink/magenta pastel card
      borderClass: "border-[#FFA6D2]/70",
      textClass: "text-slate-900",
      badgeBg: "bg-white/80",
      badgeText: "text-emerald-700",
    },
    {
      id: "pending",
      title: "Pending",
      value: "3,430",
      trendText: "Last 7 Days",
      trendPercentage: "20%",
      bgClass: "bg-[#FDE68A]", // Reference warm golden-yellow card
      borderClass: "border-[#FCD34D]",
      textClass: "text-slate-900",
      badgeBg: "bg-white/80",
      badgeText: "text-emerald-700",
    },
    {
      id: "approved",
      title: "Approved",
      value: "570",
      trendText: "Last 7 Days",
      trendPercentage: "20%",
      bgClass: "bg-[#BFDBFE]", // Reference soft periwinkle blue card
      borderClass: "border-[#93C5FD]",
      textClass: "text-slate-900",
      badgeBg: "bg-white/80",
      badgeText: "text-emerald-700",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-5">
      {stats.map((stat) => (
        <div
          key={stat.id}
          className={`relative rounded-3xl p-5 sm:p-6 transition-all duration-200 hover:shadow-md border ${stat.bgClass} ${stat.borderClass}`}
        >
          {/* Header of card: Title & Menu */}
          <div className="flex items-center justify-between mb-3">
            <span className="font-heading font-medium text-sm text-slate-800">
              {stat.title}
            </span>

            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setActiveMenu(activeMenu === stat.id ? null : stat.id)
                }
                className="p-1 rounded-full text-slate-700 hover:bg-black/5 transition-colors"
                aria-label={`Options for ${stat.title}`}
              >
                <MoreHorizontal className="w-5 h-5" />
              </button>

              {activeMenu === stat.id && (
                <div className="absolute right-0 mt-1 w-44 rounded-xl bg-white shadow-card border border-slate-200/80 py-1.5 z-20 text-xs font-medium text-slate-700">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveMenu(null);
                      if (onFilterChange) onFilterChange(stat.id);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-slate-50 text-left"
                  >
                    <Eye className="w-3.5 h-3.5 text-slate-400" />
                    <span>View breakdown</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveMenu(null)}
                    className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-slate-50 text-left"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-400" />
                    <span>Export metric data</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Big Metric Display */}
          <div className="mb-4">
            <span className="font-heading font-extrabold text-3xl sm:text-4xl text-slate-900 tracking-tight">
              {stat.value}
            </span>
          </div>

          {/* Trend Pill */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-700 font-medium">{stat.trendText}</span>
            <span
              className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full font-semibold ${stat.badgeBg} ${stat.badgeText}`}
            >
              <ArrowUpRight className="w-3 h-3" />
              <span>{stat.trendPercentage}</span>
            </span>
          </div>
        </div>
      ))}
    </div>
  );
};
