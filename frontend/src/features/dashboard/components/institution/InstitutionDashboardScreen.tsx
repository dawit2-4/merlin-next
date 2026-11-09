/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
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
  AddEmployeeModal,
  SendInviteModal,
  WhatsNewModal,
  EventDetailModal,
} from "./InstitutionModals";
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
import {
  Plus,
  CheckCircle2,
  Clock,
  Info,
  XCircle,
} from "lucide-react";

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
  const [isAddEmployeeOpen, setIsAddEmployeeOpen] = useState(false);
  const [isSendInviteOpen, setIsSendInviteOpen] = useState(false);
  const [isWhatsNewOpen, setIsWhatsNewOpen] = useState(false);
  const [selectedCalendarEvent, setSelectedCalendarEvent] =
    useState<CalendarEvent | null>(null);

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
  const adminName = "Dr. Abebe Bekele";
  const [adminEmail, setAdminEmail] = useState("admin@adadiacademy.edu");
  const [instData, setInstData] = useState<Institution | null>(null);
  const [showResubmitModal, setShowResubmitModal] = useState(false);

  const institutionName = instData?.name || "Adadi Academy";
  const verificationStatus =
    instData?.profile?.verification_status ||
    (instData?.status === "active" ? "verified" : "pending");
  const isRestricted =
    verificationStatus !== "verified" && instData?.status !== "active";
  const activeVerificationRequest = instData?.verification_requests?.[0];

  // Initial Learners data (matching reference table, strictly using "Learners")
  const [learners, setLearners] = useState<LearnerItem[]>([
    {
      id: "lr-1",
      name: "Olivia Rhye",
      handle: "@olivia",
      email: "olivia@untitledui.com",
      status: "active",
      department: "Marketing",
      avatarUrl:
        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=64&h=64&fit=crop&crop=faces",
      joinedDate: "Jan 14, 2026",
    },
    {
      id: "lr-2",
      name: "Phoenix Baker",
      handle: "@phoenix",
      email: "phoenix@untitledui.com",
      status: "active",
      department: "Marketing",
      avatarUrl:
        "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=64&h=64&fit=crop&crop=faces",
      joinedDate: "Jan 12, 2026",
    },
    {
      id: "lr-3",
      name: "Lana Steiner",
      handle: "@lana",
      email: "lana@untitledui.com",
      status: "active",
      department: "Marketing",
      avatarUrl:
        "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=64&h=64&fit=crop&crop=faces",
      joinedDate: "Jan 10, 2026",
    },
    {
      id: "lr-4",
      name: "Demi Wilkinson",
      handle: "@demi",
      email: "demi@untitledui.com",
      status: "active",
      department: "Marketing",
      avatarUrl:
        "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=64&h=64&fit=crop&crop=faces",
      joinedDate: "Jan 08, 2026",
    },
    {
      id: "lr-5",
      name: "Candice Wu",
      handle: "@candice",
      email: "candice@untitledui.com",
      status: "active",
      department: "Science & Tech",
      avatarUrl:
        "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=64&h=64&fit=crop&crop=faces",
      joinedDate: "Jan 05, 2026",
    },
  ]);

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
  useEffect(() => {
    const session = authService.getStoredSession();
    if (session.user) {
      if (session.user.email) setAdminEmail(session.user.email);
      authService
        .getUser(session.user.id)
        .then((u) => {
          if (u.email) setAdminEmail(u.email);
        })
        .catch(() => {});
    }

    institutionService
      .getMyInstitution()
      .then((data) => {
        setInstData(data);
      })
      .catch((err) => {
        console.error("Failed to load representative institution:", err);
      });
  }, []);

  const handleOpenAddLearner = () => {
    if (isRestricted) {
      showToast(
        "Learner management is locked while your institution verification is under review.",
        "info"
      );
      return;
    }
    setIsAddLearnerOpen(true);
  };

  const handleOpenAddEmployee = () => {
    if (isRestricted) {
      showToast(
        "Staff management is locked while your institution verification is under review.",
        "info"
      );
      return;
    }
    setIsAddEmployeeOpen(true);
  };

  const handleOpenSendInvite = () => {
    if (isRestricted) {
      showToast(
        "Sending invitations is locked while your institution verification is under review.",
        "info"
      );
      return;
    }
    setIsSendInviteOpen(true);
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
      prev.map((l) => (l.id === updatedLearner.id ? updatedLearner : l))
    );
    showToast(`Updated details for ${updatedLearner.name}`);
  };

  const handleAddEmployee = (data: {
    name: string;
    email: string;
    department: string;
    role: string;
  }) => {
    setActivities((prev) => [
      {
        id: `act-${Date.now()}`,
        targetName: data.name,
        text: `Faculty registered: ${data.name} (${data.role})`,
        timeAgo: "Just now",
        avatar:
          "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=64&h=64&fit=crop&crop=faces",
        role: data.department,
      },
      ...prev,
    ]);
    showToast(`Employee ${data.name} registered successfully!`);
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
      } successfully!`
    );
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
                          Your official registration certificate and operating license have been submitted and are currently being reviewed by platform administrators. Certain management actions (including adding learners, inviting staff, and curriculum changes) are locked until approval.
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
                              Action Required: Verification Information Requested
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
                  {/* Top Metric Cards */}
                  <InstitutionStatsRow
                    onFilterChange={(metric) => {
                      showToast(`Filtered dashboard by ${metric} metric`, "info");
                    }}
                  />

                  {/* Calendar Timetable Schedule Widget */}
                  <InstitutionCalendarWidget
                    onEventClick={(ev) => setSelectedCalendarEvent(ev)}
                    onAddEventClick={() => {
                      showToast("Click an empty timetable slot to schedule", "info");
                    }}
                  />

                  {/* Recently Added Learners Table */}
                  <InstitutionRecentlyAddedLearners
                    learners={learners}
                    onAddLearnerClick={handleOpenAddLearner}
                    onEditLearner={(l) => {
                      const newDept = prompt("Enter new department/program:", l.department);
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
                  {/* Quick Action Buttons */}
                  <InstitutionActionButtons
                    onAddLearnerClick={handleOpenAddLearner}
                    onAddEmployeeClick={handleOpenAddEmployee}
                    onSendInviteClick={handleOpenSendInvite}
                    isRestricted={isRestricted}
                  />

                  {/* Recent Activity Feed */}
                  <InstitutionRecentActivity
                    activities={activities}
                    onViewAll={() => setActiveNav("reports")}
                  />

                  {/* Application Breakdown Donut Chart */}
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
                    Manage enrolled learners, admission credentials, and cohort memberships.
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
                onAddLearnerClick={() => setIsAddLearnerOpen(true)}
                onEditLearner={(l) => {
                  const newDept = prompt("Enter new department/program:", l.department);
                  if (newDept && newDept.trim()) {
                    handleEditLearner({ ...l, department: newDept.trim() });
                  }
                }}
                onDeleteLearner={handleDeleteLearner}
                searchFilter={globalSearch}
              />
            </div>
          )}

          {/* Dedicated Tab View: Employee / Faculty */}
          {activeNav === "employee" && (
            <div className="w-full space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs">
                <div>
                  <h2 className="font-heading font-extrabold text-2xl text-slate-900 tracking-tight">
                    Faculty &amp; Employee Directory
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Manage educators, instructors, and departmental administrative staff.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddEmployeeOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-all"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Faculty Member</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  {
                    name: "Dr. Sarah Khan",
                    role: "Dean of Academic Affairs",
                    dept: "Mathematics Department",
                    email: "skhan@adadiacademy.edu",
                    avatar:
                      "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=64&h=64&fit=crop&crop=faces",
                  },
                  {
                    name: "Mr. James O'Connor",
                    role: "Senior STEM Instructor",
                    dept: "Physics & Engineering",
                    email: "joconnor@adadiacademy.edu",
                    avatar:
                      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=64&h=64&fit=crop&crop=faces",
                  },
                  {
                    name: "Mrs. Anita Gupta",
                    role: "Head of Languages",
                    dept: "Literature & Languages",
                    email: "agupta@adadiacademy.edu",
                    avatar:
                      "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=64&h=64&fit=crop&crop=faces",
                  },
                ].map((emp) => (
                  <div
                    key={emp.email}
                    className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs flex items-center gap-4"
                  >
                    <img
                      src={emp.avatar}
                      alt={emp.name}
                      className="w-12 h-12 rounded-2xl object-cover border border-slate-100 flex-shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <h4 className="font-heading font-bold text-sm text-slate-900 truncate">
                        {emp.name}
                      </h4>
                      <p className="text-xs text-brand-orange font-semibold truncate">
                        {emp.role}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">
                        {emp.dept}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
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
                  onClick={() => showToast("Curriculum designer opened", "info")}
                  className="px-4 py-2.5 rounded-xl bg-brand-orange text-white text-xs font-semibold shadow-button"
                >
                  + Create Academic Program
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  {
                    name: "Advanced STEM Cohort",
                    code: "STEM-2026",
                    learners: 142,
                    modules: 12,
                  },
                  {
                    name: "Foundational Humanities",
                    code: "HUM-101",
                    learners: 98,
                    modules: 8,
                  },
                  {
                    name: "Computational Science",
                    code: "CS-302",
                    learners: 210,
                    modules: 16,
                  },
                ].map((prog) => (
                  <div
                    key={prog.code}
                    className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-700">
                        {prog.code}
                      </span>
                      <span className="text-xs text-slate-400">
                        {prog.modules} Modules
                      </span>
                    </div>
                    <h4 className="font-heading font-bold text-base text-slate-900">
                      {prog.name}
                    </h4>
                    <p className="text-xs text-slate-500 font-medium">
                      {prog.learners} Enrolled Learners
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Other Tabs: Reports, Settings, Parent Directory */}
          {["parent", "reports", "settings"].includes(activeNav) && (
            <div className="p-8 rounded-3xl bg-white border border-slate-200/80 shadow-xs text-center space-y-3">
              <h3 className="font-heading font-extrabold text-xl text-slate-900 capitalize">
                {activeNav} Management
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Detailed reporting and configuration options for {institutionName}.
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

      <AddEmployeeModal
        isOpen={isAddEmployeeOpen}
        onClose={() => setIsAddEmployeeOpen(false)}
        onAdd={handleAddEmployee}
      />

      <SendInviteModal
        isOpen={isSendInviteOpen}
        onClose={() => setIsSendInviteOpen(false)}
        onSend={handleSendInvite}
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
    </div>
  );
};
