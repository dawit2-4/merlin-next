"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { BreakdownItem } from "./types";

interface InstitutionApplicationBreakdownProps {
  totalCount?: number;
}

export const InstitutionApplicationBreakdown: React.FC<
  InstitutionApplicationBreakdownProps
> = ({ totalCount = 4000 }) => {
  const [selectedPeriod, setSelectedPeriod] = useState("Last 7 Months");
  const [isPeriodOpen, setIsPeriodOpen] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const periods = ["Last 30 Days", "Last 7 Months", "This Academic Year", "All Time"];

  // Exact matching categories from the reference image
  const breakdown: BreakdownItem[] = [
    {
      label: "Pending",
      count: 1600,
      percentage: 40,
      color: "#FBBF24", // Yellow
      bgClass: "bg-[#FBBF24]",
    },
    {
      label: "Closed",
      count: 400,
      percentage: 10,
      color: "#F472B6", // Rose/Pink
      bgClass: "bg-[#F472B6]",
    },
    {
      label: "Approved",
      count: 1400,
      percentage: 35,
      color: "#60A5FA", // Blue
      bgClass: "bg-[#60A5FA]",
    },
    {
      label: "Invitation Sent",
      count: 600,
      percentage: 15,
      color: "#C084FC", // Purple/Lavender
      bgClass: "bg-[#C084FC]",
    },
  ];

  // SVG Donut calculation constants
  const size = 180;
  const strokeWidth = 24;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Compute dash offsets for each segment
  let accumulatedPercent = 0;
  const segments = breakdown.map((item, index) => {
    const strokeDasharray = `${(item.percentage / 100) * circumference} ${circumference}`;
    const strokeDashoffset = -((accumulatedPercent / 100) * circumference);
    accumulatedPercent += item.percentage;
    return {
      ...item,
      strokeDasharray,
      strokeDashoffset,
      index,
    };
  });

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-heading font-extrabold text-base text-slate-900 tracking-tight">
          Application Breakdown
        </h3>

        {/* Filter dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsPeriodOpen(!isPeriodOpen)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 border border-slate-200 transition-colors"
          >
            <span>{selectedPeriod}</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {isPeriodOpen && (
            <div className="absolute right-0 mt-1.5 w-40 rounded-xl bg-white shadow-card border border-slate-200/80 py-1 z-30 text-xs">
              {periods.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setSelectedPeriod(p);
                    setIsPeriodOpen(false);
                  }}
                  className={`w-full text-left px-3 py-1.5 transition-colors ${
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
      </div>

      {/* Donut Chart Display */}
      <div className="flex justify-center my-3">
        <div className="relative w-[180px] h-[180px]">
          <svg className="w-full h-full -rotate-90" viewBox={`0 0 ${size} ${size}`}>
            {segments.map((seg) => (
              <circle
                key={seg.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={hoveredIndex === seg.index ? strokeWidth + 3 : strokeWidth}
                strokeDasharray={seg.strokeDasharray}
                strokeDashoffset={seg.strokeDashoffset}
                strokeLinecap="round"
                className="transition-all duration-200 cursor-pointer"
                onMouseEnter={() => setHoveredIndex(seg.index)}
                onMouseLeave={() => setHoveredIndex(null)}
              />
            ))}
          </svg>

          {/* Center Text */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
            <span className="font-heading font-extrabold text-2xl text-slate-900 tracking-tight leading-none">
              {hoveredIndex !== null ? breakdown[hoveredIndex].count : totalCount}
            </span>
            <span className="text-[11px] font-medium text-slate-400 mt-1 capitalize">
              {hoveredIndex !== null
                ? breakdown[hoveredIndex].label
                : "Total application"}
            </span>
          </div>
        </div>
      </div>

      {/* Legend & Breakdown Rows (Matching Reference Table) */}
      <div className="space-y-2.5 mt-5 pt-4 border-t border-slate-100">
        {breakdown.map((item, index) => (
          <div
            key={item.label}
            onMouseEnter={() => setHoveredIndex(index)}
            onMouseLeave={() => setHoveredIndex(null)}
            className={`flex items-center justify-between text-xs py-1 px-2 rounded-lg transition-colors cursor-pointer ${
              hoveredIndex === index ? "bg-slate-50 font-semibold" : "text-slate-600"
            }`}
          >
            {/* Color square + Label */}
            <div className="flex items-center gap-2.5 min-w-0">
              <span className={`w-3 h-3 rounded-md flex-shrink-0 ${item.bgClass}`} />
              <span className="font-medium text-slate-800 truncate">{item.label}</span>
            </div>

            {/* Numbers: Count and Percentage */}
            <div className="flex items-center gap-3 tabular-nums">
              <span className="font-bold text-slate-900">{item.count}</span>
              <span className="text-emerald-700 font-semibold w-9 text-right">
                {item.percentage}%
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
