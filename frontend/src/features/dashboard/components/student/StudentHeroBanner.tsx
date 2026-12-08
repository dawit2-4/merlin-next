"use client";

import React from "react";
import { Play } from "lucide-react";

interface StudentHeroBannerProps {
  studentName: string;
  onContinueLearning?: () => void;
  onViewSchedule?: () => void;
}

export const StudentHeroBanner: React.FC<StudentHeroBannerProps> = ({
  studentName,
  onContinueLearning,
  onViewSchedule,
}) => {
  const firstName = studentName.split(" ")[0] || "Learner";

  return (
    <div className="relative rounded-3xl overflow-hidden shadow-card border border-emerald-950/20 text-white">
      {/* Background with deep dark green gradient and smooth organic curves */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#071F14] via-[#0E3523] to-[#082417]" />

      {/* Decorative Organic Wave Shapes */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-40">
        <svg
          className="absolute -right-20 -top-20 w-[600px] h-[600px] text-emerald-600/20"
          viewBox="0 0 400 400"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M380 200C380 320 280 400 160 380C40 360 -20 260 10 150C40 40 160 -10 270 20C350 40 380 120 380 200Z"
            fill="currentColor"
          />
        </svg>
        <svg
          className="absolute right-32 -bottom-24 w-[450px] h-[450px] text-emerald-400/10"
          viewBox="0 0 400 400"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="200" cy="200" r="180" fill="currentColor" />
        </svg>
        <div className="absolute top-0 right-0 w-80 h-full bg-gradient-to-l from-emerald-500/10 to-transparent" />
      </div>

      {/* Content Grid */}
      <div className="relative z-10 p-6 sm:p-8 lg:p-9 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        {/* Left: Text & CTA */}
        <div className="max-w-xl space-y-4">
          <div>
            <h1 className="text-2xl sm:text-3xl lg:text-[32px] font-extrabold tracking-tight text-white leading-tight">
              Welcome back, {firstName}
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/80 mt-1.5 leading-relaxed font-normal">
              Pick up where you left off and keep the momentum going.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onContinueLearning}
              className="px-5 py-2.5 rounded-xl bg-[#0D7A53] hover:bg-[#0A6645] text-white text-xs sm:text-sm font-semibold shadow-md shadow-emerald-950/40 hover:shadow-lg transition-all flex items-center gap-2 active:scale-95 cursor-pointer"
            >
              <div className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center">
                <Play className="w-2.5 h-2.5 fill-white text-white ml-0.5" />
              </div>
              <span>Continue Learning</span>
            </button>

            <button
              type="button"
              onClick={onViewSchedule}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white border border-white/20 text-xs sm:text-sm font-medium backdrop-blur-sm transition-all active:scale-95 cursor-pointer"
            >
              View Schedule
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
