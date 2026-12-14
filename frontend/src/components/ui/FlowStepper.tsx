"use client";

import React from "react";
import clsx from "clsx";
import { useTranslation } from "@/i18n/LanguageContext";

export type StepKey = "account" | "verify" | "profile" | "dashboard";

interface FlowStepperProps {
  currentStep: StepKey;
  completedSteps?: StepKey[];
  className?: string;
}

const STEPS: { key: StepKey; labelKey: "auth.step.account" | "auth.step.verify" | "auth.step.profile" | "auth.step.dashboard" }[] = [
  { key: "account", labelKey: "auth.step.account" },
  { key: "verify", labelKey: "auth.step.verify" },
  { key: "profile", labelKey: "auth.step.profile" },
  { key: "dashboard", labelKey: "auth.step.dashboard" },
];

export const FlowStepper: React.FC<FlowStepperProps> = ({
  currentStep,
  completedSteps = [],
  className = "",
}) => {
  const { t } = useTranslation();
  const currentIndex = STEPS.findIndex((s) => s.key === currentStep);

  return (
    <div className={clsx("w-full max-w-sm mx-auto my-6 px-4", className)}>
      <div className="relative flex items-center justify-between">
        {/* Background Connecting Line */}
        <div className="absolute top-2 left-3 right-3 h-[2px] bg-slate-200 -z-0" />

        {STEPS.map((step, idx) => {
          const isCurrent = step.key === currentStep;
          const isCompleted =
            completedSteps.includes(step.key) || idx < currentIndex;

          return (
            <div
              key={step.key}
              className="relative z-10 flex flex-col items-center group"
            >
              {/* Step Circle Indicator */}
              <div
                className={clsx(
                  "w-4 h-4 rounded-full flex items-center justify-center transition-all duration-200",
                  isCurrent &&
                    "bg-[#FF6000] ring-4 ring-orange-100 scale-110",
                  isCompleted && !isCurrent && "bg-[#FF6000]",
                  !isCurrent && !isCompleted && "bg-slate-300"
                )}
              >
                {isCurrent && (
                  <span className="w-1.5 h-1.5 rounded-full bg-white block" />
                )}
              </div>

              {/* Step Label */}
              <span
                className={clsx(
                  "text-[11px] font-medium mt-2 transition-colors duration-200",
                  isCurrent && "text-primary-hover font-semibold",
                  isCompleted && !isCurrent && "text-slate-700",
                  !isCurrent && !isCompleted && "text-slate-400"
                )}
              >
                {t(step.labelKey)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
