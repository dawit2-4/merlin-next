"use client";

import React from "react";
import { BookOpen, Check, Clock, BarChart2, TrendingUp } from "lucide-react";
import { StudentStats } from "../../types/student";

interface StudentStatsRowProps {
  stats?: StudentStats;
}

export const StudentStatsRow: React.FC<StudentStatsRowProps> = ({ stats }) => {
  const defaultStats: StudentStats = {
    coursesEnrolled: 14,
    coursesEnrolledTrend: "+8% this month",
    completed: 9,
    completedTrend: "+6% this month",
    hoursLearned: 120,
    hoursLearnedTrend: "+6% this month",
    avgQuizScore: 70,
    avgQuizScoreTrend: "+3% this month",
  };

  const data = stats || defaultStats;

  const statCards = [
    {
      id: "enrolled",
      label: "Courses Enrolled",
      value: data.coursesEnrolled.toString(),
      trend: data.coursesEnrolledTrend,
      icon: BookOpen,
    },
    {
      id: "completed",
      label: "Completed",
      value: data.completed.toString(),
      trend: data.completedTrend,
      icon: Check,
    },
    {
      id: "hours",
      label: "Hours Learned",
      value: data.hoursLearned.toString(),
      trend: data.hoursLearnedTrend,
      icon: Clock,
    },
    {
      id: "quiz",
      label: "Avg. Quiz Score",
      value: `${data.avgQuizScore}%`,
      trend: data.avgQuizScoreTrend,
      icon: BarChart2,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
      {statCards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.id}
            className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs hover:shadow-soft transition-all duration-200 group"
          >
            {/* Top Icon Badge in Soft Mint */}
            <div className="w-10 h-10 rounded-xl bg-[#EAF5EE] text-[#0D7A53] flex items-center justify-center mb-4 transition-transform group-hover:scale-105">
              <Icon className="w-5 h-5 stroke-[2.2]" />
            </div>

            {/* Metric Value */}
            <div className="text-3xl font-extrabold tracking-tight text-slate-900 leading-none">
              {card.value}
            </div>

            {/* Metric Label */}
            <div className="text-xs sm:text-sm font-semibold text-slate-600 mt-2">
              {card.label}
            </div>

            {/* Trend Indicator with Up Arrow */}
            <div className="flex items-center gap-1 text-[11px] font-semibold text-[#0D7A53] mt-2">
              <TrendingUp className="w-3 h-3 stroke-[2.5]" />
              <span>{card.trend}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
