'use client';

import React, { useState } from 'react';
import {
  GraduationCap,
  LayoutDashboard,
  Activity,
  Users,
  IdCard,
  BookOpen,
  Network,
  BarChart3,
  FileText,
  ShieldCheck,
  Settings,
  ChevronDown,
  X,
} from 'lucide-react';
import { useInstitution } from '@/store/InstitutionContext';
import type { ViewId } from '@/types/institution';

export function Sidebar() {
  const {
    activeView,
    switchView,
    openLearnerProfile,
    openEditLearner,
    selectedLearnerId,
    openEducatorProfile,
    openEditEducator,
    selectedEducatorId,
    sidebarCollapsed,
    mobileDrawerOpen,
    setMobileDrawerOpen,
    institution,
  } = useInstitution();

  const [learnersOpen, setLearnersOpen] = useState(true);
  const [educatorsOpen, setEducatorsOpen] = useState(false);
  const [contentOpen, setContentOpen] = useState(false);

  const navItemClass = (isActive: boolean) =>
    `flex items-center gap-3 px-3 py-2 min-h-[44px] rounded border-s-[3px] text-sm font-semibold transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
      isActive
        ? 'bg-chrome-active text-on-chrome border-primary'
        : 'text-chrome-muted border-transparent hover:bg-chrome-active hover:text-on-chrome'
    }`;

  const subItemClass = (isActive: boolean) =>
    `flex items-center gap-2 px-3 py-1.5 min-h-[36px] rounded text-sm transition-colors duration-150 ${
      isActive
        ? 'bg-chrome-active text-on-chrome font-semibold'
        : 'text-chrome-muted hover:bg-chrome-active hover:text-on-chrome'
    }`;

  const handleNav = (view: ViewId, label: string) => {
    switchView(view, label);
  };

  return (
    <>
      {mobileDrawerOpen && (
        <div
          onClick={() => setMobileDrawerOpen(false)}
          className="fixed inset-0 bg-slate-deep/50 z-30 lg:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Primary Navigation"
        className={`fixed inset-y-0 start-0 z-40 min-h-screen bg-chrome text-on-chrome flex flex-col transition-all duration-200 lg:static shrink-0 ${
          sidebarCollapsed ? 'lg:w-[72px]' : 'lg:w-[264px]'
        } w-[264px] ${
          mobileDrawerOpen
            ? 'translate-x-0'
            : '-translate-x-full rtl:translate-x-full lg:translate-x-0 lg:rtl:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-chrome-active shrink-0">
          <button
            type="button"
            onClick={() => handleNav('overview', 'Overview Dashboard')}
            className="flex items-center gap-3 text-start focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded"
          >
            <div className="w-9 h-9 rounded bg-primary text-on-primary flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" aria-hidden="true" />
            </div>
            {!sidebarCollapsed && (
              <div className="overflow-hidden">
                <span className="text-lg font-semibold text-on-chrome block leading-none whitespace-nowrap">
                  AdadiNext
                </span>
                <span className="text-xs font-medium text-chrome-muted block mt-1 whitespace-nowrap">
                  Institution Portal
                </span>
              </div>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileDrawerOpen(false)}
            aria-label="Close navigation"
            className="lg:hidden w-9 h-9 rounded text-chrome-muted hover:text-on-chrome flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto py-4 px-2 flex flex-col gap-6">
          {/* Group 1: MAIN */}
          <div>
            {!sidebarCollapsed && (
              <p className="px-3 mb-1 text-xs font-semibold uppercase tracking-wider text-chrome-muted">
                Main
              </p>
            )}
            <ul className="flex flex-col gap-1">
              <li>
                <button
                  type="button"
                  onClick={() => handleNav('overview', 'Overview Dashboard')}
                  title="Overview Dashboard"
                  className={`w-full ${navItemClass(activeView === 'overview')}`}
                >
                  <LayoutDashboard
                    className={`w-5 h-5 shrink-0 ${activeView === 'overview' ? 'text-primary' : ''}`}
                    aria-hidden="true"
                  />
                  {!sidebarCollapsed && <span className="truncate">Overview Dashboard</span>}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleNav('academic-dashboard', 'Academic Dashboard')}
                  title="Academic Dashboard"
                  className={`w-full ${navItemClass(activeView === 'academic-dashboard')}`}
                >
                  <Activity
                    className={`w-5 h-5 shrink-0 ${
                      activeView === 'academic-dashboard' ? 'text-primary' : ''
                    }`}
                    aria-hidden="true"
                  />
                  {!sidebarCollapsed && <span className="truncate">Academic Dashboard</span>}
                </button>
              </li>
            </ul>
          </div>

          {/* Group 2: PEOPLE & ACADEMICS */}
          <div>
            {!sidebarCollapsed && (
              <p className="px-3 mb-1 text-xs font-semibold uppercase tracking-wider text-chrome-muted">
                People &amp; Academics
              </p>
            )}
            <ul className="flex flex-col gap-1">
              {/* Learner Management */}
              <li>
                <button
                  type="button"
                  onClick={() => {
                    if (sidebarCollapsed) {
                      handleNav('learners-all', 'All Learners');
                    } else {
                      setLearnersOpen((v) => !v);
                    }
                  }}
                  aria-expanded={learnersOpen}
                  title="Learner Management"
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2 min-h-[44px] rounded border-s-[3px] text-sm font-semibold transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                    activeView.startsWith('learners-')
                      ? 'text-on-chrome border-primary bg-chrome-active/60'
                      : 'text-chrome-muted border-transparent hover:bg-chrome-active hover:text-on-chrome'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Users className="w-5 h-5 shrink-0" aria-hidden="true" />
                    {!sidebarCollapsed && <span className="truncate">Learner Management</span>}
                  </span>
                  {!sidebarCollapsed && (
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform duration-150 ${
                        learnersOpen ? 'rotate-0' : '-rotate-90 rtl:rotate-90'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </button>
                {!sidebarCollapsed && learnersOpen && (
                  <ul className="mt-1 ps-6 flex flex-col gap-1">
                    <li>
                      <button
                        type="button"
                        onClick={() => handleNav('learners-all', 'All Learners')}
                        className={`w-full ${subItemClass(activeView === 'learners-all')}`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60 shrink-0" />
                        <span>All Learners</span>
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => handleNav('learners-add', 'Add Learner')}
                        className={`w-full ${subItemClass(activeView === 'learners-add')}`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60 shrink-0" />
                        <span>Add Learner</span>
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => openEditLearner(selectedLearnerId)}
                        className={`w-full ${subItemClass(activeView === 'learners-edit')}`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60 shrink-0" />
                        <span>Edit Learner</span>
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => openLearnerProfile(selectedLearnerId)}
                        className={`w-full ${subItemClass(activeView === 'learners-profile')}`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60 shrink-0" />
                        <span>Learner Profile</span>
                      </button>
                    </li>
                  </ul>
                )}
              </li>

              {/* Educator Management */}
              <li>
                <button
                  type="button"
                  onClick={() => {
                    if (sidebarCollapsed) {
                      handleNav('educators-all', 'All Educators');
                    } else {
                      setEducatorsOpen((v) => !v);
                    }
                  }}
                  aria-expanded={educatorsOpen}
                  title="Educator Management"
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2 min-h-[44px] rounded border-s-[3px] text-sm font-semibold transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                    activeView.startsWith('educators-')
                      ? 'text-on-chrome border-primary bg-chrome-active/60'
                      : 'text-chrome-muted border-transparent hover:bg-chrome-active hover:text-on-chrome'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <IdCard className="w-5 h-5 shrink-0" aria-hidden="true" />
                    {!sidebarCollapsed && <span className="truncate">Educator Management</span>}
                  </span>
                  {!sidebarCollapsed && (
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform duration-150 ${
                        educatorsOpen ? 'rotate-0' : '-rotate-90 rtl:rotate-90'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </button>
                {!sidebarCollapsed && educatorsOpen && (
                  <ul className="mt-1 ps-6 flex flex-col gap-1">
                    <li>
                      <button
                        type="button"
                        onClick={() => handleNav('educators-all', 'All Educators')}
                        className={`w-full ${subItemClass(activeView === 'educators-all')}`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60 shrink-0" />
                        <span>All Educators</span>
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => handleNav('educators-add', 'Add Educator')}
                        className={`w-full ${subItemClass(activeView === 'educators-add')}`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60 shrink-0" />
                        <span>Add Educator</span>
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => openEditEducator(selectedEducatorId)}
                        className={`w-full ${subItemClass(activeView === 'educators-edit')}`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60 shrink-0" />
                        <span>Edit Educator</span>
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => openEducatorProfile(selectedEducatorId)}
                        className={`w-full ${subItemClass(activeView === 'educators-profile')}`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60 shrink-0" />
                        <span>Educator Profile</span>
                      </button>
                    </li>
                  </ul>
                )}
              </li>

              {/* Academic Content */}
              <li>
                <button
                  type="button"
                  onClick={() => handleNav('content-all', 'Content Catalogue')}
                  title="Content Catalogue"
                  className={`w-full ${navItemClass(activeView === 'content-all')}`}
                >
                  <BookOpen className={`w-5 h-5 shrink-0 ${activeView === 'content-all' ? 'text-primary' : ''}`} aria-hidden="true" />
                  {!sidebarCollapsed && <span className="truncate">Content Catalogue</span>}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleNav('content-add', 'Create Module')}
                  title="Create Module"
                  className={`w-full ${navItemClass(activeView === 'content-add')}`}
                >
                  <BookOpen className={`w-5 h-5 shrink-0 ${activeView === 'content-add' ? 'text-primary' : ''}`} aria-hidden="true" />
                  {!sidebarCollapsed && <span className="truncate">Create Module</span>}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleNav('content-review', 'Review Queue')}
                  title="Review Queue"
                  className={`w-full ${navItemClass(activeView === 'content-review')}`}
                >
                  <FileText className={`w-5 h-5 shrink-0 ${activeView === 'content-review' ? 'text-primary' : ''}`} aria-hidden="true" />
                  {!sidebarCollapsed && <span className="truncate">Review Queue</span>}
                </button>
              </li>

              {/* Classes & Structure */}
              <li>
                <button
                  type="button"
                  onClick={() => handleNav('classes', 'Classes & Structure')}
                  title="Classes & Structure"
                  className={`w-full ${navItemClass(activeView === 'classes')}`}
                >
                  <Network
                    className={`w-5 h-5 shrink-0 ${activeView === 'classes' ? 'text-primary' : ''}`}
                    aria-hidden="true"
                  />
                  {!sidebarCollapsed && <span className="truncate">Classes &amp; Structure</span>}
                </button>
              </li>
            </ul>
          </div>

          {/* Group 3: INSIGHTS & COMPLIANCE */}
          <div>
            {!sidebarCollapsed && (
              <p className="px-3 mb-1 text-xs font-semibold uppercase tracking-wider text-chrome-muted">
                Insights &amp; Compliance
              </p>
            )}
            <ul className="flex flex-col gap-1">
              <li>
                <button
                  type="button"
                  onClick={() => handleNav('analytics', 'Progress & Analytics')}
                  title="Progress & Analytics"
                  className={`w-full ${navItemClass(activeView === 'analytics')}`}
                >
                  <BarChart3
                    className={`w-5 h-5 shrink-0 ${activeView === 'analytics' ? 'text-primary' : ''}`}
                    aria-hidden="true"
                  />
                  {!sidebarCollapsed && <span className="truncate">Progress &amp; Analytics</span>}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleNav('reports', 'Reports')}
                  title="Reports"
                  className={`w-full ${navItemClass(activeView === 'reports')}`}
                >
                  <FileText
                    className={`w-5 h-5 shrink-0 ${activeView === 'reports' ? 'text-primary' : ''}`}
                    aria-hidden="true"
                  />
                  {!sidebarCollapsed && <span className="truncate">Reports</span>}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleNav('verification', 'Profile & Verification')}
                  title="Profile & Verification"
                  className={`w-full ${navItemClass(activeView === 'verification')}`}
                >
                  <ShieldCheck
                    className={`w-5 h-5 shrink-0 ${
                      activeView === 'verification' ? 'text-primary' : ''
                    }`}
                    aria-hidden="true"
                  />
                  {!sidebarCollapsed && <span className="truncate">Profile &amp; Verification</span>}
                </button>
              </li>
            </ul>
          </div>

          {/* Group 4: SYSTEM */}
          <div>
            {!sidebarCollapsed && (
              <p className="px-3 mb-1 text-xs font-semibold uppercase tracking-wider text-chrome-muted">
                System
              </p>
            )}
            <ul className="flex flex-col gap-1">
              <li>
                <button
                  type="button"
                  onClick={() => handleNav('settings', 'Settings')}
                  title="Settings"
                  className={`w-full ${navItemClass(activeView === 'settings')}`}
                >
                  <Settings
                    className={`w-5 h-5 shrink-0 ${activeView === 'settings' ? 'text-primary' : ''}`}
                    aria-hidden="true"
                  />
                  {!sidebarCollapsed && <span className="truncate">Settings</span>}
                </button>
              </li>
            </ul>
          </div>
        </nav>

        {/* Sidebar Footer: Institution Status */}
        <div className="p-4 border-t border-chrome-active">
          {sidebarCollapsed ? (
            <div className="flex justify-center" title={`${institution.name} · Verified`}>
              <ShieldCheck className="w-5 h-5 text-success" aria-label="Verified Institution" />
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-medium text-chrome-muted">Institution</p>
                <p className="font-mono text-xs font-medium text-on-chrome truncate">
                  {institution.name}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-success-tint text-on-success-tint text-xs font-medium whitespace-nowrap shrink-0">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Verified</span>
              </span>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}