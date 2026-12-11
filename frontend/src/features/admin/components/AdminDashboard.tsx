"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Users,
  GraduationCap,
  BookOpen,
  Heart,
  Shield,
  ShieldCheck,
  Search,
  RefreshCw,
  Sun,
  Moon,
  Download,
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Clock,
  Layers,
  LayoutGrid,
  Bell,
  Plus,
  Lock,
  Check,
  LogOut,
  Sliders,
  Eye,
  FileCheck,
  X,
  Building2,
  FileText,
  MessageSquare,
  XCircle,
  Crown,
} from "lucide-react";
import {
  adminService,
  AdminStats,
  AdminUserListItem,
  RoleItem,
  PermissionItem,
  StudentVerificationItem,
  AdminInstitutionListItem,
  InstitutionVerificationSummary,
} from "@/features/admin/services/adminService";
import { courseService } from "@/features/course/services/courseService";
import type { Course } from "@/types/course";
import { UserDetailModal } from "./UserDetailModal";
import { CreateRoleModal } from "./CreateRoleModal";
import { DocumentViewerModal } from "./DocumentViewerModal";
import { RoleDetailModal } from "./RoleDetailModal";
import { InstitutionVerificationTable } from "./InstitutionVerificationTable";
import { InstitutionListTable } from "./InstitutionListTable";
import { RolesPermissionsMatrix } from "./RolesPermissionsMatrix";
import { AssignUserToRoleModal } from "./AssignUserToRoleModal";

// Course Review Detail Modal Component
interface CourseReviewDetailModalProps {
  course: Course;
  isOpen: boolean;
  onClose: () => void;
  onApprove: (courseId: string) => void;
  onRequestRevisions: (courseId: string, feedback: string) => void;
  onReject: (courseId: string, reason: string) => void;
  loading: boolean;
}

const CourseReviewDetailModal: React.FC<CourseReviewDetailModalProps> = ({
  course,
  isOpen,
  onClose,
  onApprove,
  onRequestRevisions,
  onReject,
  loading,
}) => {
  const [revisionFeedback, setRevisionFeedback] = useState<string>("");
  const [rejectReason, setRejectReason] = useState<string>("");
  const [activeAction, setActiveAction] = useState<
    "approve" | "revisions" | "reject" | null
  >(null);

  if (!isOpen || !course) return null;

  const handleApprove = () => {
    if (
      window.confirm(
        "Are you sure you want to approve and publish this course?",
      )
    ) {
      onApprove(course.id);
    }
  };

  const handleRequestRevisionsSubmit = () => {
    if (!revisionFeedback.trim()) {
      alert("Please provide feedback for the educator.");
      return;
    }
    onRequestRevisions(course.id, revisionFeedback.trim());
  };

  const handleRejectSubmit = () => {
    if (!rejectReason.trim()) {
      alert("Please provide a reason for rejection.");
      return;
    }
    if (
      window.confirm(
        "Are you sure you want to reject this course? This action cannot be undone.",
      )
    ) {
      onReject(course.id, rejectReason.trim());
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 animate-in slide-in-from-bottom-4 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-800 sticky top-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur z-10 rounded-t-3xl">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Course Review
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Review and decide on course publication
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            disabled={loading}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Course Info Card */}
          <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 rounded-2xl p-5">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FF6000] to-[#E85500] flex items-center justify-center flex-shrink-0">
                <BookOpen className="w-7 h-7 text-on-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
                  {course.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
                  {course.description || "No description provided."}
                </p>
                <div className="flex flex-wrap gap-2 mt-3">
                  <span className="px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border border-purple-200/60 dark:border-purple-800">
                    Level: {course.level}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200/60 dark:border-blue-800">
                    {course.access_type === "free" ? "Free" : "Premium"}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/60 dark:border-amber-900/40">
                    Pending Review
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4 pt-4 border-t border-slate-200/60 dark:border-slate-700/60">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Educator
                </p>
                <p className="text-sm font-mono text-slate-700 dark:text-slate-300 truncate">
                  {course.educator_name || "Not available"}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Institution
                </p>
                <p className="text-sm font-mono text-slate-700 dark:text-slate-300 truncate">
                  {course.institution_name || "Not available"}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Created
                </p>
                <p className="text-sm text-slate-700 dark:text-slate-300">
                  {formatDate(course.created_at)}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Submitted for Review
                </p>
                <p className="text-sm text-slate-700 dark:text-slate-300">
                  {formatDate(course.updated_at)}
                </p>
              </div>
            </div>
          </div>

          {/* Review Actions */}
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#674FF5]" />
              Review Decision
            </h4>

            {/* Approve Action */}
            <div
              className={`rounded-2xl p-5 border-2 transition-all ${activeAction === "approve" ? "border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20" : "border-slate-200 dark:border-slate-700 hover:border-[#FF6000]/50"}`}
            >
              <button
                onClick={() =>
                  setActiveAction(activeAction === "approve" ? null : "approve")
                }
                className="w-full flex items-center justify-between"
                disabled={loading}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${activeAction === "approve" ? "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400" : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"}`}
                  >
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      Approve & Publish
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Course will be published immediately and available to
                      students
                    </p>
                  </div>
                </div>
                {activeAction === "approve" && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                )}
              </button>

              {activeAction === "approve" && (
                <div className="mt-4 pt-4 border-t border-slate-200/60 dark:border-slate-700/60 space-y-3 animate-in slide-in-from-top-2 fade-in duration-150">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    The course will be published immediately. The educator will
                    be notified of the approval.
                  </p>
                  <button
                    onClick={handleApprove}
                    disabled={loading}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                  >
                    {loading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Publishing...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Confirm & Publish Course</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* Request Revisions Action */}
            <div
              className={`rounded-2xl p-5 border-2 transition-all ${activeAction === "revisions" ? "border-blue-300 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/20" : "border-slate-200 dark:border-slate-700 hover:border-[#FF6000]/50"}`}
            >
              <button
                onClick={() =>
                  setActiveAction(
                    activeAction === "revisions" ? null : "revisions",
                  )
                }
                className="w-full flex items-center justify-between"
                disabled={loading}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${activeAction === "revisions" ? "bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400" : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"}`}
                  >
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      Request Revisions
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Send course back to educator with specific feedback for
                      improvements
                    </p>
                  </div>
                </div>
                {activeAction === "revisions" && (
                  <CheckCircle2 className="w-5 h-5 text-blue-500" />
                )}
              </button>

              {activeAction === "revisions" && (
                <div className="mt-4 pt-4 border-t border-slate-200/60 dark:border-slate-700/60 space-y-3 animate-in slide-in-from-top-2 fade-in duration-150">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Feedback for Educator (Required)
                    </label>
                    <textarea
                      value={revisionFeedback}
                      onChange={(e) => setRevisionFeedback(e.target.value)}
                      rows={4}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6000] focus:border-transparent transition-all resize-none"
                      placeholder="Provide specific, actionable feedback for the educator. Explain what needs to be improved, added, or changed before the course can be approved."
                      disabled={loading}
                    />
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 text-right">
                      {revisionFeedback.length}/2000 characters
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => setActiveAction(null)}
                      className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors"
                      disabled={loading}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleRequestRevisionsSubmit}
                      disabled={loading || !revisionFeedback.trim()}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors"
                    >
                      {loading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Sending...</span>
                        </>
                      ) : (
                        <>
                          <FileText className="w-4 h-4" />
                          <span>Send Revision Request</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Reject Action */}
            <div
              className={`rounded-2xl p-5 border-2 transition-all ${activeAction === "reject" ? "border-red-300 dark:border-red-800 bg-red-50/50 dark:bg-red-950/20" : "border-slate-200 dark:border-slate-700 hover:border-[#FF6000]/50"}`}
            >
              <button
                onClick={() =>
                  setActiveAction(activeAction === "reject" ? null : "reject")
                }
                className="w-full flex items-center justify-between"
                disabled={loading}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${activeAction === "reject" ? "bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400" : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"}`}
                  >
                    <XCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      Reject Course
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Permanently reject this course. Educator will need to
                      create a new submission
                    </p>
                  </div>
                </div>
                {activeAction === "reject" && (
                  <CheckCircle2 className="w-5 h-5 text-red-500" />
                )}
              </button>

              {activeAction === "reject" && (
                <div className="mt-4 pt-4 border-t border-slate-200/60 dark:border-slate-700/60 space-y-3 animate-in slide-in-from-top-2 fade-in duration-150">
                  <div className="bg-red-50/50 dark:bg-red-950/20 border border-red-200/50 dark:border-red-800/50 rounded-xl p-3">
                    <p className="text-sm font-medium text-red-700 dark:text-red-400 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5" />
                      This action cannot be undone. The educator will be
                      notified of the rejection.
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Rejection Reason (Required)
                    </label>
                    <textarea
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      rows={4}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all resize-none"
                      placeholder="Explain why this course is being rejected. Be specific and constructive so the educator understands the decision."
                      disabled={loading}
                    />
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 text-right">
                      {rejectReason.length}/2000 characters
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => setActiveAction(null)}
                      className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors"
                      disabled={loading}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleRejectSubmit}
                      disabled={loading || !rejectReason.trim()}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 transition-colors"
                    >
                      {loading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Rejecting...</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4" />
                          <span>Confirm Rejection</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

import { useRouter } from "next/navigation";
import { ROUTES } from "@/constants/routes";

interface AdminDashboardProps {
  currentUser: AdminUserListItem;
  onLogout?: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  currentUser,
  onLogout,
}) => {
  const router = useRouter();
  // Theme state: dark / light
  const [theme, setTheme] = useState<"light" | "dark">("light");

  // Navigation tab
  const [activeTab, setActiveTab] = useState<
    | "directory"
    | "overview"
    | "approvals"
    | "alerts"
    | "verifications"
    | "roles"
    | "settings"
    | "institution_verifications"
    | "institutions"
    | "course_review"
    | "course_entitlements"
  >("directory");

  // Sub-filter for User Directory
  const [userProfileFilter, setUserProfileFilter] = useState<string>("all");
  const [userSearchTerm, setUserSearchTerm] = useState<string>("");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 10;

  // Data states
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUserListItem[]>([]);
  const [totalUsers, setTotalUsers] = useState<number>(0);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [permissions, setPermissions] = useState<PermissionItem[]>([]);
  const [verifications, setVerifications] = useState<StudentVerificationItem[]>(
    [],
  );

  // Course review states
  const [pendingReviewCourses, setPendingReviewCourses] = useState<Course[]>(
    [],
  );
  const [totalPendingCourses, setTotalPendingCourses] = useState<number>(0);
  const [courseReviewPage, setCourseReviewPage] = useState<number>(1);
  const courseReviewPageSize = 10;
  const [loadingCourseReview, setLoadingCourseReview] =
    useState<boolean>(false);
  const [selectedCourseForReview, setSelectedCourseForReview] =
    useState<Course | null>(null);
  const [reviewActionLoading, setReviewActionLoading] = useState<string | null>(
    null,
  );

  // Loading & status
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState<boolean>(true);
  const [feedbackMessage, setFeedbackMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Modals state
  const [selectedUser, setSelectedUser] = useState<AdminUserListItem | null>(
    null,
  );
  const [isRoleModalOpen, setIsRoleModalOpen] = useState<boolean>(false);
  const [editingRole, setEditingRole] = useState<RoleItem | null>(null);
  const [selectedRoleForDetail, setSelectedRoleForDetail] =
    useState<RoleItem | null>(null);
  const [selectedRoleDetailTab, setSelectedRoleDetailTab] = useState<
    "permissions" | "users" | "institutions"
  >("permissions");
  const [isRoleMenuOpen, setIsRoleMenuOpen] = useState<boolean>(false);
  const [showUserMatrix, setShowUserMatrix] = useState<boolean>(false);
  const [rolesViewMode, setRolesViewMode] = useState<"cards" | "matrix">(
    "cards",
  );
  const [roleForUserAssignment, setRoleForUserAssignment] =
    useState<RoleItem | null>(null);
  const [adminInstitutions, setAdminInstitutions] = useState<
    AdminInstitutionListItem[]
  >([]);
  const [totalInstitutionsCount, setTotalInstitutionsCount] =
    useState<number>(0);
  const [instVerificationSummary, setInstVerificationSummary] =
    useState<InstitutionVerificationSummary | null>(null);
  const [viewerDoc, setViewerDoc] = useState<{
    url: string;
    name: string;
    type: string;
    studentName: string;
    studentEmail: string;
    gradeLevel: string;
    dateOfBirth?: string;
    verificationStatus?: string;
    learnerProfileId: string;
  } | null>(null);

  // Close role menu on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest("[data-role-menu]")) {
        setIsRoleMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Permission Matrix selection
  const [selectedMatrixUserId, setSelectedMatrixUserId] = useState<string>("");

  // Initialize theme from localStorage or system preference
  useEffect(() => {
    const savedTheme = localStorage.getItem("adadinext_admin_theme") as
      | "light"
      | "dark"
      | null;
    if (savedTheme) {
      setTheme(savedTheme);
    } else if (
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    ) {
      setTheme("dark");
    }
  }, []);

  // Synchronize document root with active theme
  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);

  const toggleTheme = () => {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    localStorage.setItem("adadinext_admin_theme", nextTheme);
  };

  const showNotification = (
    text: string,
    type: "success" | "error" = "success",
  ) => {
    setFeedbackMessage({ type, text });
    setTimeout(() => setFeedbackMessage(null), 4000);
  };

  // Fetch initial data
  const loadData = useCallback(async (isBackground = false) => {
    if (!isBackground) setLoading(true);
    else setRefreshing(true);

    try {
      const [
        statsData,
        rolesData,
        permsData,
        verifData,
        instsData,
        instVerifSummaryData,
      ] = await Promise.all([
        adminService.getStats(),
        adminService.getRoles(),
        adminService.getPermissions(),
        adminService.getStudentVerifications("pending"),
        adminService
          .getAdminInstitutions({ limit: 200 })
          .catch(() => ({ institutions: [], total: 0 })),
        adminService.getInstitutionVerificationSummary().catch(() => null),
      ]);

      setStats(statsData);
      setRoles(rolesData);
      setPermissions(permsData);
      setVerifications(verifData);
      setAdminInstitutions(instsData.institutions || []);
      setTotalInstitutionsCount(
        instsData.total ||
          (instsData.institutions ? instsData.institutions.length : 0),
      );
      setInstVerificationSummary(instVerifSummaryData);
    } catch (err: unknown) {
      console.error("Failed to load admin stats/meta:", err);
      const msg =
        err instanceof Error ? err.message : "Failed to load dashboard data";
      if (
        msg.includes("insufficient permissions") ||
        msg.includes("Access denied") ||
        msg.includes("403")
      ) {
        showNotification(
          "Admin session unauthorized or expired. Please sign in as administrator.",
          "error",
        );
      } else {
        showNotification(msg, "error");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Fetch pending review courses
  const loadPendingReviewCourses = useCallback(
    async (page = 1) => {
      setLoadingCourseReview(true);
      try {
        const res = await courseService.listPendingReviewCourses({
          page,
          limit: courseReviewPageSize,
        });
        setPendingReviewCourses(res.courses);
        setTotalPendingCourses(res.total);
        setCourseReviewPage(page);
      } catch (err: unknown) {
        console.error("Failed to load pending review courses:", err);
        const msg =
          err instanceof Error
            ? err.message
            : "Failed to load pending review courses";
        showNotification(msg, "error");
      } finally {
        setLoadingCourseReview(false);
      }
    },
    [courseReviewPageSize],
  );

  // Load course review when tab becomes active
  useEffect(() => {
    if (activeTab === "course_review") {
      loadPendingReviewCourses(1);
    }
  }, [activeTab, loadPendingReviewCourses]);

  // Fetch users with current filters & pagination
  const loadUsers = useCallback(async () => {
    try {
      const res = await adminService.getUsers({
        page: currentPage,
        limit: pageSize,
        search: userSearchTerm.trim() || undefined,
        profile_type:
          userProfileFilter !== "all" ? userProfileFilter : undefined,
      });
      setUsers(res.users || []);
      setTotalUsers(res.total || 0);

      // Default matrix user if not set
      if (!selectedMatrixUserId && res.users?.length > 0) {
        setSelectedMatrixUserId(res.users[0].id);
      }
    } catch (err: unknown) {
      console.error("Failed to load users:", err);
      const msg = err instanceof Error ? err.message : "Failed to load users";
      if (
        msg.includes("insufficient permissions") ||
        msg.includes("Access denied") ||
        msg.includes("403")
      ) {
        showNotification(
          "Admin session unauthorized. Please sign in as administrator.",
          "error",
        );
      }
    }
  }, [
    currentPage,
    pageSize,
    userProfileFilter,
    userSearchTerm,
    selectedMatrixUserId,
  ]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  // Auto-refresh interval (every 20s if enabled)
  useEffect(() => {
    if (!autoRefreshEnabled) return;
    const interval = setInterval(() => {
      loadData(true);
      loadUsers();
    }, 20000);
    return () => clearInterval(interval);
  }, [autoRefreshEnabled, loadData, loadUsers]);

  // Actions
  const handleApproveStudent = async (learnerProfileId: string) => {
    try {
      await adminService.approveStudentVerification(learnerProfileId);
      showNotification("Student grade level successfully verified!", "success");
      // Immediately remove from pending verifications list
      setVerifications((prev) =>
        prev.filter((v) => v.learner_profile_id !== learnerProfileId),
      );
      setStats((prev) =>
        prev
          ? {
              ...prev,
              pending_student_verifications: Math.max(
                0,
                prev.pending_student_verifications - 1,
              ),
              verified_students: prev.verified_students + 1,
            }
          : null,
      );
      loadData(true);
      loadUsers();
      if (
        selectedUser &&
        selectedUser.learner_profile?.id === learnerProfileId
      ) {
        setSelectedUser({
          ...selectedUser,
          learner_profile: {
            ...selectedUser.learner_profile,
            grade_level_verified: true,
            grade_level_verified_at: new Date().toISOString(),
            verification_status: "approved",
          },
        });
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to approve verification";
      showNotification(msg, "error");
    }
  };

  const handleRejectStudent = async (
    learnerProfileId: string,
    reason?: string,
  ) => {
    try {
      await adminService.rejectStudentVerification(learnerProfileId, reason);
      showNotification("Student verification rejected.", "success");
      // Immediately remove from pending verifications list
      setVerifications((prev) =>
        prev.filter((v) => v.learner_profile_id !== learnerProfileId),
      );
      setStats((prev) =>
        prev
          ? {
              ...prev,
              pending_student_verifications: Math.max(
                0,
                prev.pending_student_verifications - 1,
              ),
            }
          : null,
      );
      loadData(true);
      loadUsers();
      if (
        selectedUser &&
        selectedUser.learner_profile?.id === learnerProfileId
      ) {
        setSelectedUser({
          ...selectedUser,
          learner_profile: {
            ...selectedUser.learner_profile,
            grade_level_verified: false,
            verification_status: "rejected",
            verification_notes: reason,
          },
        });
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to reject verification";
      showNotification(msg, "error");
    }
  };

  const handleToggleUserStatus = async (userId: string, newStatus: string) => {
    try {
      await adminService.updateUserStatus(
        userId,
        newStatus,
        newStatus === "active",
      );
      showNotification(`User status changed to ${newStatus}`, "success");
      loadUsers();
      loadData(true);
      if (selectedUser && selectedUser.id === userId) {
        setSelectedUser({ ...selectedUser, status: newStatus });
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to update user status";
      showNotification(msg, "error");
    }
  };

  const handleUnlockUser = async (userId: string) => {
    try {
      await adminService.updateUserStatus(userId, "active", true);
      showNotification(
        "Account unlocked and failed attempts reset.",
        "success",
      );

      // Instantly update local state so alerts list and directory update without delay
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId
            ? {
                ...u,
                status: "active",
                locked_until: null,
                failed_login_attempts: 0,
              }
            : u,
        ),
      );
      setStats((prev) =>
        prev
          ? {
              ...prev,
              locked_accounts: Math.max(0, (prev.locked_accounts || 1) - 1),
            }
          : prev,
      );

      if (selectedUser && selectedUser.id === userId) {
        setSelectedUser({
          ...selectedUser,
          status: "active",
          locked_until: null,
          failed_login_attempts: 0,
        });
      }

      // Signal across tabs / windows that this account is unlocked
      if (typeof window !== "undefined") {
        localStorage.removeItem("adadinext_lockout_until");
        localStorage.removeItem("adadinext_locked_email");
        localStorage.setItem("adadinext_unlocked_at", String(Date.now()));
      }

      loadUsers();
      loadData(true);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to unlock account";
      showNotification(msg, "error");
    }
  };

  const handleToggleUserRole = async (
    userId: string,
    roleId: number,
    currentlyActive: boolean,
    roleName: string,
  ) => {
    try {
      const updatedUser = await adminService.toggleUserRole(
        userId,
        roleId,
        !currentlyActive,
      );
      const actionVerb = !currentlyActive ? "activated" : "deactivated";
      showNotification(
        `Role "${roleName}" ${actionVerb} for user. Associated permissions updated!`,
        "success",
      );

      // Update local users array with the returned updatedUser
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId
            ? {
                ...u,
                roles: updatedUser.roles,
                permissions: updatedUser.permissions,
              }
            : u,
        ),
      );

      // Refresh stats & data in background
      loadData(true);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to update user role";
      showNotification(msg, "error");
    }
  };

  // Course review actions
  const handleApproveCourse = async (courseId: string) => {
    setReviewActionLoading(courseId);
    try {
      await courseService.approveCourse(courseId);
      showNotification(
        "Course approved and published successfully!",
        "success",
      );
      setSelectedCourseForReview(null);
      loadPendingReviewCourses(courseReviewPage);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to approve course";
      showNotification(msg, "error");
    } finally {
      setReviewActionLoading(null);
    }
  };

  const handleRequestRevisions = async (courseId: string, feedback: string) => {
    setReviewActionLoading(courseId);
    try {
      await courseService.requestCourseRevisions(courseId, feedback);
      showNotification(
        "Revision requested. Educator has been notified.",
        "success",
      );
      setSelectedCourseForReview(null);
      loadPendingReviewCourses(courseReviewPage);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to request revisions";
      showNotification(msg, "error");
    } finally {
      setReviewActionLoading(null);
    }
  };

  const handleRejectCourse = async (courseId: string, reason: string) => {
    setReviewActionLoading(courseId);
    try {
      await courseService.rejectCourse(courseId, reason);
      showNotification(
        "Course rejected. Educator has been notified.",
        "success",
      );
      setSelectedCourseForReview(null);
      loadPendingReviewCourses(courseReviewPage);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to reject course";
      showNotification(msg, "error");
    } finally {
      setReviewActionLoading(null);
    }
  };

  // Export users to CSV
  const handleExportCSV = () => {
    if (!users.length) {
      showNotification("No users to export", "error");
      return;
    }
    const headers = [
      "ID",
      "Email",
      "Status",
      "Profiles",
      "Verified Student",
      "Roles",
      "Created At",
    ];
    const rows = users.map((u) => [
      u.id,
      u.email,
      u.status,
      [
        u.has_learner_profile ? "Student" : "",
        u.has_educator_profile ? "Educator" : "",
        u.has_parent_profile ? "Parent" : "",
      ]
        .filter(Boolean)
        .join(";"),
      u.learner_profile?.grade_level_verified ? "Yes" : "No",
      u.roles?.join(";") || "",
      u.created_at,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [
        headers.join(","),
        ...rows.map((e) => e.map((val) => `"${val}"`).join(",")),
      ].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `adadiko_users_${new Date().toISOString().slice(0, 10)}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showNotification("CSV export initiated", "success");
  };

  // Selected matrix user
  const selectedMatrixUser = useMemo(
    () => users.find((u) => u.id === selectedMatrixUserId) || users[0] || null,
    [users, selectedMatrixUserId],
  );

  // Computed stats for Roles & Permissions view
  const roleStats = useMemo(() => {
    const totalRoles = roles.length;
    const totalPerms = permissions.length;
    const activeRoles = roles.filter(
      (r) =>
        (r.user_count || 0) > 0 ||
        users.some((u) =>
          (u.roles || [])
            .map((x) => x.toLowerCase())
            .includes(r.name.toLowerCase()),
        ),
    ).length;
    const assignedPerms = new Set(
      roles.flatMap((r) => r.permissions?.map((p) => p.id) || []),
    ).size;
    const systemRoles = roles.filter((r) => r.is_system).length;
    const customRoles = roles.filter((r) => !r.is_system).length;

    return {
      totalRoles,
      totalPerms,
      activeRoles,
      assignedPerms,
      systemRoles,
      customRoles,
    };
  }, [roles, permissions, users]);

  // Computed stats for Institutions view
  const institutionStats = useMemo(() => {
    const total = totalInstitutionsCount || adminInstitutions.length;
    const active = adminInstitutions.filter(
      (i) => i.operational_status === "active",
    ).length;
    const pendingVerification =
      instVerificationSummary?.pending_review ??
      instVerificationSummary?.pending ??
      (stats?.pending_institution_verifications ||
        adminInstitutions.filter(
          (i) =>
            i.verification_status === "pending" ||
            i.verification_status === "under_review" ||
            i.verification_status === "requires_information",
        ).length);
    const verified =
      instVerificationSummary?.approved ??
      adminInstitutions.filter(
        (i) =>
          i.verification_status === "verified" ||
          i.verification_status === "approved",
      ).length;
    const pendingActivation = adminInstitutions.filter(
      (i) => i.operational_status === "pending",
    ).length;
    const suspended = adminInstitutions.filter(
      (i) => i.operational_status === "suspended",
    ).length;

    return {
      total,
      active,
      pendingVerification,
      verified,
      pendingActivation,
      suspended,
    };
  }, [
    adminInstitutions,
    totalInstitutionsCount,
    instVerificationSummary,
    stats,
  ]);

  const totalPages = Math.max(1, Math.ceil(totalUsers / pageSize));

  return (
    <div className={theme === "dark" ? "dark" : ""}>
      {/* Full-viewport dashboard container taking 100% of the browser window */}
      <div className="w-full h-screen min-h-screen bg-[#F8F9FD] dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col lg:flex-row overflow-hidden font-sans antialiased transition-colors duration-300 relative">
        {/* Notification Toast */}
        {feedbackMessage && (
          <div
            className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-2xl shadow-xl border text-sm font-semibold animate-in slide-in-from-top-4 duration-200 ${
              feedbackMessage.type === "success"
                ? "bg-emerald-500 text-white border-emerald-400"
                : "bg-red-500 text-white border-red-400"
            }`}
          >
            {feedbackMessage.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
            )}
            <span>{feedbackMessage.text}</span>
          </div>
        )}

        {/* ============================================================== */}
        {/* LEFT SIDEBAR matching Confidency OS layout                     */}
        {/* ============================================================== */}
        <aside className="w-full lg:w-[260px] xl:w-[275px] h-auto lg:h-screen bg-[#FBFBFE] dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800 flex flex-col justify-between flex-shrink-0 p-5 select-none overflow-y-auto">
          {/* Top Brand & Search */}
          <div>
            {/* App Brand */}
            <div className="flex items-center gap-3 px-2 py-1.5 mb-6">
              <div className="w-10 h-10 rounded-2xl bg-[#674FF5] text-white flex items-center justify-center font-black text-xl shadow-md shadow-purple-500/25">
                A
              </div>
              <div>
                <h1 className="font-extrabold text-sm tracking-tight text-slate-900 dark:text-white leading-tight">
                  AdadikoNEXT OS
                </h1>
                <p className="text-[11px] font-medium text-slate-400">
                  Education Operations
                </p>
              </div>
            </div>

            {/* Sidebar Search */}
            <div className="relative mb-6">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search..."
                value={userSearchTerm}
                onChange={(e) => setUserSearchTerm(e.target.value)}
                className="w-full pl-9 pr-8 py-2 rounded-xl text-xs bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#674FF5]/30 focus:border-[#674FF5] transition-all"
              />
              <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-600">
                ⌘K
              </span>
            </div>

            {/* Navigation Sections */}
            <div className="space-y-5 text-xs">
              {/* SECTION 1: COMMAND */}
              <div>
                <span className="block px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Command
                </span>
                <div className="space-y-1">
                  <button
                    onClick={() => setActiveTab("overview")}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl font-medium transition-all ${
                      activeTab === "overview"
                        ? "bg-white dark:bg-slate-800 text-[#674FF5] dark:text-purple-300 shadow-sm border border-slate-200/60 dark:border-slate-700"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <LayoutGrid className="w-4 h-4" />
                    <span>Overview</span>
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab("directory");
                      setUserProfileFilter("all");
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl font-medium transition-all ${
                      activeTab === "directory" && userProfileFilter === "all"
                        ? "bg-white dark:bg-slate-800 text-[#674FF5] dark:text-purple-300 shadow-sm border border-slate-200/60 dark:border-slate-700"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Users className="w-4 h-4" />
                      <span>Live Directory</span>
                    </div>
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  </button>
                  <button
                    onClick={() => setActiveTab("approvals")}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl font-medium transition-all ${
                      activeTab === "approvals" || activeTab === "verifications"
                        ? "bg-white dark:bg-slate-800 text-[#674FF5] dark:text-purple-300 shadow-sm border border-slate-200/60 dark:border-slate-700"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      <span>Approvals</span>
                    </div>
                    {stats && stats.pending_student_verifications > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-warning-tint text-on-warning-tint shadow-2xs">
                        {stats.pending_student_verifications}
                      </span>
                    )}
                  </button>
                  <button
                    onClick={() => setActiveTab("alerts")}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl font-medium transition-all ${
                      activeTab === "alerts"
                        ? "bg-white dark:bg-slate-800 text-[#674FF5] dark:text-purple-300 shadow-sm border border-slate-200/60 dark:border-slate-700"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Bell className="w-4 h-4 text-purple-500" />
                      <span>Alerts</span>
                    </div>
                    {stats && stats.locked_accounts > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-red-500 text-white shadow-2xs">
                        {stats.locked_accounts}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {/* SECTION 2: USERS & PROFILES */}
              <div>
                <span className="block px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Profiles & Roles
                </span>
                <div className="space-y-1">
                  <button
                    onClick={() => {
                      setActiveTab("directory");
                      setUserProfileFilter("student");
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl font-medium transition-all ${
                      activeTab === "directory" &&
                      userProfileFilter === "student"
                        ? "bg-white dark:bg-slate-800 text-[#674FF5] dark:text-purple-300 shadow-sm border border-slate-200/60 dark:border-slate-700"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <GraduationCap className="w-4 h-4 text-blue-500" />
                      <span>Learner Profiles</span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-semibold">
                      {stats?.active_students ?? "—"}
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      setActiveTab("directory");
                      setUserProfileFilter("educator");
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl font-medium transition-all ${
                      activeTab === "directory" &&
                      userProfileFilter === "educator"
                        ? "bg-white dark:bg-slate-800 text-[#674FF5] dark:text-purple-300 shadow-sm border border-slate-200/60 dark:border-slate-700"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <BookOpen className="w-4 h-4 text-purple-500" />
                      <span>Educators</span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-semibold">
                      {stats?.educator_profiles ?? "—"}
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      setActiveTab("directory");
                      setUserProfileFilter("parent");
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl font-medium transition-all ${
                      activeTab === "directory" &&
                      userProfileFilter === "parent"
                        ? "bg-white dark:bg-slate-800 text-[#674FF5] dark:text-purple-300 shadow-sm border border-slate-200/60 dark:border-slate-700"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Heart className="w-4 h-4 text-rose-500" />
                      <span>Parents</span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-semibold">
                      {stats?.parent_profiles ?? "—"}
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      setActiveTab("directory");
                      setUserProfileFilter("multi");
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl font-medium transition-all ${
                      activeTab === "directory" && userProfileFilter === "multi"
                        ? "bg-white dark:bg-slate-800 text-[#674FF5] dark:text-purple-300 shadow-sm border border-slate-200/60 dark:border-slate-700"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Layers className="w-4 h-4 text-indigo-500" />
                      <span>Multi-Profile</span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-semibold">
                      {stats?.multi_profile_users ?? "—"}
                    </span>
                  </button>
                </div>
              </div>

              {/* SECTION 3: INSTITUTION MANAGEMENT */}
              <div>
                <span className="block px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Institution Management
                </span>
                <div className="space-y-1">
                  <button
                    onClick={() => setActiveTab("institutions")}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl font-medium transition-all ${
                      activeTab === "institutions"
                        ? "bg-white dark:bg-slate-800 text-primary-hover dark:text-orange-400 shadow-sm border border-slate-200/60 dark:border-slate-700"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Building2 className="w-4 h-4 text-primary-hover" />
                      <span>Institutions</span>
                    </div>
                  </button>

                  <button
                    onClick={() => setActiveTab("institution_verifications")}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl font-medium transition-all ${
                      activeTab === "institution_verifications"
                        ? "bg-white dark:bg-slate-800 text-primary-hover dark:text-orange-400 shadow-sm border border-slate-200/60 dark:border-slate-700"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <FileCheck className="w-4 h-4 text-primary-hover" />
                      <span>Pending Verification</span>
                    </div>
                    {typeof stats?.pending_institution_verifications ===
                      "number" &&
                      stats.pending_institution_verifications > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-primary text-on-primary shadow-2xs">
                          {stats.pending_institution_verifications}
                        </span>
                      )}
                  </button>
                </div>
              </div>

              {/* SECTION 4: COURSE REVIEW */}
              <div>
                <span className="block px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Course Review
                </span>
                <div className="space-y-1">
                  <button
                    onClick={() => setActiveTab("course_review")}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl font-medium transition-all ${
                      activeTab === "course_review"
                        ? "bg-white dark:bg-slate-800 text-primary-hover dark:text-orange-400 shadow-sm border border-slate-200/60 dark:border-slate-700"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <FileText className="w-4 h-4 text-primary-hover" />
                      <span>Pending Review</span>
                    </div>
                    {totalPendingCourses > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-primary text-on-primary shadow-2xs">
                        {totalPendingCourses}
                      </span>
                    )}
                  </button>
                  <button
                    onClick={() =>
                      router.push(ROUTES.ADMIN_COURSE_ENTITLEMENTS)
                    }
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl font-medium transition-all ${
                      activeTab === "course_entitlements"
                        ? "bg-white dark:bg-slate-800 text-primary-hover dark:text-orange-400 shadow-sm border border-slate-200/60 dark:border-slate-700"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Crown className="w-4 h-4 text-primary-hover" />
                      <span>Course Entitlements</span>
                    </div>
                  </button>
                </div>
              </div>

              {/* SECTION 5: ACCESS & SECURITY */}
              <div>
                <span className="block px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Security & RBAC
                </span>
                <div className="space-y-1">
                  <button
                    onClick={() => setActiveTab("roles")}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl font-medium transition-all ${
                      activeTab === "roles"
                        ? "bg-white dark:bg-slate-800 text-[#674FF5] dark:text-purple-300 shadow-sm border border-slate-200/60 dark:border-slate-700"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <Shield className="w-4 h-4 text-[#674FF5]" />
                    <span>Roles & Permissions</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar Footer: Current Admin User Info */}
          <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 mt-6">
            <div className="flex items-center justify-between gap-3 p-2 rounded-2xl bg-white dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-900/60 text-[#674FF5] dark:text-purple-300 font-bold text-xs flex items-center justify-center flex-shrink-0">
                  {currentUser.email.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 truncate">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {currentUser.email.split("@")[0]}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate">
                    {currentUser.email}
                  </p>
                </div>
              </div>
              {onLogout && (
                <button
                  onClick={onLogout}
                  title="Sign Out"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </aside>

        {/* ============================================================== */}
        {/* MAIN CONTENT AREA matching the reference canvas layout          */}
        {/* ============================================================== */}
        <main className="h-auto lg:h-screen flex-1 flex flex-col min-w-0 bg-[#FAFAFE] dark:bg-slate-950 overflow-y-auto">
          {loading && (
            <div className="h-1 w-full bg-[#674FF5] animate-pulse sticky top-0 z-40" />
          )}

          {/* TOP NAVIGATION / ACTION BAR */}
          <header className="px-6 sm:px-8 py-5 border-b border-slate-200/70 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md sticky top-0 z-30">
            {/* Breadcrumb / Title */}
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-400 font-medium mb-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#674FF5]" />
                <span>Operations</span>
                <span>/</span>
                <span className="text-slate-600 dark:text-slate-300 font-semibold capitalize">
                  {activeTab === "directory"
                    ? "User Queue & Directory"
                    : activeTab === "approvals" || activeTab === "verifications"
                      ? "Student Approvals"
                      : activeTab === "institutions"
                        ? "Institutions"
                        : activeTab === "institution_verifications"
                          ? "Pending Verification"
                          : activeTab === "course_review"
                            ? "Course Review"
                            : activeTab === "course_entitlements"
                              ? "Course Entitlements"
                              : activeTab === "alerts"
                                ? "Security Alerts"
                                : activeTab}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                {activeTab === "directory" && "User Directory & Multi-Profiles"}
                {activeTab === "overview" && "Platform Operations Overview"}
                {(activeTab === "approvals" || activeTab === "verifications") &&
                  "Student Verification Approvals"}
                {activeTab === "institutions" && "Institutions Management"}
                {activeTab === "institution_verifications" &&
                  "Pending Verification Requests"}
                {activeTab === "course_review" && "Course Review Queue"}
                {activeTab === "course_entitlements" &&
                  "Premium Course Entitlements"}
                {activeTab === "alerts" && "Security & Operational Alerts"}
                {activeTab === "roles" && "Roles & Permission Access Control"}
              </h2>
            </div>

            {/* Action Buttons Right matching reference */}
            <div className="flex items-center flex-wrap gap-2.5 sm:gap-3">
              {/* Auto Refresh pill */}
              <button
                onClick={() => setAutoRefreshEnabled(!autoRefreshEnabled)}
                className={`hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold border transition-all ${
                  autoRefreshEnabled
                    ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/60"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700"
                }`}
                title="Toggle 20s auto-refresh"
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    autoRefreshEnabled
                      ? "bg-emerald-500 animate-ping"
                      : "bg-slate-400"
                  }`}
                />
                <span>
                  {autoRefreshEnabled
                    ? "Auto-refreshing 20s"
                    : "Auto-refresh paused"}
                </span>
              </button>

              {/* Export Button */}
              <button
                onClick={handleExportCSV}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-sm transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export</span>
              </button>

              {/* Sync Button */}
              <button
                onClick={() => {
                  loadData(true);
                  loadUsers();
                  showNotification("Data synchronized", "success");
                }}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-sm transition-all disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-[#674FF5]" : ""}`}
                />
                <span>Sync</span>
              </button>

              {/* Dark / Light Mode Toggle */}
              <button
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="p-2 rounded-xl text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-sm transition-all"
              >
                {theme === "light" ? (
                  <Sun className="w-4 h-4" />
                ) : (
                  <Moon className="w-4 h-4 text-amber-400" />
                )}
              </button>
            </div>
          </header>

          {/* ============================================================== */}
          {/* 6 QUICK STATS CARDS matching screenshot row                     */}
          {/* ============================================================== */}
          <div className="p-6 sm:p-8 pb-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                {activeTab === "roles"
                  ? "Role & Permission Stats"
                  : activeTab === "institutions" ||
                      activeTab === "institution_verifications"
                    ? "Institution Stats"
                    : "Quick Stats"}
              </span>
              <button
                onClick={() => loadData(true)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
            </div>

            {activeTab === "roles" ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
                {/* CARD 1: Total Roles */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-semibold">
                      Total Roles
                    </span>
                    <div className="w-6 h-6 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-[#674FF5] flex items-center justify-center">
                      <Shield className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight mb-2">
                    {roleStats.totalRoles}
                  </div>
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-[#674FF5] bg-purple-50 dark:bg-purple-950/40 px-2 py-0.5 rounded-full">
                    <span>Platform & Custom</span>
                  </div>
                </div>

                {/* CARD 2: Total Permissions */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-semibold">
                      Total Permissions
                    </span>
                    <div className="w-6 h-6 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
                      <Lock className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight mb-2">
                    {roleStats.totalPerms}
                  </div>
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded-full">
                    <span>Granular actions</span>
                  </div>
                </div>

                {/* CARD 3: Active Roles */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-semibold">
                      Active Roles
                    </span>
                    <div className="w-6 h-6 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight mb-2">
                    {roleStats.activeRoles}
                  </div>
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full">
                    <span>In active use</span>
                  </div>
                </div>

                {/* CARD 4: Assigned Permissions */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-semibold">
                      Assigned Perms
                    </span>
                    <div className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center">
                      <Sliders className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight mb-2">
                    {roleStats.assignedPerms}
                  </div>
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded-full">
                    <span>Active in roles</span>
                  </div>
                </div>

                {/* CARD 5: System Roles */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-semibold">
                      System Roles
                    </span>
                    <div className="w-6 h-6 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
                      <Layers className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight mb-2">
                    {roleStats.systemRoles}
                  </div>
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-full">
                    <span>Core built-in</span>
                  </div>
                </div>

                {/* CARD 6: Scoped Roles */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-semibold">
                      Scoped Roles
                    </span>
                    <div className="w-6 h-6 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center">
                      <Building2 className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight mb-2">
                    {roleStats.customRoles}
                  </div>
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-full">
                    <span>Custom / Scoped</span>
                  </div>
                </div>
              </div>
            ) : activeTab === "institutions" ||
              activeTab === "institution_verifications" ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
                {/* CARD 1: Total Institutions */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-semibold">
                      Total Institutions
                    </span>
                    <div className="w-6 h-6 rounded-lg bg-orange-50 dark:bg-orange-950/60 text-primary-hover flex items-center justify-center">
                      <Building2 className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight mb-2">
                    {institutionStats.total}
                  </div>
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-primary-hover bg-orange-50 dark:bg-orange-950/40 px-2 py-0.5 rounded-full">
                    <span>Registered</span>
                    <span className="text-slate-400 font-normal">entities</span>
                  </div>
                </div>

                {/* CARD 2: Active Institutions */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-semibold">Active</span>
                    <div className="w-6 h-6 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight mb-2">
                    {institutionStats.active}
                  </div>
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full">
                    <span>Operational</span>
                    <span className="text-slate-400 font-normal">status</span>
                  </div>
                </div>

                {/* CARD 3: Pending Verification */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-semibold">
                      Pending Review
                    </span>
                    <div className="w-6 h-6 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
                      <Clock className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight mb-2">
                    {institutionStats.pendingVerification}
                  </div>
                  <div
                    className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      institutionStats.pendingVerification > 0
                        ? "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40"
                        : "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40"
                    }`}
                  >
                    <span>
                      {institutionStats.pendingVerification > 0
                        ? "⚡ Needs review"
                        : "✓ All clear"}
                    </span>
                  </div>
                </div>

                {/* CARD 4: Verified Institutions */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-semibold">Verified</span>
                    <div className="w-6 h-6 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
                      <ShieldCheck className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight mb-2">
                    {institutionStats.verified}
                  </div>
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded-full">
                    <span>Accredited</span>
                    <span className="text-slate-400 font-normal">status</span>
                  </div>
                </div>

                {/* CARD 5: Pending Activation */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-semibold">
                      Pending Activation
                    </span>
                    <div className="w-6 h-6 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-600 flex items-center justify-center">
                      <AlertCircle className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight mb-2">
                    {institutionStats.pendingActivation}
                  </div>
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/40 px-2 py-0.5 rounded-full">
                    <span>Onboarding</span>
                    <span className="text-slate-400 font-normal">stage</span>
                  </div>
                </div>

                {/* CARD 6: Suspended */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-semibold">Suspended</span>
                    <div className="w-6 h-6 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center">
                      <XCircle className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight mb-2">
                    {institutionStats.suspended}
                  </div>
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-full">
                    <span>
                      {institutionStats.suspended > 0
                        ? "Restricted"
                        : "None suspended"}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
                {/* CARD 1: Total Users */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-semibold">
                      Total Users
                    </span>
                    <div className="w-6 h-6 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-[#674FF5] flex items-center justify-center">
                      <Users className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight mb-2">
                    {stats?.total_users ?? "0"}
                  </div>
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full">
                    <span>↑ +8.4%</span>
                    <span className="text-slate-400 font-normal">
                      vs last week
                    </span>
                  </div>
                </div>

                {/* CARD 2: Student Profiles */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-semibold">Learners</span>
                    <div className="w-6 h-6 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
                      <GraduationCap className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight mb-2">
                    {stats?.active_students ?? "0"}
                  </div>
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded-full">
                    <span>{stats?.verified_students ?? 0}</span>
                    <span className="font-normal">verified</span>
                  </div>
                </div>

                {/* CARD 3: Pending Verifications */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-semibold">
                      Pending Approvals
                    </span>
                    <div className="w-6 h-6 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
                      <Clock className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight mb-2">
                    {stats?.pending_student_verifications ?? "0"}
                  </div>
                  <div
                    className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      (stats?.pending_student_verifications || 0) > 0
                        ? "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40"
                        : "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40"
                    }`}
                  >
                    <span>
                      {(stats?.pending_student_verifications || 0) > 0
                        ? "⚡ needs review"
                        : "✓ all clear"}
                    </span>
                  </div>
                </div>

                {/* CARD 4: Educators */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-semibold">Educators</span>
                    <div className="w-6 h-6 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-600 flex items-center justify-center">
                      <BookOpen className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight mb-2">
                    {stats?.educator_profiles ?? "0"}
                  </div>
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/40 px-2 py-0.5 rounded-full">
                    <span>{stats?.verified_educators ?? 0}</span>
                    <span className="font-normal">verified</span>
                  </div>
                </div>

                {/* CARD 5: Parents */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-semibold">Parents</span>
                    <div className="w-6 h-6 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center">
                      <Heart className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight mb-2">
                    {stats?.parent_profiles ?? "0"}
                  </div>
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-full">
                    <span>Active</span>
                    <span className="font-normal">guardians</span>
                  </div>
                </div>

                {/* CARD 6: Multi-Profile Users */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-semibold">
                      Multi-Profile
                    </span>
                    <div className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center">
                      <Layers className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight mb-2">
                    {stats?.multi_profile_users ?? "0"}
                  </div>
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded-full">
                    <span>Composite</span>
                    <span className="font-normal">users</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ============================================================== */}
          {/* VIEW 1: USER DIRECTORY & MULTI-PROFILE TABLE                   */}
          {/* ============================================================== */}
          {activeTab === "directory" && (
            <div className="px-6 sm:px-8 pb-8 flex-1 flex flex-col">
              {/* Table Header controls matching the screenshot */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-sm mb-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Title */}
                  <div className="flex items-center gap-3">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      All Platform Users
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {totalUsers} accounts
                    </span>
                  </div>

                  {/* Filters & Search */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    {/* Search Input */}
                    <div className="relative min-w-[220px]">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search users, emails..."
                        value={userSearchTerm}
                        onChange={(e) => {
                          setUserSearchTerm(e.target.value);
                          setCurrentPage(1);
                        }}
                        className="w-full pl-8 pr-3 py-1.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#674FF5]/30 focus:border-[#674FF5] transition-all"
                      />
                    </div>

                    {/* Filter Pills matching screenshot */}
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
                      {[
                        { id: "all", label: "All" },
                        { id: "student", label: "Learners" },
                        { id: "educator", label: "Educators" },
                        { id: "parent", label: "Parents" },
                        { id: "multi", label: "Multi-Profile" },
                        {
                          id: "pending_verification",
                          label: "Pending Verification",
                        },
                        { id: "locked", label: "Locked" },
                      ].map((filter) => (
                        <button
                          key={filter.id}
                          onClick={() => {
                            setUserProfileFilter(filter.id);
                            setCurrentPage(1);
                          }}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                            userProfileFilter === filter.id
                              ? "bg-[#674FF5] text-white shadow-sm shadow-purple-500/25"
                              : "bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700/70"
                          }`}
                        >
                          {filter.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* The Data Table matching screenshot */}
                <div className="mt-5 overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        <th className="pb-3 px-3">User</th>
                        <th className="pb-3 px-3">Associated Profiles</th>
                        <th className="pb-3 px-3">Status</th>
                        <th className="pb-3 px-3">Student Verification</th>
                        <th className="pb-3 px-3">Platform Role</th>
                        <th className="pb-3 px-3">Joined Date</th>
                        <th className="pb-3 px-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
                      {users.length === 0 ? (
                        <tr>
                          <td
                            colSpan={7}
                            className="py-12 text-center text-slate-400"
                          >
                            No platform users found matching current filters.
                          </td>
                        </tr>
                      ) : (
                        users.map((user) => {
                          const displayName = user.learner_profile
                            ? `${user.learner_profile.first_name} ${user.learner_profile.last_name}`
                            : user.educator_profile
                              ? user.educator_profile.display_name
                              : user.email.split("@")[0];

                          const initials = user.email.slice(0, 2).toUpperCase();

                          return (
                            <tr
                              key={user.id}
                              className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors group"
                            >
                              {/* User column */}
                              <td className="py-3 px-3">
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-900/40 text-[#674FF5] dark:text-purple-300 font-bold text-[11px] flex items-center justify-center flex-shrink-0">
                                    {initials}
                                  </div>
                                  <div className="min-w-0">
                                    <span className="block font-bold text-slate-900 dark:text-white truncate max-w-[160px]">
                                      {displayName}
                                    </span>
                                    <span className="block text-[11px] text-slate-400 truncate max-w-[160px]">
                                      {user.email}
                                    </span>
                                  </div>
                                </div>
                              </td>

                              {/* Associated Profiles badges */}
                              <td className="py-3 px-3">
                                <div className="flex items-center flex-wrap gap-1.5">
                                  {user.has_learner_profile && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200/60 dark:border-blue-800">
                                      <GraduationCap className="w-3 h-3" />
                                      <span>Learner</span>
                                      {user.learner_profile?.grade_level && (
                                        <span className="opacity-70 font-normal">
                                          ({user.learner_profile.grade_level})
                                        </span>
                                      )}
                                    </span>
                                  )}

                                  {user.has_educator_profile && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border border-purple-200/60 dark:border-purple-800">
                                      <BookOpen className="w-3 h-3" />
                                      <span>Educator</span>
                                    </span>
                                  )}

                                  {user.has_parent_profile && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200/60 dark:border-rose-800">
                                      <Heart className="w-3 h-3" />
                                      <span>Parent</span>
                                    </span>
                                  )}

                                  {user.has_institution_representative_profile && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800">
                                      <Building2 className="w-3 h-3" />
                                      <span>Institution Rep</span>
                                    </span>
                                  )}

                                  {!user.has_learner_profile &&
                                    !user.has_educator_profile &&
                                    !user.has_parent_profile &&
                                    !user.has_institution_representative_profile && (
                                      <span className="text-slate-400 text-[11px]">
                                        Unset
                                      </span>
                                    )}
                                </div>
                              </td>

                              {/* Status */}
                              <td className="py-3 px-3">
                                {user.status === "active" ? (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300">
                                    Active
                                  </span>
                                ) : user.status === "locked" ||
                                  (user.failed_login_attempts &&
                                    user.failed_login_attempts >= 5) ? (
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300">
                                      <Lock className="w-3 h-3" />
                                      <span>Locked</span>
                                    </span>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleUnlockUser(user.id);
                                      }}
                                      className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-red-600 hover:bg-red-700 text-white transition-colors cursor-pointer shadow-xs"
                                      title="Reset failed login attempts and unlock user"
                                    >
                                      Reset
                                    </button>
                                  </div>
                                ) : (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                                    {user.status}
                                  </span>
                                )}
                              </td>

                              {/* Student Verification */}
                              <td className="py-3 px-3">
                                {user.has_learner_profile ? (
                                  user.learner_profile?.grade_level_verified ||
                                  user.learner_profile?.verification_status ===
                                    "approved" ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300">
                                      <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                                      <span>Verified</span>
                                    </span>
                                  ) : user.learner_profile
                                      ?.verification_status === "rejected" ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300">
                                      <X className="w-3 h-3 text-red-500" />
                                      <span>Rejected</span>
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (
                                          user.learner_profile
                                            ?.verification_document_url
                                        ) {
                                          setViewerDoc({
                                            url: user.learner_profile
                                              .verification_document_url,
                                            name:
                                              user.learner_profile
                                                .verification_document_name ||
                                              "certificate",
                                            type:
                                              user.learner_profile
                                                .verification_document_type ||
                                              "Verification Document",
                                            studentName: `${user.learner_profile.first_name} ${user.learner_profile.last_name}`,
                                            studentEmail: user.email,
                                            gradeLevel:
                                              user.learner_profile.grade_level,
                                            dateOfBirth:
                                              user.learner_profile
                                                .date_of_birth,
                                            verificationStatus:
                                              user.learner_profile
                                                .verification_status ||
                                              "pending",
                                            learnerProfileId:
                                              user.learner_profile.id,
                                          });
                                        } else {
                                          handleApproveStudent(
                                            user.learner_profile!.id,
                                          );
                                        }
                                      }}
                                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors cursor-pointer"
                                      title="Click to review student verification"
                                    >
                                      <Clock className="w-3 h-3 text-amber-500" />
                                      <span>Pending</span>
                                    </button>
                                  )
                                ) : (
                                  <span className="text-slate-300 dark:text-slate-600">
                                    —
                                  </span>
                                )}
                              </td>

                              {/* Roles */}
                              <td className="py-3 px-3">
                                {user.roles && user.roles.length > 0 ? (
                                  <div className="flex items-center flex-wrap gap-1 max-w-[220px]">
                                    {Array.from(new Set(user.roles)).map(
                                      (roleName) => (
                                        <button
                                          key={roleName}
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            const matched = roles.find(
                                              (r) =>
                                                r.name.toLowerCase() ===
                                                roleName.toLowerCase(),
                                            );
                                            if (matched)
                                              setSelectedRoleForDetail(matched);
                                          }}
                                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold capitalize transition-all hover:scale-105 cursor-pointer whitespace-nowrap ${
                                            roleName.toLowerCase() === "admin"
                                              ? "bg-[#674FF5]/10 text-[#674FF5] dark:text-purple-300 hover:bg-[#674FF5]/20 border border-[#674FF5]/20"
                                              : roleName.toLowerCase() ===
                                                  "student"
                                                ? "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/40 border border-blue-200/50 dark:border-blue-800/50"
                                                : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200/60 dark:border-slate-700/60"
                                          }`}
                                          title={`View details for ${roleName} role`}
                                        >
                                          {roleName}
                                        </button>
                                      ),
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-[11px] text-slate-400 italic">
                                    No platform role
                                  </span>
                                )}
                              </td>

                              {/* Joined Date */}
                              <td className="py-3 px-3 text-slate-500 dark:text-slate-400 text-[11px] whitespace-nowrap">
                                {new Date(user.created_at).toLocaleDateString(
                                  "en-US",
                                  {
                                    month: "short",
                                    day: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  },
                                )}
                              </td>

                              {/* Action */}
                              <td className="py-3 px-3 text-right">
                                <button
                                  onClick={() => setSelectedUser(user)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                  title="View full profile details"
                                >
                                  <MoreHorizontal className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Footer matching screenshot */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800 mt-4 text-xs text-slate-500 dark:text-slate-400">
                  <div>
                    Showing{" "}
                    {users.length > 0 ? (currentPage - 1) * pageSize + 1 : 0}-
                    {Math.min(currentPage * pageSize, totalUsers)} of{" "}
                    {totalUsers} users
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage <= 1}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>

                    {Array.from({ length: totalPages }).map((_, idx) => {
                      const pageNum = idx + 1;
                      if (
                        pageNum === 1 ||
                        pageNum === totalPages ||
                        (pageNum >= currentPage - 1 &&
                          pageNum <= currentPage + 1)
                      ) {
                        return (
                          <button
                            key={pageNum}
                            onClick={() => setCurrentPage(pageNum)}
                            className={`w-7 h-7 rounded-lg text-xs font-bold transition-all ${
                              currentPage === pageNum
                                ? "bg-[#674FF5] text-white shadow-sm"
                                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      } else if (
                        pageNum === currentPage - 2 ||
                        pageNum === currentPage + 2
                      ) {
                        return (
                          <span key={pageNum} className="px-1 text-slate-400">
                            ...
                          </span>
                        );
                      }
                      return null;
                    })}

                    <button
                      onClick={() =>
                        setCurrentPage((p) => Math.min(totalPages, p + 1))
                      }
                      disabled={currentPage >= totalPages}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW 2: PLATFORM OPERATIONS OVERVIEW                           */}
          {/* ============================================================== */}
          {activeTab === "overview" && (
            <div className="px-6 sm:px-8 pb-8 space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left 2 cols: Profile Distribution & System Health */}
                <div className="lg:col-span-2 space-y-6">
                  {/* Distribution Card */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">
                      User Profile Distribution
                    </h3>
                    <div className="space-y-4">
                      {/* Student Bar */}
                      <div>
                        <div className="flex justify-between text-xs font-semibold mb-1">
                          <span className="flex items-center gap-1.5 text-blue-600">
                            <GraduationCap className="w-3.5 h-3.5" /> Learner
                            Profiles
                          </span>
                          <span>{stats?.active_students || 0}</span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-blue-500 rounded-full"
                            style={{
                              width: `${
                                stats?.total_users
                                  ? ((stats.active_students || 0) /
                                      stats.total_users) *
                                    100
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                      </div>

                      {/* Educator Bar */}
                      <div>
                        <div className="flex justify-between text-xs font-semibold mb-1">
                          <span className="flex items-center gap-1.5 text-purple-600">
                            <BookOpen className="w-3.5 h-3.5" /> Educators &
                            Instructors
                          </span>
                          <span>{stats?.educator_profiles || 0}</span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-purple-500 rounded-full"
                            style={{
                              width: `${
                                stats?.total_users
                                  ? ((stats.educator_profiles || 0) /
                                      stats.total_users) *
                                    100
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                      </div>

                      {/* Parent Bar */}
                      <div>
                        <div className="flex justify-between text-xs font-semibold mb-1">
                          <span className="flex items-center gap-1.5 text-rose-600">
                            <Heart className="w-3.5 h-3.5" /> Parent / Guardian
                            Accounts
                          </span>
                          <span>{stats?.parent_profiles || 0}</span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-rose-500 rounded-full"
                            style={{
                              width: `${
                                stats?.total_users
                                  ? ((stats.parent_profiles || 0) /
                                      stats.total_users) *
                                    100
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                      </div>

                      {/* Multi-profile */}
                      <div>
                        <div className="flex justify-between text-xs font-semibold mb-1">
                          <span className="flex items-center gap-1.5 text-indigo-600">
                            <Layers className="w-3.5 h-3.5" /> Multi-Profile
                            Hybrid Users
                          </span>
                          <span>{stats?.multi_profile_users || 0}</span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-indigo-500 rounded-full"
                            style={{
                              width: `${
                                stats?.total_users
                                  ? ((stats.multi_profile_users || 0) /
                                      stats.total_users) *
                                    100
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Operational Alerts & Rate Limits */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white mb-3">
                      Security & Rate-Limit Status
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                        <span className="text-xs font-bold text-slate-500 block mb-1">
                          Locked Accounts
                        </span>
                        <span className="text-2xl font-black text-red-600 dark:text-red-400">
                          {stats?.locked_accounts || 0}
                        </span>
                        <p className="text-[11px] text-slate-400 mt-1">
                          Exceeded 5 login attempts; 5-min lockout active.
                        </p>
                      </div>
                      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                        <span className="text-xs font-bold text-slate-500 block mb-1">
                          Pending Student Reviews
                        </span>
                        <span className="text-2xl font-black text-amber-600 dark:text-amber-400">
                          {stats?.pending_student_verifications || 0}
                        </span>
                        <p className="text-[11px] text-slate-400 mt-1">
                          Waiting for grade-level review and authorization.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Col: Quick Actions & System Info */}
                <div className="space-y-6">
                  <div className="bg-gradient-to-br from-[#674FF5] to-[#5035E0] rounded-3xl p-6 text-white shadow-xl">
                    <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center mb-4">
                      <Shield className="w-5 h-5 text-white" />
                    </div>
                    <h4 className="text-lg font-bold mb-1">
                      Admin Authorization
                    </h4>
                    <p className="text-xs text-purple-100 leading-relaxed mb-4">
                      All endpoints under <code>/admin</code> and{" "}
                      <code>/api/v1/admin/*</code> are protected by role-based
                      access control. Only users with the <code>admin</code>{" "}
                      role are permitted.
                    </p>
                    <button
                      onClick={() => setActiveTab("approvals")}
                      className="w-full py-2.5 rounded-xl bg-white text-[#674FF5] font-bold text-xs shadow-md hover:bg-purple-50 transition-colors cursor-pointer"
                    >
                      Review Student Approvals ({verifications.length})
                    </button>
                  </div>

                  <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
                      Active Platform Roles
                    </h4>
                    <div className="space-y-2">
                      {roles.map((r) => (
                        <div
                          key={r.id}
                          onClick={() => setSelectedRoleForDetail(r)}
                          className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 hover:border-purple-300 dark:hover:border-purple-800 hover:bg-purple-50/50 dark:hover:bg-purple-950/20 text-xs transition-all cursor-pointer group"
                          title={`Click to view ${r.name} role details`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-semibold capitalize text-slate-800 dark:text-slate-200 group-hover:text-[#674FF5] transition-colors">
                              {r.name}
                            </span>
                            <span className="text-[10px] text-slate-400 font-normal">
                              ({r.permissions?.length || 0} perms)
                            </span>
                          </div>
                          <span className="px-2 py-0.5 rounded-md bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 font-bold text-[10px]">
                            {r.user_count} users
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW 3: STUDENT APPROVALS QUEUE (PENDING ONLY)                 */}
          {/* ============================================================== */}
          {(activeTab === "approvals" || activeTab === "verifications") && (
            <div className="px-6 sm:px-8 pb-8">
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <span>Student Verification Approvals</span>
                      {verifications.length > 0 && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                          {verifications.length} pending
                        </span>
                      )}
                    </h3>
                    <p className="text-xs text-slate-400">
                      Review pending grade-level prerequisite certificates and
                      approve or reject student onboarding
                    </p>
                  </div>
                  <button
                    onClick={() => loadData(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 transition-all cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Refresh Queue</span>
                  </button>
                </div>

                {verifications.length === 0 ? (
                  <div className="p-12 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                    <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                    <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                      All student verification requests are up to date!
                    </h4>
                    <p className="text-xs text-slate-400 mt-1">
                      There are currently no pending student verification
                      requests. Verified and rejected items have been processed.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {verifications.map((item) => (
                      <div
                        key={item.learner_profile_id}
                        className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 hover:border-purple-200 dark:hover:border-purple-900/40 transition-colors"
                      >
                        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                          <div className="w-11 h-11 rounded-2xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-sm flex-shrink-0 shadow-sm">
                            <GraduationCap className="w-5 h-5" />
                          </div>
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                                {item.first_name} {item.last_name}
                              </span>
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200/60 dark:border-amber-900/40">
                                {item.grade_level || "Grade Level"}
                              </span>
                              <span className="px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800">
                                Pending Review
                              </span>
                            </div>

                            <p className="text-xs text-slate-400 truncate">
                              {item.user_email}
                            </p>

                            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                              <span>
                                DOB:{" "}
                                {new Date(
                                  item.date_of_birth,
                                ).toLocaleDateString()}
                              </span>
                              <span>•</span>
                              <span>
                                Registered:{" "}
                                {new Date(item.created_at).toLocaleDateString()}
                              </span>
                            </div>

                            {/* Uploaded Certificate Document Info */}
                            {item.verification_document_url ? (
                              <div className="mt-2 inline-flex items-center gap-2 p-1.5 pr-3 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200/60 dark:border-purple-900/40">
                                <div className="w-6 h-6 rounded-lg bg-[#674FF5] text-white flex items-center justify-center flex-shrink-0">
                                  <FileCheck className="w-3.5 h-3.5" />
                                </div>
                                <div className="text-left min-w-0">
                                  <span className="text-[10px] font-bold text-purple-900 dark:text-purple-200 block truncate">
                                    {item.verification_document_type ||
                                      "Verification Document"}
                                  </span>
                                  <span className="text-[9px] text-slate-400 font-mono block truncate">
                                    {item.verification_document_name ||
                                      "certificate"}
                                  </span>
                                </div>
                              </div>
                            ) : (
                              <div className="mt-1 text-[11px] text-amber-600 dark:text-amber-400 italic">
                                No verification document attached.
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center flex-wrap gap-2 self-end lg:self-center">
                          {item.verification_document_url && (
                            <button
                              type="button"
                              onClick={() =>
                                setViewerDoc({
                                  url: item.verification_document_url!,
                                  name:
                                    item.verification_document_name ||
                                    "certificate",
                                  type:
                                    item.verification_document_type ||
                                    "Verification Document",
                                  studentName: `${item.first_name} ${item.last_name}`,
                                  studentEmail: item.user_email,
                                  gradeLevel: item.grade_level,
                                  dateOfBirth: String(item.date_of_birth),
                                  verificationStatus:
                                    item.verification_status || "pending",
                                  learnerProfileId: item.learner_profile_id,
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-[#674FF5] dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/40 border border-purple-200 dark:border-purple-800/60 transition-all cursor-pointer shadow-sm"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View Document</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              const reason = window.prompt(
                                "Reason for rejecting student verification (optional):",
                              );
                              if (reason !== null) {
                                handleRejectStudent(
                                  item.learner_profile_id,
                                  reason.trim() || undefined,
                                );
                              }
                            }}
                            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 border border-red-200 dark:border-red-800/60 transition-colors cursor-pointer"
                          >
                            Reject
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleApproveStudent(item.learner_profile_id)
                            }
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                            <span>Approve Verification</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW: ALL INSTITUTIONS DIRECTORY & MANAGEMENT                 */}
          {/* ============================================================== */}
          {activeTab === "institutions" && (
            <div className="px-6 sm:px-8 pb-8 space-y-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-primary-hover" />
                    <span>Institutions Directory</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Comprehensive list of all registered educational
                    institutions, operational statuses, verification states, and
                    profiles.
                  </p>
                </div>
              </div>
              <InstitutionListTable />
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW: PENDING VERIFICATION REVIEW QUEUE                       */}
          {/* ============================================================== */}
          {activeTab === "institution_verifications" && (
            <div className="px-6 sm:px-8 pb-8 space-y-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <FileCheck className="w-5 h-5 text-primary-hover" />
                    <span>Pending Verification</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Inspect official registration certificates and operating
                    licenses, review individual documents, and decide on
                    institutions awaiting platform verification.
                  </p>
                </div>
              </div>
              <InstitutionVerificationTable
                onRequestUpdated={() => loadData(true)}
              />
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW: COURSE REVIEW DASHBOARD                                 */}
          {/* ============================================================== */}
          {activeTab === "course_review" && (
            <div className="px-6 sm:px-8 pb-8 space-y-6">
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <FileText className="w-5 h-5 text-primary-hover" />
                    <span>Course Review Queue</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Review courses submitted by educators for publication.
                    Approve, request revisions, or reject based on quality
                    standards.
                  </p>
                </div>
                <button
                  onClick={() => loadPendingReviewCourses(courseReviewPage)}
                  disabled={loadingCourseReview}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 transition-all self-start sm:self-auto cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${loadingCourseReview ? "animate-spin" : ""}`}
                  />
                  <span>Refresh Queue</span>
                </button>
              </div>

              {loadingCourseReview ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-12 shadow-sm">
                  <div className="flex items-center justify-center gap-3">
                    <div className="w-8 h-8 border-4 border-[#FF6000] border-t-transparent rounded-full animate-spin" />
                    <span className="text-slate-600 dark:text-slate-400">
                      Loading courses pending review...
                    </span>
                  </div>
                </div>
              ) : pendingReviewCourses.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-12 shadow-sm text-center">
                  <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
                  <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    No courses pending review
                  </h4>
                  <p className="text-xs text-slate-400 mt-1">
                    All submitted courses have been reviewed. New submissions
                    will appear here.
                  </p>
                </div>
              ) : (
                <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50 dark:bg-slate-800/50">
                          <th className="p-4">Course</th>
                          <th className="p-4">Educator</th>
                          <th className="p-4">Institution</th>
                          <th className="p-4">Status</th>
                          <th className="p-4">Submitted</th>
                          <th className="p-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
                        {pendingReviewCourses.map((course) => (
                          <tr
                            key={course.id}
                            className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                          >
                            <td className="p-4">
                              <div className="min-w-0">
                                <span className="block font-medium text-slate-900 dark:text-white truncate max-w-[300px]">
                                  {course.title}
                                </span>
                                <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[300px]">
                                  {course.description?.slice(0, 80)}
                                  {course.description &&
                                  course.description.length > 80
                                    ? "..."
                                    : ""}
                                </span>
                                <div className="flex flex-wrap gap-1.5 mt-2">
                                  <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border border-purple-200/60 dark:border-purple-800">
                                    {course.level}
                                  </span>
                                  <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200/60 dark:border-blue-800">
                                    {course.access_type}
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td className="p-4 text-slate-600 dark:text-slate-400">
                              {course.educator_name || "Not available"}
                            </td>
                            <td className="p-4 text-slate-600 dark:text-slate-400">
                              {course.institution_name || "Not available"}
                            </td>
                            <td className="p-4">
                              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/60 dark:border-amber-900/40">
                                <Clock className="w-3 h-3 mr-1" />
                                Pending Review
                              </span>
                            </td>
                            <td className="p-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                              {new Date(course.updated_at).toLocaleDateString(
                                "en-US",
                                {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                },
                              )}
                            </td>
                            <td className="p-4 text-right">
                              <button
                                onClick={() =>
                                  setSelectedCourseForReview(course)
                                }
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-[#674FF5] dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/40 border border-purple-200 dark:border-purple-800/60 transition-all cursor-pointer shadow-sm"
                                disabled={reviewActionLoading === course.id}
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Review</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  {totalPendingCourses > courseReviewPageSize && (
                    <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Showing{" "}
                        {(courseReviewPage - 1) * courseReviewPageSize + 1}-
                        {Math.min(
                          courseReviewPage * courseReviewPageSize,
                          totalPendingCourses,
                        )}{" "}
                        of {totalPendingCourses} courses
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() =>
                            loadPendingReviewCourses(courseReviewPage - 1)
                          }
                          disabled={
                            courseReviewPage <= 1 || loadingCourseReview
                          }
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <span className="px-3 text-xs font-medium text-slate-600 dark:text-slate-400">
                          Page {courseReviewPage} of{" "}
                          {Math.ceil(
                            totalPendingCourses / courseReviewPageSize,
                          )}
                        </span>
                        <button
                          onClick={() =>
                            loadPendingReviewCourses(courseReviewPage + 1)
                          }
                          disabled={
                            courseReviewPage >=
                              Math.ceil(
                                totalPendingCourses / courseReviewPageSize,
                              ) || loadingCourseReview
                          }
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW 4: SECURITY & PLATFORM ALERTS                             */}
          {/* ============================================================== */}
          {activeTab === "alerts" && (
            <div className="px-6 sm:px-8 pb-8 space-y-6">
              {/* Header */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[#674FF5]" />
                    <span>Security & Operational Alerts</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Real-time monitoring of failed logins, locked accounts, and
                    security events
                  </p>
                </div>
                <button
                  onClick={() => {
                    loadData(true);
                    loadUsers();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 transition-all self-start sm:self-auto cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh Alerts</span>
                </button>
              </div>

              {/* Section 1: Account Lockout Alerts */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Lock className="w-4 h-4 text-red-500" />
                      <span>
                        Account Lockouts (
                        {
                          users.filter(
                            (u) =>
                              u.status === "locked" ||
                              (u.failed_login_attempts &&
                                u.failed_login_attempts >= 5),
                          ).length
                        }
                        )
                      </span>
                    </h4>
                    <p className="text-xs text-slate-400">
                      Accounts locked after 5 consecutive failed authentication
                      attempts
                    </p>
                  </div>
                </div>

                {users.filter(
                  (u) =>
                    u.status === "locked" ||
                    (u.failed_login_attempts && u.failed_login_attempts >= 5),
                ).length === 0 ? (
                  <div className="p-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                    <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                    <h5 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Zero Account Lockouts
                    </h5>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      No user accounts are currently locked or under rate-limit
                      restrictions.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {users
                      .filter(
                        (u) =>
                          u.status === "locked" ||
                          (u.failed_login_attempts &&
                            u.failed_login_attempts >= 5),
                      )
                      .map((u) => (
                        <div
                          key={u.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-red-50/60 dark:bg-red-950/20 border border-red-200/80 dark:border-red-900/40"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-400 flex items-center justify-center font-bold text-xs flex-shrink-0">
                              <Lock className="w-4 h-4" />
                            </div>
                            <div>
                              <span className="text-xs font-bold text-slate-900 dark:text-white block">
                                {u.email}
                              </span>
                              <span className="text-[11px] text-red-600 dark:text-red-400">
                                {u.failed_login_attempts || 5} failed login
                                attempts &bull; Status: {u.status}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleUnlockUser(u.id)}
                            className="px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-all shadow-sm self-start sm:self-center cursor-pointer"
                          >
                            Reset & Unlock
                          </button>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              {/* Section 2: Operational Security Status Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    RBAC Security
                  </span>
                  <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" /> Active & Enforced
                  </span>
                  <p className="text-[11px] text-slate-400 mt-2">
                    Administrator routes require verified admin bearer
                    credentials.
                  </p>
                </div>

                <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Pending Approvals
                  </span>
                  <span className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-amber-500" />
                    {verifications.length} Request(s)
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab("approvals")}
                    className="text-[11px] font-bold text-[#674FF5] dark:text-purple-400 hover:underline mt-2 inline-block cursor-pointer"
                  >
                    View in Approvals Queue &rarr;
                  </button>
                </div>

                <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Session Integrity
                  </span>
                  <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> Isolated Token Storage
                  </span>
                  <p className="text-[11px] text-slate-400 mt-2">
                    Admin bearer tokens operate independently of student
                    accounts.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW 4: ROLES & PERMISSIONS MANAGEMENT                          */}
          {/* ============================================================== */}
          {activeTab === "roles" && (
            <div className="px-6 sm:px-8 pb-8 space-y-6">
              {rolesViewMode === "matrix" ? (
                <RolesPermissionsMatrix
                  roles={roles}
                  permissions={permissions}
                  onBackToCards={() => setRolesViewMode("cards")}
                  onRoleUpdated={(updated) => {
                    setRoles((prev) =>
                      prev.map((r) => (r.id === updated.id ? updated : r)),
                    );
                    loadData(true);
                  }}
                />
              ) : (
                <>
                  {/* 1. Header Card Matching Reference */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="font-heading font-extrabold text-xl text-slate-900 dark:text-white tracking-tight">
                        Roles &amp; Permissions
                      </h2>
                      <p className="text-xs text-slate-400 dark:text-slate-400 mt-1">
                        Review your members roles and allocate permissions
                      </p>
                    </div>

                    <div
                      className="flex items-center gap-2.5 relative"
                      data-role-menu
                    >
                      <button
                        type="button"
                        onClick={() => setRolesViewMode("matrix")}
                        className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#674FF5] hover:bg-[#583fdf] shadow-sm transition-all flex items-center gap-2 cursor-pointer"
                      >
                        <span>Manage Roles</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsRoleMenuOpen(!isRoleMenuOpen)}
                        className={`p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer ${
                          isRoleMenuOpen
                            ? "border-[#674FF5]/50 text-[#674FF5]"
                            : ""
                        }`}
                        title="More options"
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>

                      {isRoleMenuOpen && (
                        <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 shadow-xl py-1.5 z-40 text-xs animate-in fade-in zoom-in-95 duration-100">
                          <button
                            type="button"
                            onClick={() => {
                              setIsRoleMenuOpen(false);
                              setRolesViewMode("matrix");
                            }}
                            className="w-full text-left px-3.5 py-2 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2.5 transition-colors cursor-pointer"
                          >
                            <Layers className="w-3.5 h-3.5 text-[#674FF5]" />
                            <span>View Roles Matrix</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setIsRoleMenuOpen(false);
                              setEditingRole(null);
                              setIsRoleModalOpen(true);
                            }}
                            className="w-full text-left px-3.5 py-2 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2.5 transition-colors cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5 text-[#674FF5]" />
                            <span>Create New Role</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setIsRoleMenuOpen(false);
                              loadData(true);
                            }}
                            className="w-full text-left px-3.5 py-2 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2.5 transition-colors cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5 text-slate-400" />
                            <span>Refresh Roles &amp; Stats</span>
                          </button>
                          <div className="my-1 border-t border-slate-100 dark:border-slate-700" />
                          <button
                            type="button"
                            onClick={() => {
                              setIsRoleMenuOpen(false);
                              setShowUserMatrix(!showUserMatrix);
                            }}
                            className="w-full text-left px-3.5 py-2 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2.5 transition-colors cursor-pointer"
                          >
                            <Sliders className="w-3.5 h-3.5 text-slate-400" />
                            <span>
                              {showUserMatrix
                                ? "Hide User Role Matrix"
                                : "Show User Role Matrix"}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 2. Roles 2-Column Cards Grid Matching Screenshot */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {roles.map((role) => {
                      const assignedUsersCount =
                        users.filter((u) =>
                          (u.roles || [])
                            .map((r) => r.toLowerCase())
                            .includes(role.name.toLowerCase()),
                        ).length ||
                        role.user_count ||
                        0;

                      const countLabel = /admin/i.test(role.name)
                        ? `${assignedUsersCount} Manager`
                        : `${assignedUsersCount} Member${assignedUsersCount === 1 ? "" : "s"}`;

                      const scopeMatch = role.description?.match(
                        /\[Scope:\s*([^\]]+)\]/i,
                      );
                      const scopeLabel =
                        scopeMatch && scopeMatch[1]
                          ? scopeMatch[1].trim()
                          : role.is_system
                            ? "Organization"
                            : "Team";
                      const cleanDescription =
                        (role.description || "")
                          .replace(/\[Scope:\s*[^\]]+\]\s*/i, "")
                          .trim() ||
                        "Full access to manage role members, permissions, and scoped settings.";

                      // Button label matching screenshot
                      const addNewBtnLabel = /organization admin/i.test(
                        role.name,
                      )
                        ? "Add New Manager"
                        : /admin/i.test(role.name)
                          ? `Add New ${role.name}`
                          : `Add New ${role.name}`;

                      return (
                        <div
                          key={role.id}
                          className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col justify-between hover:border-[#674FF5]/30 hover:shadow-md transition-all group"
                        >
                          <div>
                            {/* Top row: Role Name & Count Pill Badge */}
                            <div className="flex items-start justify-between gap-3 mb-1">
                              <h3 className="font-heading font-extrabold text-base text-slate-900 dark:text-white capitalize tracking-tight group-hover:text-[#674FF5] transition-colors">
                                {role.name}
                              </h3>
                              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex-shrink-0">
                                {countLabel}
                              </span>
                            </div>

                            {/* Second row: Scope */}
                            <p className="text-xs font-medium text-slate-400">
                              Scope: {scopeLabel}
                            </p>

                            {/* Third row: Description */}
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 mb-6 line-clamp-2 min-h-[36px]">
                              {cleanDescription}
                            </p>
                          </div>

                          {/* Bottom row: Action Buttons */}
                          <div className="flex items-center justify-between gap-3 pt-2">
                            {/* Left: View Managers */}
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedRoleDetailTab("users");
                                setSelectedRoleForDetail(role);
                              }}
                              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold shadow-2xs transition-all cursor-pointer"
                            >
                              View Managers
                            </button>

                            {/* Right: Add New ... */}
                            <button
                              type="button"
                              onClick={() => setRoleForUserAssignment(role)}
                              className="px-4 py-2 rounded-xl border border-[#674FF5]/30 text-[#674FF5] dark:text-purple-300 hover:bg-[#674FF5]/5 text-xs font-semibold transition-all cursor-pointer"
                            >
                              {addNewBtnLabel}
                            </button>
                          </div>
                        </div>
                      );
                    })}

                    {/* Dashed Create New Role Card */}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingRole(null);
                        setIsRoleModalOpen(true);
                      }}
                      className="border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-[#674FF5]/60 dark:hover:border-purple-600 rounded-2xl bg-white/40 dark:bg-slate-900/30 hover:bg-white dark:hover:bg-slate-900/70 transition-all flex flex-col items-center justify-center p-8 cursor-pointer group min-h-[190px] text-center"
                    >
                      <div className="w-10 h-10 rounded-full border border-slate-300 dark:border-slate-700 group-hover:border-[#674FF5] text-slate-400 group-hover:text-[#674FF5] flex items-center justify-center mb-3 transition-colors">
                        <Plus className="w-4 h-4 stroke-[2.5]" />
                      </div>
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300 group-hover:text-[#674FF5] transition-colors">
                        Create New Role
                      </span>
                    </button>
                  </div>

                  {/* Optional Expandable User Role Matrix */}
                  {showUserMatrix && (
                    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <h3 className="text-base font-bold text-slate-900 dark:text-white">
                            User Role Activation &amp; Management
                          </h3>
                          <p className="text-xs text-slate-400">
                            Activate or deactivate platform roles for a user.
                            All associated permissions apply automatically.
                          </p>
                        </div>

                        {/* User Selector Dropdown */}
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-slate-400">
                            Select User:
                          </span>
                          <select
                            value={selectedMatrixUserId}
                            onChange={(e) =>
                              setSelectedMatrixUserId(e.target.value)
                            }
                            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#674FF5]/30 cursor-pointer"
                          >
                            {users.map((u) => (
                              <option key={u.id} value={u.id}>
                                {u.email} ({u.roles?.join(", ") || "user"})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {selectedMatrixUser && (
                        <div className="space-y-6">
                          {/* Active Status & Effective Permissions Bar */}
                          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 space-y-3">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                  Managing user:
                                </span>
                                <span className="text-xs font-mono font-bold text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/60 px-2 py-0.5 rounded-lg border border-purple-200 dark:border-purple-800">
                                  {selectedMatrixUser.email}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-xs">
                                <span className="text-slate-400">
                                  Active Roles:
                                </span>
                                <span className="font-bold text-slate-900 dark:text-white">
                                  {selectedMatrixUser.roles?.length || 0}
                                </span>
                                <span className="text-slate-300 dark:text-slate-700">
                                  •
                                </span>
                                <span className="text-slate-400">
                                  Effective Permissions:
                                </span>
                                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                  {selectedMatrixUser.permissions?.length || 0}
                                </span>
                              </div>
                            </div>

                            <div>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                                Inherited Operational Permissions (
                                {selectedMatrixUser.permissions?.length || 0})
                              </span>
                              <div className="flex flex-wrap gap-1">
                                {(selectedMatrixUser.permissions || [])
                                  .length === 0 ? (
                                  <span className="text-xs text-slate-400 italic">
                                    No permissions granted. Activate a role
                                    below to grant permissions.
                                  </span>
                                ) : (
                                  selectedMatrixUser.permissions.map((code) => (
                                    <span
                                      key={code}
                                      className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60"
                                    >
                                      {code}
                                    </span>
                                  ))
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Role Activation Cards Grid */}
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {roles.map((role) => {
                              const isActive = (
                                selectedMatrixUser.roles || []
                              ).includes(role.name);
                              return (
                                <div
                                  key={role.id}
                                  className={`p-4 rounded-2xl border transition-all flex flex-col justify-between ${
                                    isActive
                                      ? "bg-purple-50/60 dark:bg-purple-950/30 border-purple-300 dark:border-purple-800/80 shadow-sm"
                                      : "bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 opacity-80 hover:opacity-100"
                                  }`}
                                >
                                  <div>
                                    <div className="flex items-center justify-between mb-2">
                                      <div className="flex items-center gap-2">
                                        <span className="font-extrabold text-sm capitalize text-slate-900 dark:text-white">
                                          {role.name}
                                        </span>
                                        {role.is_system && (
                                          <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500">
                                            System
                                          </span>
                                        )}
                                      </div>

                                      <span
                                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                          isActive
                                            ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60"
                                            : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                                        }`}
                                      >
                                        {isActive ? "Active" : "Inactive"}
                                      </span>
                                    </div>

                                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-3 min-h-[32px]">
                                      {role.description ||
                                        "Platform access role."}
                                    </p>

                                    <div className="mb-4">
                                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                                        Grants {role.permissions?.length || 0}{" "}
                                        Permissions:
                                      </span>
                                      <div className="flex flex-wrap gap-1">
                                        {role.permissions
                                          ?.slice(0, 3)
                                          .map((p) => (
                                            <span
                                              key={p.id}
                                              className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                                            >
                                              {p.code}
                                            </span>
                                          ))}
                                        {(role.permissions?.length || 0) >
                                          3 && (
                                          <span className="px-1.5 py-0.5 rounded text-[9px] bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                                            +
                                            {(role.permissions?.length || 0) -
                                              3}{" "}
                                            more
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800/80 flex items-center justify-between">
                                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                                      {isActive
                                        ? "Role Active"
                                        : "Role Inactive"}
                                    </span>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleToggleUserRole(
                                          selectedMatrixUser.id,
                                          role.id,
                                          isActive,
                                          role.name,
                                        )
                                      }
                                      className={`w-11 h-6 rounded-full transition-colors relative flex-shrink-0 cursor-pointer ${
                                        isActive
                                          ? "bg-[#674FF5]"
                                          : "bg-slate-300 dark:bg-slate-700"
                                      }`}
                                    >
                                      <span
                                        className={`w-4 h-4 rounded-full bg-white block absolute top-1 transition-transform ${
                                          isActive ? "right-1" : "left-1"
                                        }`}
                                      />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </main>
      </div>

      {/* User Detail & Multi-Profile Modal */}
      <UserDetailModal
        user={selectedUser}
        onClose={() => setSelectedUser(null)}
        onApproveStudent={handleApproveStudent}
        onRejectStudent={handleRejectStudent}
        onToggleStatus={handleToggleUserStatus}
        onUnlockUser={handleUnlockUser}
        onViewDocument={setViewerDoc}
        onSelectRole={(roleName) => {
          const match = roles.find(
            (r) => r.name.toLowerCase() === roleName.toLowerCase(),
          );
          if (match) {
            setSelectedRoleForDetail(match);
          }
        }}
      />

      {/* Role Detail Modal */}
      {selectedRoleForDetail && (
        <RoleDetailModal
          role={selectedRoleForDetail}
          assignedUsers={users.filter((u) =>
            (u.roles || [])
              .map((r) => r.toLowerCase())
              .includes(selectedRoleForDetail.name.toLowerCase()),
          )}
          initialTab={selectedRoleDetailTab}
          isOpen={Boolean(selectedRoleForDetail)}
          onClose={() => setSelectedRoleForDetail(null)}
          onUserRemoved={(updatedUser, roleId) => {
            // Update user in local state
            setUsers((prev) =>
              prev.map((u) =>
                u.id === updatedUser.id
                  ? {
                      ...u,
                      roles: updatedUser.roles,
                      permissions: updatedUser.permissions,
                    }
                  : u,
              ),
            );
            // Decrement user_count in roles state
            setRoles((prev) =>
              prev.map((r) =>
                r.id === roleId
                  ? { ...r, user_count: Math.max(0, (r.user_count || 1) - 1) }
                  : r,
              ),
            );
            // Decrement user_count in currently selected role
            setSelectedRoleForDetail((prev) =>
              prev && prev.id === roleId
                ? {
                    ...prev,
                    user_count: Math.max(0, (prev.user_count || 1) - 1),
                  }
                : prev,
            );
            // Background reload data & user list
            loadData(true);
            loadUsers();
          }}
          onSelectUser={(user) => {
            setSelectedRoleForDetail(null);
            setSelectedUser(user);
          }}
        />
      )}

      {/* Create / Edit Role Modal */}
      <CreateRoleModal
        permissions={permissions}
        isOpen={isRoleModalOpen}
        roleToEdit={editingRole}
        onClose={() => {
          setIsRoleModalOpen(false);
          setEditingRole(null);
        }}
        onRoleCreated={() => {
          showNotification(
            editingRole
              ? "Role and permissions updated successfully!"
              : "New role created successfully!",
            "success",
          );
          loadData(true);
        }}
      />

      {/* Assign User to Role Modal */}
      {roleForUserAssignment && (
        <AssignUserToRoleModal
          role={roleForUserAssignment}
          isOpen={Boolean(roleForUserAssignment)}
          onClose={() => setRoleForUserAssignment(null)}
          users={users}
          institutions={adminInstitutions}
          onUserAssigned={(updatedUser) => {
            setUsers((prev) =>
              prev.map((u) => (u.id === updatedUser.id ? updatedUser : u)),
            );
            loadData(true);
            showNotification(
              `User "${updatedUser.email}" added to role!`,
              "success",
            );
          }}
        />
      )}

      {/* Student Document Viewer & Review Decision Modal */}
      {viewerDoc && (
        <DocumentViewerModal
          isOpen={Boolean(viewerDoc)}
          onClose={() => setViewerDoc(null)}
          documentUrl={viewerDoc.url}
          documentName={viewerDoc.name}
          documentType={viewerDoc.type}
          studentName={viewerDoc.studentName}
          studentEmail={viewerDoc.studentEmail}
          gradeLevel={viewerDoc.gradeLevel}
          dateOfBirth={viewerDoc.dateOfBirth}
          verificationStatus={viewerDoc.verificationStatus}
          onApprove={() => handleApproveStudent(viewerDoc.learnerProfileId)}
          onReject={(reason) =>
            handleRejectStudent(viewerDoc.learnerProfileId, reason)
          }
        />
      )}

      {/* Course Review Detail Modal */}
      {selectedCourseForReview && (
        <CourseReviewDetailModal
          course={selectedCourseForReview}
          isOpen={Boolean(selectedCourseForReview)}
          onClose={() => setSelectedCourseForReview(null)}
          onApprove={handleApproveCourse}
          onRequestRevisions={handleRequestRevisions}
          onReject={handleRejectCourse}
          loading={reviewActionLoading === selectedCourseForReview.id}
        />
      )}

      {/* Course Entitlements View - Navigate to dedicated page */}
      {activeTab === "course_entitlements" && (
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="text-center">
            <Crown className="w-16 h-16 text-primary-hover mx-auto mb-4" />
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
              Course Entitlements Management
            </h3>
            <p className="text-slate-500 dark:text-slate-400 mb-6 max-w-md mx-auto">
              This feature has been moved to a dedicated page for better
              usability.
            </p>
            <button
              onClick={() => router.push(ROUTES.ADMIN_COURSE_ENTITLEMENTS)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-on-primary bg-primary hover:bg-primary-hover shadow-md shadow-orange-500/25 transition-all"
            >
              <Crown className="w-4 h-4" />
              <span>Open Entitlements Manager</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
