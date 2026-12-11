'use client';

import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Bell,
  Users,
  IdCard,
  BookOpen,
} from 'lucide-react';
import { LANGUAGE_LABELS } from '@/constants/initialData';
import { useInstitution } from '@/store/InstitutionContext';
import type { LanguageCode } from '@/types/institution';

export function TopBar() {
  const {
    breadcrumbLabel,
    switchView,
    sidebarCollapsed,
    setSidebarCollapsed,
    setMobileDrawerOpen,
    language,
    setLanguage,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    learners,
    educators,
    modules,
    openReviewForModule,
    institution,
  } = useInstitution();

  // Get representative info from institution context
  const repName = institution.representative?.name || 'Institution Representative';
  const repEmail = institution.representative?.email || '';
  const repInitials = repName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const labels = LANGUAGE_LABELS[language] ?? LANGUAGE_LABELS.en;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { learners: [], educators: [], modules: [] };
    return {
      learners: learners
        .filter(
          (l) =>
            l.name.toLowerCase().includes(q) ||
            l.id.toLowerCase().includes(q) ||
            l.programme.toLowerCase().includes(q)
        )
        .slice(0, 3),
      educators: educators
        .filter(
          (e) =>
            e.name.toLowerCase().includes(q) ||
            e.dept.toLowerCase().includes(q) ||
            e.id.toLowerCase().includes(q)
        )
        .slice(0, 3),
      modules: modules
        .filter(
          (m) =>
            m.title.toLowerCase().includes(q) ||
            m.code.toLowerCase().includes(q) ||
            m.subject.toLowerCase().includes(q)
        )
        .slice(0, 3),
    };
  }, [searchQuery, learners, educators, modules]);

  const hasResults =
    searchResults.learners.length > 0 ||
    searchResults.educators.length > 0 ||
    searchResults.modules.length > 0;

  return (
    <header className="sticky top-0 z-20 h-16 bg-light-surface border-b border-light-border px-4 lg:px-6 flex items-center justify-between gap-4">
      {/* Left: Toggle + Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          aria-label="Open navigation menu"
          className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded text-light-on-surface-secondary hover:bg-light-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:inline-flex items-center justify-center w-11 h-11 rounded text-light-on-surface-secondary hover:bg-light-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="w-5 h-5" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="w-5 h-5" aria-hidden="true" />
          )}
        </button>

        <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1.5 text-sm min-w-0">
          <button
            type="button"
            onClick={() => switchView('overview', 'Overview Dashboard')}
            className="text-primary-hover font-semibold hover:underline whitespace-nowrap shrink-0"
          >
            {labels.home}
          </button>
          <span className="text-light-on-surface-muted" aria-hidden="true">
            /
          </span>
          <span className="text-light-on-surface-secondary truncate">{breadcrumbLabel}</span>
        </nav>
      </div>

      {/* Right: Global Search, Language, Notifications, Profile */}
      <div className="flex items-center gap-2 md:gap-3 shrink-0">
        {/* Global Search */}
        <div ref={searchRef} className="hidden md:block relative w-64">
          <Search
            className="w-4 h-4 text-light-on-surface-muted absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            placeholder={labels.searchPlaceholder}
            aria-label="Global portal search"
            className="w-full h-10 ps-9 pe-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface placeholder:text-light-on-surface-muted focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
          />

          {searchFocused && searchQuery.trim().length > 0 && (
            <div className="absolute start-0 end-0 mt-1.5 bg-light-surface border border-light-border rounded-md shadow-[0_12px_32px_rgba(15,23,42,0.16)] z-30 overflow-hidden max-h-80 overflow-y-auto">
              {!hasResults ? (
                <div className="p-4 text-sm text-light-on-surface-muted text-center">
                  No matching learners, educators, or modules
                </div>
              ) : (
                <div className="divide-y divide-light-border">
                  {searchResults.learners.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => {
                        setSearchFocused(false);
                        setSearchQuery('');
                        switchView('learners-all', 'All Learners');
                      }}
                      className="w-full px-3 py-2.5 text-start hover:bg-light-surface-subtle flex items-center gap-2.5"
                    >
                      <Users className="w-4 h-4 text-indigo-accent shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-light-on-surface truncate">
                          {l.name}
                        </p>
                        <p className="text-xs text-light-on-surface-muted truncate">
                          {l.id} · {l.programme}
                        </p>
                      </div>
                    </button>
                  ))}
                  {searchResults.educators.map((ed) => (
                    <button
                      key={ed.id}
                      type="button"
                      onClick={() => {
                        setSearchFocused(false);
                        setSearchQuery('');
                        switchView('educators-all', 'All Educators');
                      }}
                      className="w-full px-3 py-2.5 text-start hover:bg-light-surface-subtle flex items-center gap-2.5"
                    >
                      <IdCard className="w-4 h-4 text-primary-hover shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-light-on-surface truncate">
                          {ed.name}
                        </p>
                        <p className="text-xs text-light-on-surface-muted truncate">
                          {ed.dept} · {ed.type}
                        </p>
                      </div>
                    </button>
                  ))}
                  {searchResults.modules.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        openReviewForModule(m.id);
                        setSearchFocused(false);
                        setSearchQuery('');
                      }}
                      className="w-full px-3 py-2.5 text-start hover:bg-light-surface-subtle flex items-center gap-2.5"
                    >
                      <BookOpen className="w-4 h-4 text-success-solid shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-light-on-surface truncate">
                          {m.title}
                        </p>
                        <p className="text-xs text-light-on-surface-muted truncate">
                          {m.code} · {m.subject}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Language Switcher */}
        <div>
          <label htmlFor="lang-select" className="sr-only">
            Select language
          </label>
          <select
            id="lang-select"
            value={language}
            onChange={(e) => setLanguage(e.target.value as LanguageCode)}
            className="h-10 px-3 rounded bg-light-surface border border-light-border-strong text-sm font-semibold text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer"
          >
            <option value="en">EN · English</option>
            <option value="am">AM · አማርኛ</option>
            <option value="om">OM · Afaan Oromo</option>
            <option value="ti">TI · ትግርኛ</option>
            <option value="ar">AR · العربية (RTL)</option>
          </select>
        </div>

        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((o) => !o)}
            aria-label={`Notifications (${unreadCount} unread)`}
            className="relative inline-flex items-center justify-center w-11 h-11 rounded bg-light-surface border border-light-border text-light-on-surface-secondary hover:bg-light-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            <Bell className="w-5 h-5" aria-hidden="true" />
            {unreadCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute -top-1 -end-1 min-w-[20px] h-5 px-1 rounded-full bg-error text-on-error text-xs font-medium tabular-nums flex items-center justify-center"
              >
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute end-0 mt-2 w-80 bg-light-surface border border-light-border rounded-md shadow-[0_12px_32px_rgba(15,23,42,0.18)] z-30 overflow-hidden">
              <div className="px-4 py-3 bg-chrome text-on-chrome flex items-center justify-between">
                <span className="text-sm font-semibold">Notifications</span>
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="text-xs text-chrome-muted hover:text-on-chrome underline"
                >
                  {unreadCount > 0 ? `${unreadCount} unread · Mark read` : 'All read'}
                </button>
              </div>
              <ul className="divide-y divide-light-border">
                {notifications.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id);
                        switchView(n.targetView, n.targetLabel);
                        setNotifOpen(false);
                      }}
                      className={`w-full text-start p-3 hover:bg-light-surface-subtle transition-colors ${
                        n.read ? 'opacity-70' : 'bg-light-surface'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-light-on-surface">{n.title}</p>
                        <span className="text-xs text-light-on-surface-muted shrink-0">
                          {n.timestamp}
                        </span>
                      </div>
                      <p className="text-sm text-light-on-surface-secondary mt-0.5">
                        {n.description}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Profile */}
        <button
          type="button"
          onClick={() => switchView('verification', 'Profile & Verification')}
          className="flex items-center gap-2 ps-2 border-s border-light-border text-start hover:opacity-85 transition-opacity"
        >
          <span className="w-9 h-9 rounded-full bg-indigo-tint text-on-indigo-tint text-sm font-semibold flex items-center justify-center shrink-0">
            {repInitials}
          </span>
          <div className="hidden xl:block min-w-0">
            <p className="text-sm font-semibold text-light-on-surface leading-tight whitespace-nowrap truncate">
              {repName}
            </p>
            <p className="text-xs font-medium text-light-on-surface-muted leading-tight whitespace-nowrap truncate">
              {repEmail ? 'Institution Admin' : 'Institution Representative'}
            </p>
          </div>
        </button>
      </div>
    </header>
  );
}
