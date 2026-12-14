"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { useAuth } from "@/store/AuthContext";
import {
  notificationService,
  type AppNotification,
} from "@/features/notification/services/notificationService";
import { EmptyState } from "@/features/course/components";
import { ROUTES } from "@/constants/routes";
import { formatDate } from "@/utils/formatters";
import { cn } from "@/utils/cn";
import { useTranslation } from "@/i18n/LanguageContext";

const PAGE_SIZE = 20;

/**
 * Notifications inbox — the full list behind the bell, for every role.
 * Same endpoints the bell uses (GET /notifications with limit/page,
 * PATCH mark-read / mark-all-read); this page adds pagination and room
 * to read the full message.
 */
export default function NotificationsPage() {
  const { isAuthenticated } = useAuth();
  const { t } = useTranslation();
  const router = useRouter();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [total, setTotal] = useState(0);
  const [unread, setUnread] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const fetchPage = useCallback(async (nextPage: number, append: boolean) => {
    try {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError(null);
      const data = await notificationService.getNotifications(
        PAGE_SIZE,
        nextPage,
      );
      setNotifications((prev) => {
        if (!append) return data.notifications || [];
        // Offset pages can overlap when new notifications arrive
        // between loads — never show the same notification twice.
        const seen = new Set(prev.map((n) => n.id));
        const fresh = (data.notifications || []).filter(
          (n) => !seen.has(n.id),
        );
        return [...prev, ...fresh];
      });
      setTotal(data.total || 0);
      setUnread(data.unread || 0);
      setPage(nextPage);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t("notifications.loadError"),
      );
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [t]);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push(ROUTES.LOGIN);
      return;
    }
    fetchPage(1, false);
  }, [isAuthenticated, router, fetchPage]);

  if (!isAuthenticated) return null;

  const markAsRead = async (notification: AppNotification) => {
    if (notification.is_read) return;
    setActionError(null);
    try {
      await notificationService.markAsRead(notification.id);
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === notification.id ? { ...n, is_read: true } : n,
        ),
      );
      setUnread((c) => Math.max(0, c - 1));
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : t("notifications.markReadError"),
      );
    }
  };

  const markAllAsRead = async () => {
    setActionError(null);
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnread(0);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : t("notifications.markAllError"),
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wider text-[#C2410C]">{t("nav.account")}</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{t("nav.notifications")}</h1>
          <p className="mt-1 text-sm leading-6 text-slate-500">
            {total > 0
              ? `${total === 1 ? t("notifications.countOne") : t("notifications.count", { total: total.toLocaleString() })}${unread > 0 ? ` ${t("notifications.unreadCount", { unread })}` : ""}`
              : t("notifications.subtitle")}
          </p>
        </div>
        {unread > 0 && (
          <button
            type="button"
            onClick={markAllAsRead}
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm font-bold text-[#1E293B] transition-colors hover:bg-[#F8FAFC]"
          >
            <CheckCheck size={15} />{t("notifications.markAllRead")}</button>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600">
          {error}{" "}
          <button
            type="button"
            onClick={() => fetchPage(1, false)}
            className="font-bold underline"
          >{t("common.tryAgain")}</button>
        </div>
      )}
      {actionError && (
        <div className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600">
          {actionError}
        </div>
      )}

      {loading ? (
        <div className="space-y-3" aria-label={t("notifications.loading")}>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-[12px] border border-[#E2E8F0] bg-white"
            />
          ))}
        </div>
      ) : notifications.length === 0 && !error ? (
        <EmptyState
          icon={<Bell className="h-10 w-10" />}
          title={t("notifications.emptyTitle")}
          description={t("notifications.emptyBody")}
        />
      ) : (
        <>
          <ul className="divide-y divide-[#E2E8F0] rounded-[12px] border border-[#E2E8F0] bg-white shadow-sm">
            {notifications.map((notification) => (
              <li key={notification.id}>
                <button
                  type="button"
                  onClick={() => markAsRead(notification)}
                  className={cn(
                    "flex w-full items-start gap-3 px-5 py-4 text-start transition-colors",
                    notification.is_read
                      ? "hover:bg-[#F8FAFC]"
                      : "bg-[#FFF7ED]/70 hover:bg-[#FFF7ED]",
                  )}
                  aria-label={
                    notification.is_read
                      ? notification.title
                      : t("notifications.unreadLabel", { title: notification.title })
                  }
                >
                  <span
                    className={cn(
                      "mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full",
                      notification.is_read ? "bg-[#E2E8F0]" : "bg-[#FF7A00]",
                    )}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline justify-between gap-2">
                      <span
                        className={cn(
                          "text-sm",
                          notification.is_read
                            ? "font-semibold text-[#334155]"
                            : "font-bold text-[#1E293B]",
                        )}
                      >
                        {notification.title}
                      </span>
                      <span className="text-xs text-[#64748B]">
                        {formatDate(notification.created_at)}
                      </span>
                    </span>
                    <span className="mt-1 block text-sm leading-6 text-[#475569]">
                      {notification.message}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>

          {notifications.length < total && (
            <div className="text-center">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => fetchPage(page + 1, true)}
                className="inline-flex items-center gap-2 rounded-[8px] border border-[#E2E8F0] bg-white px-5 py-2.5 text-sm font-bold text-[#1E293B] transition-colors hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loadingMore ? t("common.loading") : t("notifications.loadMore")}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
