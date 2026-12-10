"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  X,
} from "lucide-react";
import { useAuth } from "@/store/AuthContext";
import { authService } from "@/features/auth/services/authService";
import { Logo } from "@/components/shared/Logo";
import { NotificationBell } from "@/features/notification/components/NotificationBell";
import { STORAGE_KEYS } from "@/constants/storage";
import {
  ROLE_LABELS,
  ROLE_ROUTE_NAV,
  type ActiveRole,
  type NavItem,
} from "@/config/navigation";
import { useDashboardNavContext } from "./DashboardNavContext";
import { cn } from "@/utils/cn";

const LANGUAGES = [
  { code: "en", label: "EN · English" },
  { code: "am", label: "AM · አማርኛ" },
  { code: "om", label: "OM · Afaan Oromo" },
  { code: "ti", label: "TI · ትግርኛ" },
  { code: "ar", label: "AR · العربية (RTL)" },
] as const;

type LanguageCode = (typeof LANGUAGES)[number]["code"];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function displayNameForUser(
  user: ReturnType<typeof useAuth>["user"],
): string {
  if (!user) return "";
  const learner = user.learner_profile;
  if (learner?.first_name || learner?.last_name) {
    return `${learner.first_name ?? ""} ${learner.last_name ?? ""}`.trim();
  }
  if (user.educator_profile?.display_name) {
    return user.educator_profile.display_name;
  }
  return user.email;
}

/**
 * Shared Stitch app shell: 264px Dark Slate sidebar (collapsible to a 72px
 * icon rail), sticky white top bar (breadcrumb, global search, language
 * switcher, notifications, profile), mobile drawer under 768px, and a
 * 1200px content column. Navigation is role-aware: a signed-in screen may
 * register its in-screen views (student/parent/institution dashboards do);
 * pages that don't register — including every educator page, whose sidebar
 * is the single route nav in ROLE_ROUTE_NAV — fall back to the role's real
 * routes, with the active item resolved by exact match, else longest
 * opt-in prefix match for nested detail routes. The admin area is not
 * part of this shell — it keeps its own separate login and pages.
 *
 * Sticky sidebar: on desktop the sidebar is `lg:sticky lg:top-0
 * lg:h-screen` inside the root flex row — it stays pinned to the
 * viewport while the main column scrolls. It used to be `lg:static`,
 * so as a flex item it stretched to the full page height and scrolled
 * away with long content. The sidebar's own nav area (`flex-1
 * overflow-y-auto`) scrolls internally when items exceed the viewport;
 * the brand header and account footer are shrink-0 and never move.
 * No ancestor sets overflow other than visible (body only hides
 * horizontal overflow), so sticky is not clipped. Mobile keeps the
 * separate fixed drawer — nothing is forced fixed on small screens.
 */
export const AppShell: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user, activeRole, isAuthenticated, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const { nav: registeredNav } = useDashboardNavContext();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  // Restore the saved language preference and apply it to the document
  // (Arabic switches the layout direction to RTL). No translations exist
  // yet, so this only persists the preference and sets lang/dir.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = window.localStorage.getItem(STORAGE_KEYS.LANGUAGE) as
      | LanguageCode
      | null;
    if (saved && LANGUAGES.some((l) => l.code === saved)) {
      setLanguage(saved);
    }
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  }, [language]);

  const handleLanguageChange = (code: LanguageCode) => {
    setLanguage(code);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEYS.LANGUAGE, code);
    }
  };

  // Close the profile menu on outside click.
  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Close the mobile drawer when the route changes.
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const role: ActiveRole = activeRole;
  const fallbackGroups = ROLE_ROUTE_NAV[role];

  const navItems: NavItem[] = useMemo(
    () =>
      registeredNav
        ? registeredNav.items
        : fallbackGroups.flatMap((group) => group.items),
    [registeredNav, fallbackGroups],
  );

  const activeKey: string | null = useMemo(() => {
    if (registeredNav) return registeredNav.activeKey;
    const items = fallbackGroups.flatMap((group) => group.items);
    // Exact match wins. Otherwise the longest href that is a path prefix
    // of the current route wins — but only for items that opt in with
    // matchPrefix, so a nested detail page highlights its list hub
    // (My Courses on /educator/courses/[id]/manage) while a different
    // section under a dashboard root (institution course-review detail)
    // keeps no highlight instead of falsely highlighting Dashboard.
    const exact = items.find((item) => item.href === pathname);
    if (exact) return exact.key;
    const prefix = items
      .filter(
        (item) =>
          item.matchPrefix &&
          item.href &&
          pathname.startsWith(`${item.href}/`),
      )
      .sort((a, b) => (b.href?.length ?? 0) - (a.href?.length ?? 0))[0];
    return prefix ? prefix.key : null;
  }, [registeredNav, fallbackGroups, pathname]);

  const handleSelect = (item: NavItem) => {
    if (registeredNav) {
      registeredNav.onSelect(item.key);
    } else if (item.href) {
      router.push(item.href);
    }
    setMobileOpen(false);
  };

  const handleSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const query = searchQuery.trim();
    router.push(query ? `/courses?search=${encodeURIComponent(query)}` : "/courses");
  };

  const handleSignOut = () => {
    authService.logout();
    logout();
    router.push("/login");
  };

  const currentLabel =
    registeredNav?.title ??
    navItems.find((item) => item.key === activeKey)?.label ??
    "Dashboard";

  const name = displayNameForUser(user);
  const profileLabel = isAuthenticated ? name || user?.email || "" : "";

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Brand header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-chrome-active px-4">
        <Link href="/dashboard" className="flex min-w-0 items-center">
          <Logo size="sm" inverted href={null} />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-chrome-muted hover:text-on-chrome lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation — the only scrollable region in the sidebar: the
          header (logo) and footer (account) are shrink-0, so this nav
          scrolls internally when items exceed the viewport height. */}
      <nav
        aria-label="Primary Navigation"
        className="app-sidebar-nav min-h-0 flex-1 overflow-y-auto px-2 py-4"
      >
        {registeredNav ? (
          <ul className="flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.key === activeKey;
              return (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={() => handleSelect(item)}
                    title={collapsed ? item.label : undefined}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex min-h-[44px] w-full items-center gap-3 rounded-lg border-s-[3px] px-3 py-2 text-sm font-semibold transition-all duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary",
                      isActive
                        ? "border-primary bg-primary/15 text-on-chrome shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_2px_8px_rgba(0,0,0,0.25)]"
                        : "border-transparent text-chrome-muted hover:bg-white/[0.06] hover:text-on-chrome",
                      collapsed && "justify-center px-0",
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-5 w-5 shrink-0",
                        isActive && "text-primary",
                      )}
                      aria-hidden="true"
                    />
                    {!collapsed && (
                      <span className="truncate">{item.label}</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          fallbackGroups.map((group) => (
            <div key={group.label} className="mb-6">
              {!collapsed && (
                <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-[0.96px] text-chrome-muted">
                  {group.label}
                </p>
              )}
              <ul className="flex flex-col gap-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.key === activeKey;
                  return (
                    <li key={item.key}>
                      <button
                        type="button"
                        onClick={() => handleSelect(item)}
                        title={collapsed ? item.label : undefined}
                        aria-current={isActive ? "page" : undefined}
                        className={cn(
                          "flex min-h-[44px] w-full items-center gap-3 rounded-lg border-s-[3px] px-3 py-2 text-sm font-semibold transition-all duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary",
                          isActive
                            ? "border-primary bg-primary/15 text-on-chrome shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_2px_8px_rgba(0,0,0,0.25)]"
                            : "border-transparent text-chrome-muted hover:bg-white/[0.06] hover:text-on-chrome",
                          collapsed && "justify-center px-0",
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-5 w-5 shrink-0",
                            isActive && "text-primary",
                          )}
                          aria-hidden="true"
                        />
                        {!collapsed && (
                          <span className="truncate">{item.label}</span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </nav>

      {/* Sidebar footer: active role */}
      <div className="shrink-0 border-t border-chrome-active p-4">
        {!collapsed ? (
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs text-chrome-muted">Signed in as</p>
              <p className="truncate font-mono text-[13px] font-medium text-on-chrome">
                {profileLabel || "Guest"}
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center rounded-full bg-[#FF7A00]/15 px-2.5 py-1 text-xs font-medium text-[#FFB366]">
              {ROLE_LABELS[role]}
            </span>
          </div>
        ) : (
          <span
            className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-[#FF7A00]/15 text-xs font-semibold text-[#FFB366]"
            title={ROLE_LABELS[role]}
          >
            {ROLE_LABELS[role].slice(0, 1)}
          </span>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-light-canvas text-light-on-canvas">
      {/* Desktop sidebar */}
      <aside
        aria-label="Primary Navigation"
        className={cn(
          "fixed inset-y-0 start-0 z-40 hidden shrink-0 bg-chrome text-on-chrome transition-all duration-200 lg:sticky lg:top-0 lg:h-screen lg:max-h-screen lg:block",
          collapsed ? "lg:w-[72px]" : "lg:w-[264px]",
        )}
      >
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-deep/50 animate-fade-in"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside
            aria-label="Primary Navigation"
            className="fixed inset-y-0 start-0 z-50 w-[264px] bg-chrome text-on-chrome shadow-modal animate-drawer-in"
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky top bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-light-border bg-light-surface px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-light-on-surface-secondary hover:bg-light-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary lg:hidden"
            >
              <Menu className="h-[22px] w-[22px]" />
            </button>
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="hidden h-11 w-11 items-center justify-center rounded-lg text-light-on-surface-secondary hover:bg-light-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary lg:inline-flex"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-[22px] w-[22px]" />
              ) : (
                <PanelLeftClose className="h-[22px] w-[22px]" />
              )}
            </button>

            {/* Breadcrumb */}
            <nav
              aria-label="Breadcrumb"
              className="hidden items-center gap-1 text-sm sm:flex"
            >
              <Link
                href="/dashboard"
                className="font-semibold text-primary-hover hover:underline"
              >
                Home
              </Link>
              <ChevronRight
                className="h-4 w-4 text-light-on-surface-muted"
                aria-hidden="true"
              />
              <span className="text-light-on-surface-secondary">
                {currentLabel}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2 md:gap-4">
            {/* Global search — searches the course catalogue */}
            <form
              onSubmit={handleSearchSubmit}
              role="search"
              className="relative hidden w-64 md:block"
            >
              <Search
                className="absolute start-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-light-on-surface-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search courses..."
                aria-label="Search courses"
                className="h-10 w-full rounded-lg border border-light-border-strong bg-light-surface-subtle ps-10 pe-3 text-sm text-light-on-surface placeholder:text-light-on-surface-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </form>

            {/* Language switcher */}
            <label htmlFor="app-language" className="sr-only">
              Select language
            </label>
            <select
              id="app-language"
              value={language}
              onChange={(event) =>
                handleLanguageChange(event.target.value as LanguageCode)
              }
              className="h-10 cursor-pointer rounded-lg border border-light-border-strong bg-light-surface px-3 text-sm font-semibold text-light-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {LANGUAGES.map((option) => (
                <option key={option.code} value={option.code}>
                  {option.label}
                </option>
              ))}
            </select>

            {/* Notifications — real data from the API */}
            <NotificationBell variant="plain" />

            {/* Profile */}
            {isAuthenticated && user ? (
              <div
                ref={profileRef}
                className="relative flex items-center gap-2 border-s border-light-border ps-2"
              >
                <button
                  type="button"
                  onClick={() => setProfileOpen((prev) => !prev)}
                  aria-expanded={profileOpen}
                  aria-label="Profile menu"
                  className="flex items-center gap-2 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FF7A00]/15 text-sm font-semibold text-[#FFB366]">
                    {getInitials(profileLabel)}
                  </span>
                  <span className="hidden text-start xl:block">
                    <span className="block max-w-[140px] truncate text-sm font-semibold leading-tight text-light-on-surface">
                      {profileLabel}
                    </span>
                    <span className="block text-xs leading-tight text-light-on-surface-muted">
                      {ROLE_LABELS[role]}
                    </span>
                  </span>
                  <ChevronDown
                    className="hidden h-4 w-4 text-light-on-surface-muted xl:block"
                    aria-hidden="true"
                  />
                </button>

                {profileOpen && (
                  <div className="absolute end-0 top-full z-30 mt-2 w-52 overflow-hidden rounded-lg border border-light-border bg-light-surface shadow-modal">
                    <div className="border-b border-light-border px-4 py-3">
                      <p className="truncate text-sm font-semibold text-light-on-surface">
                        {profileLabel}
                      </p>
                      <p className="text-xs text-light-on-surface-muted">
                        {ROLE_LABELS[role]}
                      </p>
                    </div>
                    <Link
                      href="/select-profile"
                      onClick={() => setProfileOpen(false)}
                      className="block px-4 py-2 text-sm font-medium text-light-on-surface hover:bg-light-surface-subtle"
                    >
                      Switch Profile
                    </Link>
                    <Link
                      href="/account-setup"
                      onClick={() => setProfileOpen(false)}
                      className="block px-4 py-2 text-sm font-medium text-light-on-surface hover:bg-light-surface-subtle"
                    >
                      Account Setup
                    </Link>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm font-medium text-error hover:bg-error-tint"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover hover:text-on-primary-hover"
              >
                Sign In
              </Link>
            )}
          </div>
        </header>

        {/* Content */}
        <main className="min-w-0 flex-1">
          <div className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
