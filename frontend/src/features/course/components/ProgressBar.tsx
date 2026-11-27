"use client";

import React from "react";
import { cn } from "@/utils/cn";

interface ProgressBarProps {
  progress: number; // 0-100
  className?: string;
  showLabel?: boolean;
  size?: "sm" | "md" | "lg";
  variant?: "default" | "gradient" | "striped";
  color?: "primary" | "emerald" | "blue" | "purple" | "amber" | "rose";
}

const sizeClasses = {
  sm: "h-1.5",
  md: "h-2.5",
  lg: "h-4",
};

const colorClasses = {
  primary: "bg-gradient-to-r from-[#FF6000] to-[#E85500]",
  emerald: "bg-gradient-to-r from-emerald-500 to-emerald-600",
  blue: "bg-gradient-to-r from-blue-500 to-blue-600",
  purple: "bg-gradient-to-r from-purple-500 to-purple-600",
  amber: "bg-gradient-to-r from-amber-500 to-amber-600",
  rose: "bg-gradient-to-r from-rose-500 to-rose-600",
};

const bgColorClasses = {
  primary: "bg-slate-200 dark:bg-slate-700",
  emerald: "bg-emerald-100 dark:bg-emerald-900/30",
  blue: "bg-blue-100 dark:bg-blue-900/30",
  purple: "bg-purple-100 dark:bg-purple-900/30",
  amber: "bg-amber-100 dark:bg-amber-900/30",
  rose: "bg-rose-100 dark:bg-rose-900/30",
};

export const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  className = "",
  showLabel = true,
  size = "md",
  variant = "gradient",
  color = "primary",
}) => {
  const clamped = Math.min(100, Math.max(0, progress));

  return (
    <div className={cn("w-full", className)}>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Progress</span>
        {showLabel && (
          <span className="text-xs font-bold text-slate-900 dark:text-white">{clamped}%</span>
        )}
      </div>
      <div className={cn(
        "w-full rounded-full overflow-hidden relative",
        sizeClasses[size],
        bgColorClasses[color]
      )}>
        {variant === "striped" && (
          <div className="absolute inset-0 bg-[linear-gradient(45deg,rgba(255,255,255,.15)_25%,transparent_25%,transparent_50%,rgba(255,255,255,.15)_50%,rgba(255,255,255,.15)_75%,transparent_75%,transparent)] bg-[size:1rem_1rem] animate-[progress-stripe_1s_linear_infinite]" />
        )}
        <div
          className={cn(
            "h-full rounded-full transition-all duration-700 ease-out relative z-10",
            variant === "gradient" ? colorClasses[color] : "bg-slate-600 dark:bg-slate-400"
          )}
          style={{ width: `${clamped}%` }}
          role="progressbar"
          aria-valuenow={clamped}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>
      <style jsx>{`
        @keyframes progress-stripe {
          0% { background-position: 1rem 0; }
          100% { background-position: 0 0; }
        }
      `}</style>
    </div>
  );
};

export const CircularProgress: React.FC<{
  progress: number;
  size?: "sm" | "md" | "lg";
  strokeWidth?: number;
  className?: string;
  showLabel?: boolean;
  color?: "primary" | "emerald" | "blue" | "purple" | "amber" | "rose";
}> = ({
  progress,
  size = "md",
  strokeWidth = 4,
  className = "",
  showLabel = true,
  color = "primary",
}) => {
  const clamped = Math.min(100, Math.max(0, progress));
  const sizeMap = { sm: 40, md: 60, lg: 80 };
  const radius = (sizeMap[size] - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const colorMap = {
    primary: "stroke-[#FF6000]",
    emerald: "stroke-emerald-500",
    blue: "stroke-blue-500",
    purple: "stroke-purple-500",
    amber: "stroke-amber-500",
    rose: "stroke-rose-500",
  };

  const bgColorMap = {
    primary: "stroke-slate-200 dark:stroke-slate-700",
    emerald: "stroke-emerald-200 dark:stroke-emerald-800",
    blue: "stroke-blue-200 dark:stroke-blue-800",
    purple: "stroke-purple-200 dark:stroke-purple-800",
    amber: "stroke-amber-200 dark:stroke-amber-800",
    rose: "stroke-rose-200 dark:stroke-rose-800",
  };

  return (
    <div className={cn("relative inline-flex items-center justify-center", className)} style={{ width: sizeMap[size], height: sizeMap[size] }}>
      <svg className="transform -rotate-90" width={sizeMap[size]} height={sizeMap[size]}>
        <circle
          className={bgColorMap[color]}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="none"
          cx={sizeMap[size] / 2}
          cy={sizeMap[size] / 2}
          r={radius}
        />
        <circle
          className={cn(
            colorMap[color],
            "transition-all duration-700 ease-out",
            "stroke-linecap-round"
          )}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          fill="none"
          cx={sizeMap[size] / 2}
          cy={sizeMap[size] / 2}
          r={radius}
        />
      </svg>
      {showLabel && (
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-sm font-bold text-slate-900 dark:text-white">{clamped}%</span>
        </div>
      )}
    </div>
  );
};

export const StepProgress: React.FC<{
  currentStep: number;
  totalSteps: number;
  className?: string;
  showLabels?: boolean;
  labels?: string[];
  color?: "primary" | "emerald" | "blue" | "purple" | "amber" | "rose";
}> = ({
  currentStep,
  totalSteps,
  className = "",
  showLabels = true,
  labels,
  color = "primary",
}) => {
  const colorMap = {
    primary: "bg-[#FF6000] border-[#FF6000]",
    emerald: "bg-emerald-500 border-emerald-500",
    blue: "bg-blue-500 border-blue-500",
    purple: "bg-purple-500 border-purple-500",
    amber: "bg-amber-500 border-amber-500",
    rose: "bg-rose-500 border-rose-500",
  };

  const completedColor = colorMap[color];
  const pendingColor = "bg-slate-200 dark:bg-slate-700 border-slate-200 dark:border-slate-700";

  return (
    <div className={cn("flex items-center", className)}>
      {[...Array(totalSteps)].map((_, index) => {
        const step = index + 1;
        const isCompleted = step < currentStep;
        const isCurrent = step === currentStep;
        const isLast = step === totalSteps;

        return (
          <React.Fragment key={step}>
            <div className="relative flex items-center">
              <div className={cn(
                "w-8 h-8 rounded-full border-2 flex items-center justify-center text-white text-xs font-bold transition-all duration-300 z-10",
                isCompleted || isCurrent ? completedColor : pendingColor
              )}>
                {isCompleted ? (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  step
                )}
              </div>
              {!isLast && (
                <div className={cn(
                  "absolute left-1/2 w-full h-0.5 -ml-4 transition-all duration-300",
                  step < currentStep ? completedColor.replace("bg-", "bg-").replace("border-", "bg-") : pendingColor.replace("bg-", "bg-").replace("border-", "bg-")
                )} />
              )}
            </div>
            {showLabels && labels && labels[index] && (
              <div className="ml-2 text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap">
                {labels[index]}
              </div>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};