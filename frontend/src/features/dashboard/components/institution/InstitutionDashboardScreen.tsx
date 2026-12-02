/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { InstitutionSidebar } from "./InstitutionSidebar";
import { InstitutionHeader } from "./InstitutionHeader";
import { InstitutionStatsRow } from "./InstitutionStatsRow";
import { InstitutionCalendarWidget } from "./InstitutionCalendarWidget";
import { InstitutionRecentlyAddedLearners } from "./InstitutionRecentlyAddedLearners";
import { InstitutionActionButtons } from "./InstitutionActionButtons";
import { InstitutionRecentActivity } from "./InstitutionRecentActivity";
import { InstitutionApplicationBreakdown } from "./InstitutionApplicationBreakdown";
import {
  AddLearnerModal,
  SendInviteModal,
  WhatsNewModal,
  EventDetailModal,
} from "./InstitutionModals";
import { InviteEducatorModal } from "./InviteEducatorModal";
import { InstitutionInvitationsSection } from "./InstitutionInvitationsSection";
import { InstitutionEmployeesSection } from "./InstitutionEmployeesSection";
import { InstitutionRolesSection } from "./InstitutionRolesSection";
import {
  InstitutionNavKey,
  LearnerItem,
  CalendarEvent,
  ActivityItem,
} from "./types";
import { authService } from "@/features/auth/services/authService";
import {
  institutionService,
  Institution,
} from "@/features/institution/services/institutionService";
import { InstitutionOnboardingModal } from "@/features/institution/components/InstitutionOnboardingModal";
import { courseService } from "@/features/course/services/courseService";
import type { Course } from "@/types/course";
import { ROUTES } from "@/constants/routes";
import { Plus, CheckCircle2, Clock, Info, XCircle, FileCheck, CheckCircle, XCircle as XCircleIcon, AlertCircle } from "lucide-react";

interface InstitutionDashboardScreenProps {
  onLogout?: () => void;
}

export const InstitutionDashboardScreen: React.FC<
  InstitutionDashboardScreenProps
> = ({ onLogout }) => {
  const router = useRouter();

  // Navigation & layout state
  const [activeNav, setActiveNav] = useState<InstitutionNavKey>("dashboard");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Global search & filters
  const [globalSearch, setGlobalSearch] = useState("");

  // Modals state
  const [isAddLearnerOpen, setIsAddLearnerOpen] = useState(false);
  const [isSendInviteOpen, setIsSendInviteOpen] = useState(false);
  const [isInviteEducatorOpen, setIsInviteEducatorOpen] = useState(false);
  const [isWhatsNewOpen, setIsWhatsNewOpen] = useState(false);
  const [selectedCalendarEvent, setSelectedCalendarEvent] =
    useState<CalendarEvent | null>(null);

  // Course review modals
  const [showRequestRevisionsModal, setShowRequestRevisionsModal] = useState(false);
  const [requestRevisionsCourseId, setRequestRevisionsCourseId] = useState<string | null>(null);
  const [requestRevisionsFeedback, setRequestRevisionsFeedback] = useState("");
  const [showRejectCourseModal, setShowRejectCourseModal] = useState(false);
  const [rejectCourseId, setRejectCourseId] = useState<string | null>(null);
  const [rejectCourseReason, setRejectCourseReason] = useState("");

  // Feedback toast message
  const [toastMessage, setToastMessage] = useState<{
    text: string;
    type: "success" | "info";
  } | null>(null);

  const showToast = (text: string, type: "success" | "info" = "success") => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  // Profile data from auth session / backend
  const [adminName, setAdminName] = useState("Dr. Abebe Bekele");
  const [adminEmail, setAdminEmail] = useState("admin@adadiacademy.edu");
  const [adminAvatar] = useState<string | undefined>(undefined);
  const [instData, setInstData] = useState<Institution | null>(null);
  const [showResubmitModal, setShowResubmitModal] = useState(false);

  const institutionName = instData?.name || "Adadi Academy";
  const verificationStatus =
    instData?.profile?.verification_status ||
    (instData?.status === "active" ? "verified" : "pending");
  const isRestricted =
    verificationStatus !== "verified" && instData?.status !== "active";
  const activeVerificationRequest = instData?.verification_requests?.[0];

  // Institution-scoped Learners data
  const [learners, setLearners] = useState<LearnerItem[]>([]);
  const [isLearnersLoading, setIsLearnersLoading] = useState<boolean>(false);

  // Institution-scoped Courses data
  const [courses, setCourses] = useState<Course[]>([]);
  const [coursesLoading, setCoursesLoading] = useState<boolean>(false);

  // Institution Course Review data
  const [pendingReviewCourses, setPendingReviewCourses] = useState<Course[]>([]);
  const [pendingReviewLoading, setPendingReviewLoading] = useState<boolean>(false);
  const [reviewActionLoading, setReviewActionLoading] = useState<string | null>(null);
  const [reviewSearch, setReviewSearch] = useState("");
  const [reviewStatusFilter, setReviewStatusFilter] = useState<"all" | "inst_pending_review" | "pending_review">("all");

  // Client-side search + status filter for the review queue.
  const filteredPendingReviewCourses = pendingReviewCourses.filter((course) => {
    const query = reviewSearch.trim().toLowerCase();
    if (query) {
      const inTitle = (course.title || "").toLowerCase().includes(query);
      const inDescription = (course.description || "").toLowerCase().includes(query);
      const inEducator = (course.educator_name || "").toLowerCase().includes(query);
      if (!inTitle && !inDescription && !inEducator) return false;
    }
    if (reviewStatusFilter !== "all" && course.status !== reviewStatusFilter) {
      return false;
    }
    return true;
  });

  useEffect(() => {
    if (!instData?.id) return;

    let isSubscribed = true;
    setIsLearnersLoading(true);

    institutionService
      .listMembers(instData.id, {
        type: "learner",
        status: "all",
        limit: 50,
      })
      .then((res) => {
        if (!isSubscribed) return;

        const mapped: LearnerItem[] = (res.items || []).map((m) => ({
          id: m.id,
          name: m.name || m.email,
          handle: `@${(m.email || "").split("@")[0]}`,
          email: m.email,
          status:
            m.status === "suspended"
              ? "suspended"
              : m.status === "pending"
                ? "pending"
                : "active",
          department: m.department || "General Cohort",
          avatarUrl:
            m.avatar_url ||
            `https://ui-avatars.com/api/?name=${encodeURIComponent(
              m.name || m.email,
            )}&background=ffeedb&color=ff7700`,
          joinedDate: m.joined_at
            ? new Date(m.joined_at).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : "Recently",
        }));

        setLearners(mapped);
      })
      .catch((err) => {
        console.warn("Could not fetch institution learners:", err);
      })
      .finally(() => {
        if (isSubscribed) setIsLearnersLoading(false);
      });

    return () => {
      isSubscribed = false;
    };
  }, [instData?.id]);

  // Fetch institution-scoped courses
  useEffect(() => {
    if (!instData?.id) return;

    let isSubscribed = true;
    setCoursesLoading(true);

    courseService
      .listCourses({ institution_id: instData.id, limit: 100 })
      .then((res) => {
        if (!isSubscribed) return;
        setCourses(res.courses);
      })
      .catch((err) => {
        console.warn("Could not fetch institution courses:", err);
        setCourses([]);
      })
      .finally(() => {
        if (isSubscribed) setCoursesLoading(false);
      });

    return () => {
      isSubscribed = false;
    };
  }, [instData?.id]);

  // Fetch institution pending review courses
  useEffect(() => {
    if (!instData?.id) return;

    let isSubscribed = true;
    setPendingReviewLoading(true);

    courseService
      .listInstitutionPendingReviewCourses(instData.id)
      .then((res) => {
        if (!isSubscribed) return;
        setPendingReviewCourses(res.courses);
      })
      .catch((err) => {
        console.warn("Could not fetch institution pending review courses:", err);
        setPendingReviewCourses([]);
      })
      .finally(() => {
        if (isSubscribed) setPendingReviewLoading(false);
      });

    return () => {
      isSubscribed = false;
    };
  }, [instData?.id]);

  // Initial recent activities
  const [activities, setActivities] = useState<ActivityItem[]>([
    {
      id: "act-1",
      targetName: "Md. Shakil",
      text: "Invitation sent to Md. Shakil",
      timeAgo: "12m ago",
      avatar:
        "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=64&h=64&fit=crop&crop=faces",
      role: "Prospective Faculty",
    },
    {
      id: "act-2",
      targetName: "Dr. Sarah Khan",
      text: "Appointment Booked with Dr. Sarah Khan",
      timeAgo: "45m ago",
      avatar:
        "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=64&h=64&fit=crop&crop=faces",
      role: "Academic Dean",
    },
    {
      id: "act-3",
      targetName: "Ms. Emily Tran",
      text: "Ms. Emily Tran's Application approved",
      timeAgo: "2h ago",
      avatar:
        "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=64&h=64&fit=crop&crop=faces",
      role: "Enrolled Learner",
    },
    {
      id: "act-4",
      targetName: "Mr. James O'Connor",
      text: "Invitation sent to Mr. James O'Connor",
      timeAgo: "3h ago",
      avatar:
        "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=64&h=64&fit=crop&crop=faces",
      role: "STEM Instructor",
    },
    {
      id: "act-5",
      targetName: "Prof. Linda Martinez",
      text: "Removed Prof. Linda Martinez from department",
      timeAgo: "5h ago",
      avatar:
        "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=64&h=64&fit=crop&crop=faces",
      role: "Former Staff",
    },
    {
      id: "act-6",
      targetName: "Mrs. Anita Gupta",
      text: "Invitation sent to Mrs. Anita Gupta",
      timeAgo: "Yesterday",
      avatar:
        "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=64&h=64&fit=crop&crop=faces",
      role: "Parent Guardian",
    },
  ]);

  // Load user session and institution on mount
  // Load user session and institution on mount
  useEffect(() => {
    const session = authService.getStoredSession();

    // Populate user information from the stored session
    if (session.user) {
      if (session.user.email) {
        setAdminEmail(session.user.email);
      }

      if (session.user.educator_profile?.display_name) {
        setAdminName(session.user.educator_profile.display_name);
      } else if (session.user.learner_profile?.first_name) {
        setAdminName(
          `${session.user.learner_profile.first_name} ${
            session.user.learner_profile.last_name || ""
          }`.trim(),
        );
      }

      // Fetch latest user information
      authService
        .getUser(session.user.id)
        .then((u) => {
          if (u.email) {
            setAdminEmail(u.email);
          }

          if (u.educator_profile?.display_name) {
            setAdminName(u.educator_profile.display_name);
          } else if (u.learner_profile?.first_name) {
            setAdminName(
              `${u.learner_profile.first_name} ${
                u.learner_profile.last_name || ""
              }`.trim(),
            );
          }
        })
        .catch(() => {});
    }

    // Only institution representatives should fetch institution data.
    // Ordinary users do not have an institution representative profile.
    if (session.user?.institution_representative_profile === null) {
      return;
    }

    institutionService
      .getMyInstitution()
      .then((data) => {
        setInstData(data);
      })
      .catch((err: unknown) => {
        // Graceful 404 handling: if no representative profile, don't treat it as fatal.
        const status =
          typeof err === "object" && err !== null && "status" in err
            ? (err as { status?: unknown }).status
            : undefined;

        if (status === 404) {
          setInstData(null);
        } else {
          console.error("Failed to load representative institution:", err);
        }
      });
  }, []);

  const handleOpenAddLearner = () => {
    if (isRestricted) {
      showToast(
        "Learner management is locked while your institution verification is under review.",
        "info",
      );
      return;
    }

    setIsAddLearnerOpen(true);
  };

  const handleOpenSendInvite = () => {
    if (isRestricted) {
      showToast(
        "Sending invitations is locked while your institution verification is under review.",
        "info",
      );
      return;
    }

    setIsInviteEducatorOpen(true);
  };

  const handleLogout = () => {
    authService.logout();

    if (onLogout) {
      onLogout();
    } else {
      router.push("/login");
    }
  };

  const handleAddLearner = (newLearnerData: Omit<LearnerItem, "id">) => {
    const newLearner: LearnerItem = {
      ...newLearnerData,
      id: `lr-${Date.now()}`,
    };

    setLearners((prev) => [newLearner, ...prev]);

    // Record activity
    setActivities((prev) => [
      {
        id: `act-${Date.now()}`,
        targetName: newLearner.name,
        text: `New Learner ${newLearner.name} enrolled`,
        timeAgo: "Just now",
        avatar: newLearner.avatarUrl,
        role: newLearner.department,
      },
      ...prev,
    ]);

    showToast(`Learner ${newLearner.name} added successfully!`);
  };

  const handleDeleteLearner = (id: string) => {
    const target = learners.find((l) => l.id === id);

    setLearners((prev) => prev.filter((l) => l.id !== id));

    if (target) {
      showToast(`Removed ${target.name} from learner list.`, "info");
    }
  };

  const handleEditLearner = (updatedLearner: LearnerItem) => {
    setLearners((prev) =>
      prev.map((l) => (l.id === updatedLearner.id ? updatedLearner : l)),
    );

    showToast(`Updated details for ${updatedLearner.name}`);
  };

  const handleSendInvite = (emails: string[], role: string) => {
    emails.forEach((email) => {
      setActivities((prev) => [
        {
          id: `act-${Date.now()}-${Math.random()}`,
          targetName: email,
          text: `Invitation sent to ${email}`,
          timeAgo: "Just now",
          avatar:
            "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=64&h=64&fit=crop&crop=faces",
          role: role,
        },
        ...prev,
      ]);
    });

    showToast(
      `Sent ${emails.length} ${role.toLowerCase()} ${
        emails.length === 1 ? "invitation" : "invitations"
      } successfully!`,
    );
  };

  // Institution Course Review handlers
  const handleApproveCourse = async (courseId: string) => {
    if (!instData?.id) return;
    setReviewActionLoading(courseId);
    try {
      await courseService.approveCourseByInstitution(instData.id, courseId);
      setPendingReviewCourses((prev) => prev.filter((c) => c.id !== courseId));
      showToast("Course approved and forwarded to admin review");
    } catch (err) {
      console.error("Failed to approve course:", err);
      showToast("Failed to approve course", "info");
    } finally {
      setReviewActionLoading(null);
    }
  };

  const handleRequestRevisions = (courseId: string) => {
    setRequestRevisionsCourseId(courseId);
    setRequestRevisionsFeedback("");
    setShowRequestRevisionsModal(true);
  };

  const handleRequestRevisionsConfirm = async () => {
    if (!instData?.id || !requestRevisionsCourseId || !requestRevisionsFeedback.trim()) return;
    setReviewActionLoading(requestRevisionsCourseId);
    try {
      await courseService.requestCourseRevisionsByInstitution(instData.id, requestRevisionsCourseId, requestRevisionsFeedback.trim());
      setPendingReviewCourses((prev) => prev.filter((c) => c.id !== requestRevisionsCourseId));
      showToast("Revisions requested successfully");
    } catch (err) {
      console.error("Failed to request revisions:", err);
      showToast("Failed to request revisions", "info");
    } finally {
      setReviewActionLoading(null);
      setShowRequestRevisionsModal(false);
      setRequestRevisionsCourseId(null);
      setRequestRevisionsFeedback("");
    }
  };

  const handleRejectCourse = (courseId: string) => {
    setRejectCourseId(courseId);
    setRejectCourseReason("");
    setShowRejectCourseModal(true);
  };

  const handleRejectCourseConfirm = async () => {
    if (!instData?.id || !rejectCourseId || !rejectCourseReason.trim()) return;
    setReviewActionLoading(rejectCourseId);
    try {
      await courseService.rejectCourseByInstitution(instData.id, rejectCourseId, rejectCourseReason.trim());
      setPendingReviewCourses((prev) => prev.filter((c) => c.id !== rejectCourseId));
      showToast("Course rejected successfully");
    } catch (err) {
      console.error("Failed to reject course:", err);
      showToast("Failed to reject course", "info");
    } finally {
      setReviewActionLoading(null);
      setShowRejectCourseModal(false);
      setRejectCourseId(null);
      setRejectCourseReason("");
    }
  };

  return (
    <div className="w-screen h-screen max-w-full overflow-hidden flex flex-row bg-[#F8F9FA] text-slate-900 font-sans antialiased selection:bg-brand-orange selection:text-white">
      {/* 1. Left Sidebar Navigation */}
      <InstitutionSidebar
        activeNav={activeNav}
        onNavSelect={setActiveNav}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onOpenWhatsNew={() => setIsWhatsNewOpen(true)}
        institutionName={institutionName}
      />

      {/* 2. Main Viewport Area (Header + Scrollable Dashboard Content) */}
      <div className="flex-1 h-full flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <InstitutionHeader
          activeNav={activeNav}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          searchQuery={globalSearch}
          onSearchChange={setGlobalSearch}
          institutionName={institutionName}
          adminName={adminName}
          adminEmail={adminEmail}
          avatarUrl={adminAvatar}
          onLogout={handleLogout}
        />

        {/* Scrollable Content Container */}
        <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6">
          {/* Toast Notification Banner */}
          {toastMessage && (
            <div className="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-3 duration-200">
              <div
                className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-card border text-sm font-semibold ${
                  toastMessage.type === "success"
                    ? "bg-emerald-900 text-white border-emerald-800"
                    : "bg-slate-900 text-white border-slate-800"
                }`}
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>{toastMessage.text}</span>
              </div>
            </div>
          )}

          {/* Primary View: Dashboard (Visual Reference Match) */}
          {activeNav === "dashboard" && (
            <div className="w-full space-y-6">
              {/* Verification Status Alert Banner */}
              {isRestricted && (
                <>
                  {(verificationStatus === "pending" ||
                    verificationStatus === "under_review" ||
                    verificationStatus === "unverified") && (
                    <div className="w-full p-4 rounded-2xl bg-amber-50/90 border border-amber-200/90 text-amber-900 flex items-start gap-3.5 shadow-2xs">
                      <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center text-amber-600 flex-shrink-0 mt-0.5">
                        <Clock className="w-5 h-5 animate-pulse" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold">
                            Institution Verification Under Review
                          </h4>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-200 text-amber-900">
                            Pending Admin Approval
                          </span>
                        </div>
                        <p className="text-xs text-amber-800/90 mt-1 leading-relaxed">
                          Your official registration certificate and operating
                          license have been submitted and are currently being
                          reviewed by platform administrators. Certain
                          management actions (including adding learners,
                          inviting staff, and curriculum changes) are locked
                          until approval.
                        </p>
                      </div>
                    </div>
                  )}

                  {verificationStatus === "requires_information" && (
                    <div className="w-full p-4 rounded-2xl bg-purple-50/90 border border-purple-200/90 text-purple-900 flex items-start justify-between gap-3.5 shadow-2xs">
                      <div className="flex items-start gap-3.5">
                        <div className="w-9 h-9 rounded-xl bg-purple-100 flex items-center justify-center text-purple-600 flex-shrink-0 mt-0.5">
                          <Info className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-bold">
                              Action Required: Verification Information
                              Requested
                            </h4>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-200 text-purple-900">
                              Requires Revision
                            </span>
                          </div>
                          <p className="text-xs text-purple-800/90 mt-1 leading-relaxed">
                            {activeVerificationRequest?.review_notes ||
                              "Platform administrators have requested revisions to your verification documents. Please update and resubmit."}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowResubmitModal(true)}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white shadow-2xs transition-colors flex-shrink-0"
                      >
                        Resubmit Documents
                      </button>
                    </div>
                  )}

                  {verificationStatus === "rejected" && (
                    <div className="w-full p-4 rounded-2xl bg-rose-50/90 border border-rose-200/90 text-rose-900 flex items-center justify-between gap-3.5 shadow-2xs">
                      <div className="flex items-start gap-3.5">
                        <div className="w-9 h-9 rounded-xl bg-rose-100 flex items-center justify-center text-rose-600 flex-shrink-0 mt-0.5">
                          <XCircle className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold">
                            Institution Verification Declined
                          </h4>
                          <p className="text-xs text-rose-800/90 mt-1 leading-relaxed">
                            Reason:{" "}
                            {activeVerificationRequest?.rejection_reason ||
                              activeVerificationRequest?.review_notes ||
                              "Your verification application did not meet the platform requirements."}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowResubmitModal(true)}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-2xs transition-colors flex-shrink-0"
                      >
                        Resubmit Application
                      </button>
                    </div>
                  )}
                </>
              )}

              {/* Responsive 12-Column Grid */}
              <div className="grid grid-cols-12 gap-6 items-start">
                {/* Left/Center Main Column: 8 Columns on Desktop */}
                <div className="col-span-12 lg:col-span-8 space-y-6">
                  <InstitutionStatsRow
                    onFilterChange={(metric) => {
                      showToast(
                        `Filtered dashboard by ${metric} metric`,
                        "info",
                      );
                    }}
                  />

                  <InstitutionCalendarWidget
                    onEventClick={(ev) => setSelectedCalendarEvent(ev)}
                    onAddEventClick={() => {
                      showToast(
                        "Click an empty timetable slot to schedule",
                        "info",
                      );
                    }}
                  />

                  <InstitutionRecentlyAddedLearners
                    learners={learners}
                    isLoading={isLearnersLoading}
                    onAddLearnerClick={handleOpenAddLearner}
                    onEditLearner={(l) => {
                      const newDept = prompt(
                        "Enter new department/program:",
                        l.department,
                      );
                      if (newDept && newDept.trim()) {
                        handleEditLearner({ ...l, department: newDept.trim() });
                      }
                    }}
                    onDeleteLearner={handleDeleteLearner}
                    searchFilter={globalSearch}
                  />
                </div>

                {/* Right Sidebar Column: 4 Columns on Desktop */}
                <div className="col-span-12 lg:col-span-4 space-y-6">
                  <InstitutionActionButtons
                    onAddLearnerClick={handleOpenAddLearner}
                    onSendInviteClick={handleOpenSendInvite}
                    isRestricted={isRestricted}
                  />

                  <InstitutionRecentActivity
                    activities={activities}
                    onViewAll={() => setActiveNav("reports")}
                  />

                  <InstitutionApplicationBreakdown totalCount={4000} />
                </div>
              </div>
            </div>
          )}

          {/* Dedicated Tab View: Learners Directory */}
          {activeNav === "learners" && (
            <div className="w-full space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs">
                <div>
                  <h2 className="font-heading font-extrabold text-2xl text-slate-900 tracking-tight">
                    Learners Directory
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Manage enrolled learners, admission credentials, and cohort
                    memberships.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddLearnerOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-semibold shadow-button transition-all"
                >
                  <Plus className="w-4 h-4" />
                  <span>Enroll New Learner</span>
                </button>
              </div>

              <InstitutionRecentlyAddedLearners
                learners={learners}
                isLoading={isLearnersLoading}
                onAddLearnerClick={() => setIsAddLearnerOpen(true)}
                onEditLearner={(l) => {
                  const newDept = prompt(
                    "Enter new department/program:",
                    l.department,
                  );
                  if (newDept && newDept.trim()) {
                    handleEditLearner({ ...l, department: newDept.trim() });
                  }
                }}
                onDeleteLearner={handleDeleteLearner}
                searchFilter={globalSearch}
              />
            </div>
          )}

          {/* Dedicated Tab View: Educators */}
          {activeNav === "educator" && (
            <InstitutionEmployeesSection
              institutionId={instData?.id}
              initialType="educator"
              onInviteClick={handleOpenSendInvite}
              onViewInvitations={() => setActiveNav("invitations")}
              isRestricted={isRestricted}
              showToast={showToast}
            />
          )}

          {/* Dedicated Tab View: Calendar Full Schedule */}
          {activeNav === "calendar" && (
            <div className="w-full space-y-6">
              <InstitutionCalendarWidget
                onEventClick={(ev) => setSelectedCalendarEvent(ev)}
                onAddEventClick={() => {
                  showToast("Schedule slot selected", "info");
                }}
              />
            </div>
          )}

          {/* Dedicated Tab View: Applications */}
          {activeNav === "applications" && (
            <div className="w-full space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                  <InstitutionStatsRow />
                  <InstitutionRecentlyAddedLearners
                    learners={learners}
                    isLoading={isLearnersLoading}
                    onAddLearnerClick={() => setIsAddLearnerOpen(true)}
                    onEditLearner={() => {}}
                    onDeleteLearner={handleDeleteLearner}
                    searchFilter={globalSearch}
                  />
                </div>
                <div className="space-y-6">
                  <InstitutionApplicationBreakdown totalCount={4000} />
                  <InstitutionRecentActivity activities={activities} />
                </div>
              </div>
            </div>
          )}

          {/* Dedicated Tab View: Academic Programs / Classes */}
          {activeNav === "academic" && (
            <div className="w-full space-y-6">
              <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-heading font-extrabold text-2xl text-slate-900 tracking-tight">
                    Academic Programs &amp; Curriculum
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Manage courses, syllabi, grading policies, and cohorts.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    showToast("Curriculum designer opened", "info")
                  }
                  className="px-4 py-2.5 rounded-xl bg-brand-orange text-white text-xs font-semibold shadow-button"
                >
                  + Create Academic Program
                </button>
              </div>

              {coursesLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs animate-pulse"
                    >
                      <h4 className="font-heading font-bold text-base text-slate-200">
                        Loading course…
                      </h4>
                    </div>
                  ))}
                </div>
              ) : courses.length === 0 ? (
                <div className="bg-white rounded-3xl p-12 border border-slate-200/80 shadow-xs text-center">
                  <p className="text-slate-500 text-sm">
                    No courses found for this institution.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {courses.map((course) => {
                    // Unpublished courses 404 on the public detail page for
                    // representatives — point them at the institution review
                    // inspection view instead. Published courses use the
                    // public page.
                    const courseHref =
                      course.status === "published"
                        ? ROUTES.COURSE_DETAIL(course.id)
                        : ROUTES.INSTITUTION_COURSE_REVIEW_DETAIL(course.id);
                    return (
                    <Link
                      key={course.id}
                      href={courseHref}
                      className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-3 hover:shadow-sm transition-shadow"
                    >
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-700 uppercase tracking-wider">
                          {course.level}
                        </span>
                        <span className="text-xs text-slate-400 font-medium">
                          {course.status}
                        </span>
                      </div>
                      <h4 className="font-heading font-bold text-base text-slate-900 line-clamp-2">
                        {course.title}
                      </h4>
                      <p className="text-xs text-slate-500 font-medium">
                        Institution course
                      </p>
                    </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Dedicated Tab View: Course Review */}
          {activeNav === "course-review" && (
            <div className="w-full space-y-6">
              <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-heading font-extrabold text-2xl text-slate-900 tracking-tight flex items-center gap-2">
                    <FileCheck className="w-6 h-6 text-brand-orange" />
                    Course Review
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Review and approve courses submitted by educators before they go to admin review.
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700">
                  {pendingReviewCourses.length} awaiting review
                </span>
              </div>

              {/* Search + status filter for the review queue */}
              <div className="p-4 rounded-3xl bg-white border border-slate-200/80 shadow-xs flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={reviewSearch}
                    onChange={(e) => setReviewSearch(e.target.value)}
                    placeholder="Search by course title, description or educator..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-brand-orange focus:bg-white focus:ring-2 focus:ring-brand-orange/20"
                    aria-label="Search review queue"
                  />
                  {reviewSearch && (
                    <button
                      type="button"
                      onClick={() => setReviewSearch("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-sm font-bold"
                      aria-label="Clear search"
                    >
                      ✕
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1.5" role="tablist" aria-label="Filter by status">
                  {(
                    [
                      { id: "all", label: "All" },
                      { id: "inst_pending_review", label: "Awaiting Institution Review" },
                      { id: "pending_review", label: "Awaiting Platform Approval" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={reviewStatusFilter === tab.id}
                      onClick={() => setReviewStatusFilter(tab.id)}
                      className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition-all ${
                        reviewStatusFilter === tab.id
                          ? "bg-brand-orange text-white"
                          : "bg-slate-50 text-slate-500 ring-1 ring-slate-200 hover:text-slate-900"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {pendingReviewLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs animate-pulse"
                    >
                      <h4 className="font-heading font-bold text-base text-slate-200">
                        Loading course&hellip;
                      </h4>
                    </div>
                  ))}
                </div>
              ) : pendingReviewCourses.length === 0 ? (
                <div className="bg-white rounded-3xl p-12 border border-slate-200/80 shadow-xs text-center">
                  <FileCheck className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                  <h3 className="font-heading font-bold text-lg text-slate-900 mb-2">
                    No Courses Awaiting Institution Review
                  </h3>
                  <p className="text-slate-500 text-sm max-w-md mx-auto">
                    All courses have been reviewed. New submissions will appear here.
                  </p>
                </div>
              ) : filteredPendingReviewCourses.length === 0 ? (
                <div className="bg-white rounded-3xl p-12 border border-slate-200/80 shadow-xs text-center">
                  <FileCheck className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                  <h3 className="font-heading font-bold text-lg text-slate-900 mb-2">
                    No matching courses
                  </h3>
                  <p className="text-slate-500 text-sm max-w-md mx-auto">
                    No queued courses match your search or filter. Try clearing them.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setReviewSearch("");
                      setReviewStatusFilter("all");
                    }}
                    className="mt-4 inline-flex px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition-colors"
                  >
                    Clear search &amp; filters
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredPendingReviewCourses.map((course) => (
                    <div
                      key={course.id}
                      className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-4 hover:shadow-sm transition-shadow"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 flex-wrap">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-700 uppercase tracking-wider">
                              Institution Review
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-700 uppercase tracking-wider">
                              {course.level}
                            </span>
                            <span className="text-xs text-slate-400 font-medium">
                              by {course.educator_name || "Educator"}
                            </span>
                            <span className="text-xs text-slate-400 font-medium">
                              · submitted {course.created_at ? new Date(course.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "recently"}
                            </span>
                          </div>
                          <h4 className="font-heading font-bold text-lg text-slate-900 mt-2 line-clamp-2">
                            {course.title}
                          </h4>
                          <p className="text-sm text-slate-500 mt-1 line-clamp-2">
                            {course.short_description || course.description}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <Link
                            href={ROUTES.INSTITUTION_COURSE_REVIEW_DETAIL(course.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
                          >
                            Inspect full course
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleRequestRevisions(course.id)}
                            disabled={reviewActionLoading === course.id}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-800 text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <AlertCircle className="w-3.5 h-3.5" />
                            <span>Request Revisions</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRejectCourse(course.id)}
                            disabled={reviewActionLoading === course.id}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <XCircleIcon className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApproveCourse(course.id)}
                            disabled={reviewActionLoading === course.id}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                        </div>
                      </div>
                      {reviewActionLoading === course.id && (
                        <div className="flex items-center justify-center py-2">
                          <div className="w-5 h-5 border-2 border-brand-orange border-t-transparent rounded-full animate-spin" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Dedicated Tab View: Invitations Management */}
          {activeNav === "invitations" && (
            <InstitutionInvitationsSection
              institutionId={instData?.id}
              onOpenInviteModal={handleOpenSendInvite}
              showToast={(msg) => showToast(msg, "info")}
            />
          )}

          {/* Dedicated Tab View: Roles & Permissions */}
          {activeNav === "roles" && (
            <InstitutionRolesSection
              institutionId={instData?.id}
              showToast={(msg, type) =>
                showToast(msg, type === "success" ? "success" : "info")
              }
            />
          )}

          {/* Other Tabs: Reports, Settings, Parent Directory */}
          {["parent", "reports", "settings"].includes(activeNav) && (
            <div className="p-8 rounded-3xl bg-white border border-slate-200/80 shadow-xs text-center space-y-3">
              <h3 className="font-heading font-extrabold text-xl text-slate-900 capitalize">
                {activeNav} Management
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Detailed reporting and configuration options for{" "}
                {institutionName}.
              </p>
              <button
                type="button"
                onClick={() => setActiveNav("dashboard")}
                className="inline-flex px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition-colors"
              >
                ← Return to Overview
              </button>
            </div>
          )}
        </main>
      </div>

      {/* 3. Interactive Modals */}
      <AddLearnerModal
        isOpen={isAddLearnerOpen}
        onClose={() => setIsAddLearnerOpen(false)}
        onAdd={handleAddLearner}
      />

      <SendInviteModal
        isOpen={isSendInviteOpen}
        onClose={() => setIsSendInviteOpen(false)}
        onSend={handleSendInvite}
      />

      <InviteEducatorModal
        isOpen={isInviteEducatorOpen}
        onClose={() => setIsInviteEducatorOpen(false)}
        institutionId={instData?.id}
        onSuccess={(inv) => {
          showToast(`Invitation sent to ${inv.email}!`);

          setActivities((prev) => [
            {
              id: `act-${Date.now()}`,
              targetName: inv.email,
              text: `Educator invitation sent to ${inv.email}`,
              timeAgo: "Just now",
              avatar:
                "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=64&h=64&fit=crop&crop=faces",
              role: inv.role_name || "Educator",
            },
            ...prev,
          ]);
        }}
      />

      <WhatsNewModal
        isOpen={isWhatsNewOpen}
        onClose={() => setIsWhatsNewOpen(false)}
      />

      <EventDetailModal
        event={selectedCalendarEvent}
        onClose={() => setSelectedCalendarEvent(null)}
      />

      {showResubmitModal && (
        <InstitutionOnboardingModal
          institutionId={instData?.id}
          initialStep={2}
          existingLegalName={instData?.profile?.legal_name || instData?.name}
          existingRegNumber={instData?.profile?.registration_number}
          existingRegDate={
            instData?.profile?.registration_date
              ? instData.profile.registration_date.split("T")[0]
              : undefined
          }
          onClose={() => setShowResubmitModal(false)}
          onSuccess={() => {
            setShowResubmitModal(false);
            window.location.reload();
          }}
        />
      )}

      {/* Request Revisions Modal */}
      {showRequestRevisionsModal && requestRevisionsCourseId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden animate-in fade-in-0 zoom-in-95 duration-200">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
                  <AlertCircle className="w-5 h-5 text-amber-600" />
                </div>
                <h3 className="font-heading font-extrabold text-lg text-slate-900">Request Revisions</h3>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                Please provide specific feedback for the educator on what needs to be revised.
              </p>
              <textarea
                value={requestRevisionsFeedback}
                onChange={(e) => setRequestRevisionsFeedback(e.target.value)}
                placeholder="Enter your feedback here..."
                rows={5}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-[#FF6000] focus:ring-4 focus:ring-orange-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <div className="flex items-center justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowRequestRevisionsModal(false);
                    setRequestRevisionsCourseId(null);
                    setRequestRevisionsFeedback("");
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleRequestRevisionsConfirm}
                  disabled={!requestRevisionsFeedback.trim() || reviewActionLoading === requestRevisionsCourseId}
                  className="px-4 py-2.5 rounded-xl bg-amber-600 text-white text-sm font-semibold hover:bg-amber-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {reviewActionLoading === requestRevisionsCourseId ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin inline-block mr-2" />
                      Requesting...
                    </>
                  ) : (
                    "Request Revisions"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reject Course Modal */}
      {showRejectCourseModal && rejectCourseId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden animate-in fade-in-0 zoom-in-95 duration-200">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center">
                  <XCircle className="w-5 h-5 text-rose-600" />
                </div>
                <h3 className="font-heading font-extrabold text-lg text-slate-900">Reject Course</h3>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                Please provide a reason for rejecting this course. The educator will see this reason.
              </p>
              <textarea
                value={rejectCourseReason}
                onChange={(e) => setRejectCourseReason(e.target.value)}
                placeholder="Enter rejection reason here..."
                rows={5}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-[#FF6000] focus:ring-4 focus:ring-orange-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <div className="flex items-center justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowRejectCourseModal(false);
                    setRejectCourseId(null);
                    setRejectCourseReason("");
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleRejectCourseConfirm}
                  disabled={!rejectCourseReason.trim() || reviewActionLoading === rejectCourseId}
                  className="px-4 py-2.5 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {reviewActionLoading === rejectCourseId ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin inline-block mr-2" />
                      Rejecting...
                    </>
                  ) : (
                    "Reject Course"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
