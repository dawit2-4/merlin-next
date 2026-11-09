"use client";

import React from "react";
import { Plus, Lock } from "lucide-react";

interface InstitutionActionButtonsProps {
  onAddLearnerClick: () => void;
  onAddEmployeeClick: () => void;
  onSendInviteClick: () => void;
  isRestricted?: boolean;
}

export const InstitutionActionButtons: React.FC<InstitutionActionButtonsProps> = ({
  onAddLearnerClick,
  onAddEmployeeClick,
  onSendInviteClick,
  isRestricted = false,
}) => {
  return (
    <div className="space-y-3">
      {/* Top Row: Add Learner + Add Employee */}
      <div className="grid grid-cols-2 gap-3">
        {/* Primary Accent: Add Learner (Reference pink / brand button) */}
        <button
          type="button"
          onClick={onAddLearnerClick}
          title={isRestricted ? "Locked: Verification under review" : undefined}
          className={`inline-flex items-center justify-center gap-1.5 py-3 px-3.5 rounded-2xl font-heading font-bold text-xs sm:text-sm border shadow-xs transition-all active:scale-[0.98] cursor-pointer ${
            isRestricted
              ? "bg-slate-100 hover:bg-slate-200 text-slate-500 border-slate-300"
              : "bg-[#FFBFE0]/90 hover:bg-[#FFA6D2] text-pink-950 border-[#FFA6D2]"
          }`}
        >
          <span>Add Learner</span>
          {isRestricted ? (
            <Lock className="w-3.5 h-3.5 text-slate-400" />
          ) : (
            <Plus className="w-4 h-4 stroke-[2.5]" />
          )}
        </button>

        {/* Secondary: Add Employee */}
        <button
          type="button"
          onClick={onAddEmployeeClick}
          title={isRestricted ? "Locked: Verification under review" : undefined}
          className={`inline-flex items-center justify-center gap-1.5 py-3 px-3.5 rounded-2xl font-heading font-bold text-xs sm:text-sm border shadow-xs transition-all active:scale-[0.98] cursor-pointer ${
            isRestricted
              ? "bg-slate-100 hover:bg-slate-200 text-slate-500 border-slate-300"
              : "bg-white hover:bg-slate-50 text-slate-800 border-slate-200/90"
          }`}
        >
          <span>Add Employee</span>
          {isRestricted ? (
            <Lock className="w-3.5 h-3.5 text-slate-400" />
          ) : (
            <Plus className="w-4 h-4 text-slate-500 stroke-[2.5]" />
          )}
        </button>
      </div>

      {/* Wide Send Invite button */}
      <button
        type="button"
        onClick={onSendInviteClick}
        title={isRestricted ? "Locked: Verification under review" : undefined}
        className={`w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl font-heading font-bold text-sm border shadow-xs transition-all active:scale-[0.98] cursor-pointer ${
          isRestricted
            ? "bg-slate-100 hover:bg-slate-200 text-slate-500 border-slate-300"
            : "bg-white hover:bg-slate-50 text-slate-800 border-slate-200/90"
        }`}
      >
        <span>Send Invite</span>
        {isRestricted ? (
          <Lock className="w-3.5 h-3.5 text-slate-400" />
        ) : (
          <Plus className="w-4 h-4 text-slate-500 stroke-[2.5]" />
        )}
      </button>
    </div>
  );
};

