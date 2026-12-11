'use client';

import React, { useState } from 'react';
import {
  Calendar,
  PlusCircle,
  BookOpen,
  Users,
  IdCard,
  ShieldCheck,
  UserPlus,
  FileBarChart,
  Settings,
  GraduationCap,
  Trophy,
  ClipboardCheck,
} from 'lucide-react';
import { LANGUAGE_LABELS } from '@/constants/initialData';
import { useInstitution } from '@/store/InstitutionContext';

export function AcademicDashboard() {
  const {
    modules,
    learners,
    educators,
    language,
    switchView,
    setIsCreateClassModalOpen,
    showToast,
  } = useInstitution();

  const [donutPeriod, setDonutPeriod] = useState<'current' | 'term1'>('current');
  const [progressDept, setProgressDept] = useState<'all' | 'natural' | 'math'>('all');

  const labels = LANGUAGE_LABELS[language] ?? LANGUAGE_LABELS.en;

  const donutSegments =
    donutPeriod === 'current'
      ? { excellent: 203, good: 136, average: 90, support: 23 }
      : { excellent: 180, good: 152, average: 96, support: 24 };

  const linePaths =
    progressDept === 'all'
      ? {
          attendance:
            'M52,88 C96,105 110,105 140,105 C184,71 198,71 228,71 C272,54 286,54 316,54 C360,79 374,79 404,79 C448,62 462,62 492,62',
          assignments:
            'M52,147 C96,122 110,122 140,122 C184,88 198,88 228,88 C272,130 286,130 316,130 C360,71 374,71 404,71 C448,96 462,96 492,96',
        }
      : progressDept === 'natural'
        ? {
            attendance:
              'M52,78 C96,88 110,88 140,88 C184,60 198,60 228,60 C272,48 286,48 316,48 C360,62 374,62 404,62 C448,45 462,45 492,45',
            assignments:
              'M52,126 C96,105 110,105 140,105 C184,76 198,76 228,76 C272,98 286,98 316,98 C360,64 374,64 404,64 C448,74 462,74 492,74',
          }
        : {
            attendance:
              'M52,96 C96,90 110,90 140,90 C184,82 198,82 228,82 C272,68 286,68 316,68 C360,56 374,56 404,56 C448,50 462,50 492,50',
            assignments:
              'M52,138 C96,130 110,130 140,130 C184,96 198,96 228,96 C272,110 286,110 316,110 C360,82 374,82 404,82 C448,68 462,68 492,68',
          };

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-9 font-bold tracking-tight text-light-on-surface">
            {labels.academicTitle}
          </h1>
          <p className="text-base text-light-on-surface-secondary">
            Comprehensive overview of modules, learner progress, and academic performance metrics.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => switchView('classes', 'Classes & Structure')}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded border border-light-border-strong bg-light-surface text-light-on-surface text-sm font-semibold hover:bg-light-surface-subtle whitespace-nowrap"
          >
            <Calendar className="w-4 h-4" aria-hidden="true" />
            <span>Academic Calendar</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsCreateClassModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover hover:text-on-primary-hover whitespace-nowrap"
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            <span>New Semester Class</span>
          </button>
        </div>
      </section>

      {/* 4-Card Centered KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <article className="bg-light-surface border border-light-border rounded-xl p-6 flex flex-col items-center text-center gap-1">
          <span className="w-12 h-12 rounded-full bg-success-tint text-on-success-tint flex items-center justify-center mb-1">
            <BookOpen className="w-5 h-5" aria-hidden="true" />
          </span>
          <p className="text-[28px] leading-9 font-bold text-success-solid tabular-nums">
            {135 + modules.length}
          </p>
          <p className="text-sm font-semibold text-light-on-surface">Active Modules</p>
          <p className="text-xs text-light-on-surface-muted">
            <span className="text-success-solid font-semibold">↑ +8</span> new this semester
          </p>
        </article>

        <article className="bg-light-surface border border-light-border rounded-xl p-6 flex flex-col items-center text-center gap-1">
          <span className="w-12 h-12 rounded-full bg-indigo-tint text-on-indigo-tint flex items-center justify-center mb-1">
            <Users className="w-5 h-5" aria-hidden="true" />
          </span>
          <p className="text-[28px] leading-9 font-bold text-primary-hover tabular-nums">
            {(2832 + learners.length).toLocaleString()}
          </p>
          <p className="text-sm font-semibold text-light-on-surface">Enrolled Learners</p>
          <p className="text-xs text-light-on-surface-muted">
            <span className="text-success-solid font-semibold">↑ +412</span> since last month
          </p>
        </article>

        <article className="bg-light-surface border border-light-border rounded-xl p-6 flex flex-col items-center text-center gap-1">
          <span className="w-12 h-12 rounded-full bg-warning-tint text-on-warning-tint flex items-center justify-center mb-1">
            <IdCard className="w-5 h-5" aria-hidden="true" />
          </span>
          <p className="text-[28px] leading-9 font-bold text-on-warning-tint tabular-nums">
            {64 + educators.length}
          </p>
          <p className="text-sm font-semibold text-light-on-surface">Educators</p>
          <p className="text-xs text-light-on-surface-muted">
            <span className="text-success-solid font-semibold">↑ +3</span> new hires
          </p>
        </article>

        <article className="bg-light-surface border border-light-border rounded-xl p-6 flex flex-col items-center text-center gap-1">
          <span className="w-12 h-12 rounded-full bg-primary-tint text-on-primary-tint flex items-center justify-center mb-1">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </span>
          <p className="text-[28px] leading-9 font-bold text-primary-hover tabular-nums">94%</p>
          <p className="text-sm font-semibold text-light-on-surface">Completion Rate</p>
          <p className="text-xs text-light-on-surface-muted">
            <span className="text-success-solid font-semibold">↑ +3.2%</span> average improvement
          </p>
        </article>
      </section>

      {/* 2-Column Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Module Performance Donut */}
        <article className="bg-light-surface border border-light-border rounded-xl p-6 flex flex-col gap-4">
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-light-on-surface">Module Performance</h2>
            <select
              aria-label="Module performance period"
              value={donutPeriod}
              onChange={(e) => {
                setDonutPeriod(e.target.value as 'current' | 'term1');
                showToast('Updated module performance view', 'info');
              }}
              className="h-9 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <option value="current">Current Semester</option>
              <option value="term1">Term 1 2026</option>
            </select>
          </header>

          <div className="flex flex-col items-center justify-center py-3">
            <svg
              viewBox="0 0 220 220"
              className="w-56 h-56"
              role="img"
              aria-label="Module performance distribution donut chart"
            >
              <circle cx="110" cy="110" r="72" fill="none" stroke="#E2E8F0" strokeWidth="34" />
              <circle
                cx="110"
                cy="110"
                r="72"
                fill="none"
                stroke="#059669"
                strokeWidth="34"
                strokeDasharray={`${donutSegments.excellent} 452`}
                strokeDashoffset="0"
                transform="rotate(-90 110 110)"
              />
              <circle
                cx="110"
                cy="110"
                r="72"
                fill="none"
                stroke="#4F46E5"
                strokeWidth="34"
                strokeDasharray={`${donutSegments.good} 452`}
                strokeDashoffset={-donutSegments.excellent}
                transform="rotate(-90 110 110)"
              />
              <circle
                cx="110"
                cy="110"
                r="72"
                fill="none"
                stroke="#D97706"
                strokeWidth="34"
                strokeDasharray={`${donutSegments.average} 452`}
                strokeDashoffset={-(donutSegments.excellent + donutSegments.good)}
                transform="rotate(-90 110 110)"
              />
              <circle
                cx="110"
                cy="110"
                r="72"
                fill="none"
                stroke="#DC2626"
                strokeWidth="34"
                strokeDasharray={`${donutSegments.support} 452`}
                strokeDashoffset={
                  -(donutSegments.excellent + donutSegments.good + donutSegments.average)
                }
                transform="rotate(-90 110 110)"
              />
            </svg>
            <div className="flex flex-wrap items-center justify-center gap-4 mt-3 text-xs text-light-on-surface-secondary">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-success" />
                Excellent (90%+)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-accent" />
                Good (80-89%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-warning" />
                Average (70-79%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-error" />
                Needs Support (&lt;70%)
              </span>
            </div>
          </div>
        </article>

        {/* Learner Progress Dual Line Chart */}
        <article className="bg-light-surface border border-light-border rounded-xl p-6 flex flex-col gap-4">
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-light-on-surface">Learner Progress</h2>
            <select
              aria-label="Filter learner progress by department"
              value={progressDept}
              onChange={(e) => {
                setProgressDept(e.target.value as 'all' | 'natural' | 'math');
                showToast('Filtered learner progress', 'info');
              }}
              className="h-9 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <option value="all">All Departments</option>
              <option value="natural">Natural Science</option>
              <option value="math">Mathematics</option>
            </select>
          </header>

          <div className="flex items-center justify-end gap-4 text-xs text-light-on-surface-secondary">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-2 border-2 border-success-solid inline-block" />
              Completed Assignments (%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-2 border-2 border-indigo-accent inline-block" />
              Class Attendance (%)
            </span>
          </div>

          <svg
            viewBox="0 0 520 220"
            className="w-full h-56"
            role="img"
            aria-label="Weekly learner assignment completion and attendance chart"
          >
            <g stroke="#E2E8F0" strokeWidth="1">
              <line x1="44" y1="20" x2="500" y2="20" />
              <line x1="44" y1="54" x2="500" y2="54" />
              <line x1="44" y1="88" x2="500" y2="88" />
              <line x1="44" y1="122" x2="500" y2="122" />
              <line x1="44" y1="156" x2="500" y2="156" />
              <line x1="44" y1="190" x2="500" y2="190" />
            </g>
            <g fill="#64748B" fontSize="11">
              <text x="8" y="24">100%</text>
              <text x="12" y="58">96%</text>
              <text x="12" y="92">92%</text>
              <text x="12" y="126">88%</text>
              <text x="12" y="160">84%</text>
              <text x="12" y="194">80%</text>
              <text x="44" y="210">Week 1</text>
              <text x="130" y="210">Week 2</text>
              <text x="218" y="210">Week 3</text>
              <text x="306" y="210">Week 4</text>
              <text x="394" y="210">Week 5</text>
              <text x="466" y="210">Week 6</text>
            </g>
            <path d={linePaths.attendance} fill="none" stroke="#4F46E5" strokeWidth="2.5" />
            <path d={linePaths.assignments} fill="none" stroke="#059669" strokeWidth="2.5" />
          </svg>
        </article>
      </section>

      {/* 3-Column Overview Row */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Department Overview */}
        <article className="bg-light-surface border border-light-border rounded-xl p-6 flex flex-col gap-4">
          <h2 className="text-lg font-semibold text-light-on-surface">Department Overview</h2>
          <div className="flex flex-col gap-3">
            <div>
              <div className="flex items-center justify-between text-sm mb-1">
                <span className="text-light-on-surface">Computer Science</span>
                <span className="font-semibold text-light-on-surface tabular-nums">34 modules</span>
              </div>
              <div className="h-2.5 rounded-full bg-light-border overflow-hidden">
                <div className="h-full rounded-full bg-primary" style={{ width: '45%' }} />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between text-sm mb-1">
                <span className="text-light-on-surface">Mathematics</span>
                <span className="font-semibold text-light-on-surface tabular-nums">28 modules</span>
              </div>
              <div className="h-2.5 rounded-full bg-light-border overflow-hidden">
                <div className="h-full rounded-full bg-success" style={{ width: '37%' }} />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between text-sm mb-1">
                <span className="text-light-on-surface">Biology</span>
                <span className="font-semibold text-light-on-surface tabular-nums">22 modules</span>
              </div>
              <div className="h-2.5 rounded-full bg-light-border overflow-hidden">
                <div className="h-full rounded-full bg-indigo-accent" style={{ width: '29%' }} />
              </div>
            </div>
          </div>
          <p className="text-sm text-light-on-surface-secondary pt-1">
            <strong className="text-light-on-surface">Total:</strong> 84 modules across 12
            departments
          </p>
        </article>

        {/* Academic Calendar */}
        <article className="bg-light-surface border border-light-border rounded-xl p-6 flex flex-col gap-4">
          <h2 className="text-lg font-semibold text-light-on-surface">Academic Calendar</h2>
          <ul className="flex flex-col gap-3">
            <li className="flex items-start gap-3">
              <span className="w-9 h-9 rounded-full bg-warning-tint text-on-warning-tint flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-light-on-surface">Term 2 Registration</p>
                <p className="text-xs text-light-on-surface-muted">Opens February 1st</p>
                <p className="text-xs text-on-warning-tint font-semibold">In 2 weeks</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="w-9 h-9 rounded-full bg-indigo-tint text-on-indigo-tint flex items-center justify-center shrink-0">
                <GraduationCap className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-light-on-surface">Midterm Assessments</p>
                <p className="text-xs text-light-on-surface-muted">March 15–22, 2026</p>
                <p className="text-xs text-primary-hover font-semibold">In 8 weeks</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="w-9 h-9 rounded-full bg-success-tint text-on-success-tint flex items-center justify-center shrink-0">
                <Trophy className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-light-on-surface">Graduation Ceremony</p>
                <p className="text-xs text-light-on-surface-muted">May 18, 2026</p>
                <p className="text-xs text-success-solid font-semibold">In 16 weeks</p>
              </div>
            </li>
          </ul>
        </article>

        {/* Quick Actions */}
        <article className="bg-light-surface border border-light-border rounded-xl p-6 flex flex-col gap-4">
          <h2 className="text-lg font-semibold text-light-on-surface">Quick Actions</h2>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => switchView('content-add', 'Create Module')}
              className="w-full min-h-10 px-3 rounded border border-primary-hover text-primary-hover text-sm font-semibold hover:bg-primary-tint/40 inline-flex items-center justify-center gap-1.5"
            >
              <PlusCircle className="w-4 h-4" aria-hidden="true" />
              <span>Create Module</span>
            </button>
            <button
              type="button"
              onClick={() => switchView('learners-add', 'Add Learner')}
              className="w-full min-h-10 px-3 rounded border border-success-solid text-success-solid text-sm font-semibold hover:bg-success-tint/40 inline-flex items-center justify-center gap-1.5"
            >
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              <span>Enroll Learner</span>
            </button>
            <button
              type="button"
              onClick={() => switchView('classes', 'Classes & Structure')}
              className="w-full min-h-10 px-3 rounded border border-indigo-accent text-on-indigo-tint text-sm font-semibold hover:bg-indigo-tint/40 inline-flex items-center justify-center gap-1.5"
            >
              <Calendar className="w-4 h-4" aria-hidden="true" />
              <span>Schedule Class</span>
            </button>
            <button
              type="button"
              onClick={() => switchView('analytics', 'Progress & Analytics')}
              className="w-full min-h-10 px-3 rounded border border-warning text-on-warning-tint text-sm font-semibold hover:bg-warning-tint/40 inline-flex items-center justify-center gap-1.5"
            >
              <FileBarChart className="w-4 h-4" aria-hidden="true" />
              <span>Progress Report</span>
            </button>
            <button
              type="button"
              onClick={() => switchView('settings', 'Settings')}
              className="w-full min-h-10 px-3 rounded border border-light-border-strong text-light-on-surface-secondary text-sm font-semibold hover:bg-light-surface-subtle inline-flex items-center justify-center gap-1.5"
            >
              <Settings className="w-4 h-4" aria-hidden="true" />
              <span>Settings</span>
            </button>
          </div>
        </article>
      </section>

      {/* 2-Column Activity & Top Performing Modules Row */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <article className="bg-light-surface border border-light-border rounded-xl p-6 flex flex-col gap-4">
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-light-on-surface">Recent Module Activity</h2>
            <button
              type="button"
              onClick={() => switchView('content-all', 'Content Catalogue')}
              className="min-h-9 px-3 rounded border border-primary-hover text-primary-hover text-sm font-semibold hover:bg-primary-tint/40"
            >
              View All
            </button>
          </header>
          <ul className="divide-y divide-light-border">
            <li className="py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-indigo-tint text-on-indigo-tint flex items-center justify-center shrink-0">
                  <PlusCircle className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-light-on-surface">New Module Created</p>
                  <p className="text-xs text-light-on-surface-muted">
                    Advanced Machine Learning · Tigist Haile - 2 hours ago
                  </p>
                </div>
              </div>
              <span className="px-2 py-1 rounded bg-primary text-on-primary text-xs font-medium">
                New
              </span>
            </li>
            <li className="py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-success-tint text-on-success-tint flex items-center justify-center shrink-0">
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-light-on-surface">Learner Enrollment</p>
                  <p className="text-xs text-light-on-surface-muted">
                    15 new learners in Data Structures · Prof. Samuel Girma - 4 hours ago
                  </p>
                </div>
              </div>
              <span className="px-2 py-1 rounded bg-success-tint text-on-success-tint text-xs font-medium tabular-nums">
                +15
              </span>
            </li>
            <li className="py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-warning-tint text-on-warning-tint flex items-center justify-center shrink-0">
                  <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-light-on-surface">Assessment Graded</p>
                  <p className="text-xs text-light-on-surface-muted">
                    Programming Assignment #3 · Sara Alemu - 6 hours ago
                  </p>
                </div>
              </div>
              <span className="px-2 py-1 rounded bg-warning-tint text-on-warning-tint text-xs font-medium tabular-nums">
                85% avg
              </span>
            </li>
          </ul>
        </article>

        <article className="bg-light-surface border border-light-border rounded-xl p-6 flex flex-col gap-4">
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-light-on-surface">
              Top Performing Modules
            </h2>
            <button
              type="button"
              onClick={() => switchView('analytics', 'Progress & Analytics')}
              className="min-h-9 px-3 rounded border border-primary-hover text-primary-hover text-sm font-semibold hover:bg-primary-tint/40"
            >
              View Report
            </button>
          </header>
          <ul className="divide-y divide-light-border">
            <li className="py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-full bg-success-tint text-on-success-tint text-sm font-semibold flex items-center justify-center shrink-0">
                  1
                </span>
                <div>
                  <p className="text-sm font-semibold text-light-on-surface">
                    Advanced Programming
                  </p>
                  <p className="text-xs text-light-on-surface-muted">Dr. Dawit Tesfaye</p>
                  <p className="text-xs text-success-solid font-medium">98% completion</p>
                </div>
              </div>
              <div className="text-end">
                <p className="text-sm font-semibold text-success-solid tabular-nums">45</p>
                <p className="text-xs text-light-on-surface-muted">enrolled</p>
              </div>
            </li>
            <li className="py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-full bg-indigo-tint text-on-indigo-tint text-sm font-semibold flex items-center justify-center shrink-0">
                  2
                </span>
                <div>
                  <p className="text-sm font-semibold text-light-on-surface">Data Structures</p>
                  <p className="text-xs text-light-on-surface-muted">Prof. Samuel Girma</p>
                  <p className="text-xs text-success-solid font-medium">96% completion</p>
                </div>
              </div>
              <div className="text-end">
                <p className="text-sm font-semibold text-primary-hover tabular-nums">38</p>
                <p className="text-xs text-light-on-surface-muted">enrolled</p>
              </div>
            </li>
            <li className="py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-full bg-warning-tint text-on-warning-tint text-sm font-semibold flex items-center justify-center shrink-0">
                  3
                </span>
                <div>
                  <p className="text-sm font-semibold text-light-on-surface">Machine Learning</p>
                  <p className="text-xs text-light-on-surface-muted">Tigist Haile</p>
                  <p className="text-xs text-success-solid font-medium">94% completion</p>
                </div>
              </div>
              <div className="text-end">
                <p className="text-sm font-semibold text-on-warning-tint tabular-nums">32</p>
                <p className="text-xs text-light-on-surface-muted">enrolled</p>
              </div>
            </li>
          </ul>
        </article>
      </section>
    </div>
  );
}
