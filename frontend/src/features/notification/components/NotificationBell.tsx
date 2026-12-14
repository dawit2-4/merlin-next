"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Bell,
  CheckCircle2,
  AlertCircle,
  Clock,
  Info,
} from "lucide-react";
import Link from "next/link";
import {
  notificationService,
  type AppNotification,
} from "@/features/notification/services/notificationService";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/utils/cn";
import { useTranslation } from "@/i18n/LanguageContext";
import type { TranslationKey } from "@/i18n/en";

function formatTimeAgo(
  dateString: string,
  t: (key: TranslationKey, params?: Record<string, string | number>) => string,
): string {
  try {
    const now = new Date();
    const date = new Date(dateString);
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (isNaN(diffInSeconds) || diffInSeconds < 60) return t("notifications.justNow");
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) return t("notifications.minutesAgo", { count: diffInMinutes });
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return t("notifications.hoursAgo", { count: diffInHours });
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return t("notifications.daysAgo", { count: diffInDays });
    return date.toLocaleDateString();
  } catch {
    return t("notifications.recent");
  }
}

function getNotificationIcon(type: string) {
  switch (type) {
    case "institution_verification_approved":
      return <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />;
    case "institution_verification_rejected":
      return <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />;
    case "institution_verification_requires_info":
      return <Info className="h-4 w-4 shrink-0 text-purple-600" />;
    case "institution_verification_submitted":
      return <Clock className="h-4 w-4 shrink-0 text-blue-600" />;
    default:
      // Course events (course_submitted_for_review, course_approved,
      // course_rejected, course_revision_requested, course_published, …)
      // and anything else fall back to the brand bell.
      return <Bell className="h-4 w-4 shrink-0 text-primary-hover" />;
  }
}

/**
 * Shared notification bell, reusing the pattern from InstitutionHeader:
 * real data from GET /notifications (30s polling), unread badge,
 * mark-one / mark-all as read. Course lifecycle notifications are
 * created by the backend for the educator on every transition, so the
 * educator bell is where they surface; institution representatives and
 * admins receive no course notifications from the backend yet.
 */
export const NotificationBell: React.FC<{
  /** Button styling variant for the header it sits in. */
  variant?: "circle" | "plain";
  className?: string;
}> = ({ variant = "circle", className }) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const ref = useRef<HTMLDivElement>(null);

  const fetchNotifications = useCallback(async () => {
    try {
      const data = await notificationService.getNotifications(20, 1);
      setNotifications(data.notifications || []);
      setUnreadCount(data.unread || 0);
    } catch {
      // Quiet fail if not yet authenticated.
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    const timer = setInterval(fetchNotifications, 30000);
    return () => clearInterval(timer);
  }, [fetchNotifications]);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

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
          prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n)),
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch (err) {
        console.error("Failed to mark notification as read:", err);
      }
    }
  };

  return (
    <div className={cn("relative", className)} ref={ref}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={
          variant === "circle"
            ? "flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition-colors hover:bg-slate-200 hover:text-slate-900 relative"
            : "relative rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
        }
        aria-label={t("nav.notifications")}
        aria-expanded={isOpen}
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute right-1.5 top-1.5 flex h-2 min-w-2 items-center justify-center rounded-full bg-[#FF6000] ring-2 ring-white" />
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 z-50 mt-2 w-80 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xl animate-in fade-in slide-in-from-top-2 sm:w-96">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">{t("nav.notifications")}</h3>
              {unreadCount > 0 && (
                <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-semibold text-primary-hover">
                  {t("notifications.newCount", { count: unreadCount })}
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllAsRead}
                className="text-xs font-medium text-primary-hover transition-colors hover:text-[#E85500]"
              >{t("notifications.markAllRead")}</button>
            )}
          </div>

          <div className="my-2 max-h-80 divide-y divide-slate-100 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">{t("notifications.bellEmpty")}</div>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleNotificationClick(item)}
                  className={cn(
                    "cursor-pointer rounded-xl p-3 transition-colors",
                    !item.is_read
                      ? "bg-orange-50/60 hover:bg-orange-50"
                      : "hover:bg-slate-50",
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    {getNotificationIcon(item.type)}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={cn(
                            "text-xs",
                            !item.is_read
                              ? "font-bold text-slate-900"
                              : "font-semibold text-slate-700",
                          )}
                        >
                          {item.title}
                        </p>
                        <span className="whitespace-nowrap text-[10px] text-slate-400">
                          {formatTimeAgo(item.created_at, t)}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                        {item.message}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <Link
            href={ROUTES.NOTIFICATIONS}
            onClick={() => setIsOpen(false)}
            className="block border-t border-slate-100 pt-3 text-center text-xs font-bold text-primary-hover transition-colors hover:text-[#E85500]"
          >{t("notifications.viewAll")}</Link>
        </div>
      )}
    </div>
  );
};
