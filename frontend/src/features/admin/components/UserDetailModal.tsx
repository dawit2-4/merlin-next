"use client";

import React from "react";
import {
  X,
  GraduationCap,
  BookOpen,
  Heart,
  Shield,
  CheckCircle2,
  AlertCircle,
  Clock,
  Eye,
  FileCheck,
  Building2,
} from "lucide-react";
import { AdminUserListItem } from "@/features/admin/services/adminService";

interface UserDetailModalProps {
  user: AdminUserListItem | null;
  onClose: () => void;
  onApproveStudent?: (learnerProfileId: string) => Promise<void>;
  onRejectStudent?: (learnerProfileId: string, reason?: string) => Promise<void>;
  onToggleStatus?: (userId: string, newStatus: string) => Promise<void>;
  onUnlockUser?: (userId: string) => Promise<void>;
  onSelectRole?: (roleName: string) => void;
  onViewDocument?: (doc: {
    url: string;
    name: string;
    type: string;
    studentName: string;
    studentEmail: string;
    gradeLevel: string;
    dateOfBirth?: string;
    verificationStatus?: string;
    learnerProfileId: string;
  }) => void;
}

export const UserDetailModal: React.FC<UserDetailModalProps> = ({
  user,
  onClose,
  onApproveStudent,
  onRejectStudent,
  onToggleStatus,
  onUnlockUser,
  onSelectRole,
  onViewDocument,
}) => {
  if (!user) return null;

  const initials = user.email.slice(0, 2).toUpperCase();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 font-bold text-lg flex items-center justify-center">
              {initials}
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {user.learner_profile
                  ? `${user.learner_profile.first_name} ${user.learner_profile.last_name}`
                  : user.educator_profile
                  ? user.educator_profile.display_name
                  : user.email.split("@")[0]}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Account Info */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-5">
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
            <span className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Status</span>
            <div className="flex items-center justify-between gap-1 mt-1">
              <span
                className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${
                  user.status === "active"
                    ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400"
                    : user.status === "locked"
                    ? "bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-400"
                    : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                }`}
              >
                {user.status}
              </span>
              {onToggleStatus && (
                <button
                  type="button"
                  onClick={() => onToggleStatus(user.id, user.status === "active" ? "inactive" : "active")}
                  className="text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
                >
                  {user.status === "active" ? "Deactivate" : "Activate"}
                </button>
              )}
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
            <span className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Email Verified</span>
            <span className="mt-1 flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
              {user.email_verified ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Yes
                </>
              ) : (
                <>
                  <AlertCircle className="w-3.5 h-3.5 text-amber-500" /> No
                </>
              )}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
            <span className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Role</span>
            <div className="flex flex-wrap gap-1 mt-1">
              {user.roles && user.roles.length > 0 ? (
                Array.from(new Set(user.roles)).map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => onSelectRole?.(role)}
                    className={`text-xs font-semibold text-indigo-600 dark:text-indigo-400 capitalize transition-all ${
                      onSelectRole ? "hover:underline cursor-pointer hover:text-indigo-700 dark:hover:text-indigo-300" : ""
                    }`}
                    title={onSelectRole ? `Click to view details of the ${role} role` : undefined}
                  >
                    {role}
                  </button>
                ))
              ) : (
                <span className="text-xs text-slate-400 italic">No platform role</span>
              )}
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
            <span className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Joined Date</span>
            <span className="block mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">
              {new Date(user.created_at).toLocaleDateString()}
            </span>
          </div>
        </div>

        {/* Lockout details if applicable */}
        {(user.status === "locked" || (user.failed_login_attempts && user.failed_login_attempts >= 5)) && (
          <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300 mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-red-500 flex-shrink-0" />
              <span>
                Account is currently locked ({user.failed_login_attempts || 5} failed login attempts).
              </span>
            </div>
            {onUnlockUser && (
              <button
                type="button"
                onClick={() => onUnlockUser(user.id)}
                className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-xs transition-colors cursor-pointer shadow-xs"
              >
                Reset & Unlock
              </button>
            )}
          </div>
        )}

        {/* Associated Profiles Section */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5" /> Associated Profiles
          </h3>

          {/* Student Profile */}
          {user.learner_profile ? (
            <div className="p-4 rounded-2xl border border-indigo-100 dark:border-indigo-950/60 bg-indigo-50/40 dark:bg-indigo-950/20">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-900/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                    <GraduationCap className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      {user.learner_profile.first_name} {user.learner_profile.last_name}
                    </span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400">
                      Grade: <span className="font-semibold text-slate-700 dark:text-slate-300">{user.learner_profile.grade_level}</span>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      user.learner_profile.grade_level_verified
                        ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400"
                        : "bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400"
                    }`}
                  >
                    {user.learner_profile.grade_level_verified ? "Verified" : "Pending Verification"}
                  </span>

                  {!user.learner_profile.grade_level_verified && onApproveStudent && (
                    <button
                      onClick={() => onApproveStudent(user.learner_profile!.id)}
                      className="px-3 py-1 rounded-xl bg-[#674FF5] hover:bg-[#573DE0] text-white text-xs font-bold transition-all shadow-sm"
                    >
                      Approve
                    </button>
                  )}
                  {user.learner_profile.grade_level_verified && onRejectStudent && (
                    <button
                      onClick={() => onRejectStudent(user.learner_profile!.id)}
                      className="px-3 py-1 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition-all"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-indigo-100/60 dark:border-indigo-900/40 text-xs text-slate-600 dark:text-slate-300">
                <div>
                  <span className="text-slate-400">Date of Birth:</span>{" "}
                  {new Date(user.learner_profile.date_of_birth).toLocaleDateString()}
                </div>
                <div>
                  <span className="text-slate-400">Profile Status:</span>{" "}
                  <span className="capitalize">{user.learner_profile.status}</span>
                </div>
              </div>

              {/* Attached Verification Document */}
              {user.learner_profile.verification_document_url ? (
                <div className="mt-3 p-3 rounded-xl bg-white dark:bg-slate-900 border border-indigo-100 dark:border-indigo-950 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-[#674FF5] dark:text-purple-300 flex items-center justify-center flex-shrink-0">
                      <FileCheck className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-xs font-bold text-slate-900 dark:text-white truncate">
                        {user.learner_profile.verification_document_type || "Verification Document"}
                      </span>
                      <span className="block text-[10px] text-slate-400 font-mono truncate">
                        {user.learner_profile.verification_document_name || "certificate"}
                      </span>
                    </div>
                  </div>

                  {onViewDocument && (
                    <button
                      type="button"
                      onClick={() =>
                        onViewDocument({
                          url: user.learner_profile!.verification_document_url!,
                          name: user.learner_profile!.verification_document_name || "certificate",
                          type: user.learner_profile!.verification_document_type || "Verification Document",
                          studentName: `${user.learner_profile!.first_name} ${user.learner_profile!.last_name}`,
                          studentEmail: user.email,
                          gradeLevel: user.learner_profile!.grade_level,
                          dateOfBirth: user.learner_profile!.date_of_birth,
                          verificationStatus:
                            user.learner_profile!.verification_status ||
                            (user.learner_profile!.grade_level_verified ? "approved" : "pending"),
                          learnerProfileId: user.learner_profile!.id,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#674FF5] hover:bg-[#583fec] text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View Document</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="mt-3 p-2.5 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/50 dark:border-amber-900/30 text-[11px] text-amber-700 dark:text-amber-300 flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>No verification document attached.</span>
                </div>
              )}

              {/* Rejection Notes if any */}
              {user.learner_profile.verification_notes && (
                <div className="mt-2.5 p-2.5 rounded-xl bg-red-50/70 dark:bg-red-950/30 border border-red-200/70 dark:border-red-900/40 text-[11px] text-red-700 dark:text-red-300">
                  <span className="font-bold">Rejection Note: </span>
                  {user.learner_profile.verification_notes}
                </div>
              )}
            </div>
          ) : (
            <div className="p-3 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-400 flex items-center gap-2">
              <GraduationCap className="w-4 h-4" /> No Learner Profile attached
            </div>
          )}

          {/* Educator Profile */}
          {user.educator_profile ? (
            <div className="p-4 rounded-2xl border border-emerald-100 dark:border-emerald-950/60 bg-emerald-50/40 dark:bg-emerald-950/20">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-sm text-slate-900 dark:text-white">
                    {user.educator_profile.display_name}
                  </span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    {user.educator_profile.headline || "Educator"} • {user.educator_profile.years_of_experience} yrs experience
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-400 flex items-center gap-2">
              <BookOpen className="w-4 h-4" /> No Educator Profile attached
            </div>
          )}

          {/* Parent Profile */}
          {user.parent_profile ? (
            <div className="p-4 rounded-2xl border border-amber-100 dark:border-amber-950/60 bg-amber-50/40 dark:bg-amber-950/20">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Heart className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-sm text-slate-900 dark:text-white">Parent / Guardian Profile</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    Linked Students: {user.parent_profile.learner_count}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-400 flex items-center gap-2">
              <Heart className="w-4 h-4" /> No Parent Profile attached
            </div>
          )}

          {/* Institution Representative Profile */}
          {user.has_institution_representative_profile && (
            <div className="p-4 rounded-2xl border border-amber-100 dark:border-amber-950/60 bg-amber-50/40 dark:bg-amber-950/20">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-sm text-slate-900 dark:text-white">Institution Representative</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    Authorized organizational representative profile
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Effective Permissions */}
        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
            Active Permissions ({user.permissions?.length || 0})
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {user.permissions && user.permissions.length > 0 ? (
              user.permissions.map((code) => (
                <span
                  key={code}
                  className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono text-[11px]"
                >
                  {code}
                </span>
              ))
            ) : (
              <span className="text-xs text-slate-400 italic">No special permissions granted</span>
            )}
          </div>
        </div>

        {/* Actions Footer */}
        <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2.5">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
