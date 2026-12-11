/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import {
  Search,
  Bell,
  Menu,
  X,
  User,
  ShieldCheck,
  Building2,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Clock,
  Info,
} from "lucide-react";
import { InstitutionNavKey } from "./types";
import {
  notificationService,
  AppNotification,
} from "@/features/notification/services/notificationService";

function formatTimeAgo(dateString: string): string {
  try {
    const now = new Date();
    const date = new Date(dateString);
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (isNaN(diffInSeconds) || diffInSeconds < 60) return "Just now";
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays}d ago`;
    return date.toLocaleDateString();
  } catch {
    return "Recent";
  }
}

interface InstitutionHeaderProps {
  activeNav: InstitutionNavKey;
  onOpenMobileSidebar: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  institutionName?: string;
  institutionId?: string;
  adminName?: string;
  adminEmail?: string;
  avatarUrl?: string;
  onLogout?: () => void;
}

export const InstitutionHeader: React.FC<InstitutionHeaderProps> = ({
  activeNav,
  onOpenMobileSidebar,
  searchQuery,
  onSearchChange,
  institutionName,
  institutionId,
  adminName,
  adminEmail,
  avatarUrl,
  onLogout,
}) => {
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);

  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setImgError(false);
  }, [avatarUrl]);

  const initials = useMemo(() => {
    if (!adminName) return "IR";
    const parts = adminName.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return adminName.slice(0, 2).toUpperCase();
  }, [adminName]);

  // No verified display name exists for the representative:
  // InstitutionRepresentativeProfile carries only id/user_id/timestamps, so
  // the header shows a generic role label unless a real name is passed in.
  // The signed-in user's email (authService.getStoredSession().user?.email)
  // is the only verified identity available for the email line.
  const displayAdminName = adminName || "Institution Admin";

  // Fetch notifications from API
  const fetchNotifications = useCallback(async () => {
    try {
      const data = await notificationService.getNotifications(20, 1);
      setNotifications(data.notifications || []);
      setUnreadCount(data.unread || 0);
    } catch {
      // Quiet fail if not yet authenticated
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    const timer = setInterval(fetchNotifications, 30000); // 30-sec polling
    return () => clearInterval(timer);
  }, [fetchNotifications]);

  const handleMarkAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error("Failed to mark notifications as read:", err);
    }
  };

  const handleNotificationClick = async (notif: AppNotification) => {
    if (!notif.is_read) {
      try {
        await notificationService.markAsRead(notif.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch (err) {
        console.error("Failed to mark notification as read:", err);
      }
    }
  };

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(event.target as Node)
      ) {
        setIsNotificationsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const getPageTitle = (nav: InstitutionNavKey): string => {
    switch (nav) {
      case "dashboard":
        return "Dashboard";
      case "educator":
        return "Educators Directory";
      case "learners":
        return "Learners Management";
      case "parent":
        return "Parent Directory";
      case "applications":
        return "Admissions & Applications";
      case "academic":
        return "Academic Programs";
      case "calendar":
        return "Academic Schedule & Calendar";
      case "reports":
        return "Reports & Analytics";
      case "settings":
        return "Institution Settings";
      default:
        return "Dashboard";
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "institution_verification_approved":
        return <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />;
      case "institution_verification_rejected":
        return <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />;
      case "institution_verification_requires_info":
        return <Info className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />;
      case "institution_verification_submitted":
        return <Clock className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />;
      default:
        return <Bell className="w-4 h-4 text-primary-hover flex-shrink-0 mt-0.5" />;
    }
  };

  return (
    <header className="h-16 px-4 sm:px-6 lg:px-8 bg-white border-b border-slate-200/80 flex items-center justify-between gap-4 sticky top-0 z-30">
      {/* Left: Mobile Toggle & Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-2 -ml-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
          aria-label="Open sidebar menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2">
          <h1 className="font-heading font-extrabold text-xl sm:text-2xl text-slate-900 tracking-tight truncate">
            {getPageTitle(activeNav)}
          </h1>
        </div>
      </div>

      {/* Right: Search, Notifications, Institution & Profile Dropdowns */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Search input (resembles the reference header search bar) */}
        <div className="relative hidden md:block w-52 lg:w-64">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search..."
            className="w-full pl-9 pr-8 py-2 rounded-full bg-slate-50 border border-slate-200 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Notifications Dropdown */}
        <div className="relative" ref={notificationsRef}>
          <button
            type="button"
            onClick={() => {
              setIsNotificationsOpen(!isNotificationsOpen);
            }}
            className="relative p-2 rounded-full text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-brand-orange text-on-primary text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {isNotificationsOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white shadow-card border border-slate-200/80 p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <h3 className="font-heading font-bold text-sm text-slate-900">
                    Notifications
                  </h3>
                  {unreadCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-orange-100 text-primary-hover">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllAsRead}
                    className="text-xs text-primary-hover hover:text-orange-700 font-medium transition-colors"
                  >
                    Mark all as read
                  </button>
                )}
              </div>

              <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto my-2">
                {notifications.length === 0 ? (
                  <div className="py-8 text-center text-slate-400 text-xs">
                    No notifications yet.
                  </div>
                ) : (
                  notifications.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => handleNotificationClick(item)}
                      className={`p-3 rounded-xl transition-colors cursor-pointer ${
                        !item.is_read
                          ? "bg-orange-50/60 hover:bg-orange-50"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        {getNotificationIcon(item.type)}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className={`text-xs font-semibold ${!item.is_read ? "text-slate-900 font-bold" : "text-slate-700"}`}>
                              {item.title}
                            </p>
                            <span className="text-[10px] text-slate-400 whitespace-nowrap">
                              {formatTimeAgo(item.created_at)}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                            {item.message}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile Avatar / Dropdown (as in reference image) */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="flex items-center gap-2.5 p-1 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="User menu"
          >
            <div className="relative w-9 h-9 rounded-full overflow-hidden border-2 border-slate-200 bg-purple-100 flex items-center justify-center flex-shrink-0">
              {!imgError && avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayAdminName}
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-tr from-[#674FF5] to-indigo-500 text-white font-bold text-xs flex items-center justify-center">
                  {initials}
                </div>
              )}
            </div>
          </button>

          {isProfileOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white shadow-card border border-slate-200/80 p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              {/* Account summary */}
              <div className="px-3 py-2.5 border-b border-slate-100">
                <div className="flex items-center gap-2.5 mb-2">
                  <div className="relative w-9 h-9 rounded-full overflow-hidden border border-slate-200 bg-purple-100 flex items-center justify-center flex-shrink-0">
                    {!imgError && avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={displayAdminName}
                        onError={() => setImgError(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-tr from-[#674FF5] to-indigo-500 text-white font-bold text-xs flex items-center justify-center">
                        {initials}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {displayAdminName}
                    </p>
                    {adminEmail && (
                      <p className="text-xs text-slate-500 truncate">{adminEmail}</p>
                    )}
                  </div>
                </div>

                <div className="mt-1 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Verified Representative</span>
                </div>
              </div>

              {/* Institution details */}
              <div className="px-3 py-2 text-xs text-slate-600 border-b border-slate-100">
                <div className="flex items-center gap-2 text-slate-700 font-semibold mb-1">
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                  <span>{institutionName || "Institution"}</span>
                </div>
                {institutionId && (
                  <span className="text-[11px] text-slate-400">ID: {institutionId}</span>
                )}
              </div>

              {/* Actions */}
              <div className="p-1 space-y-0.5">
                <button
                  type="button"
                  onClick={() => setIsProfileOpen(false)}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-xl text-left"
                >
                  <User className="w-4 h-4 text-slate-400" />
                  <span>Representative Profile</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsProfileOpen(false);
                    if (onLogout) onLogout();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl text-left"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
