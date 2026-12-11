'use client';

import React, { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Trophy,
  Pencil,
  Download,
  BookOpen,
  TrendingUp,
  Clock,
  Award,
  User,
  ClipboardCheck,
  CalendarCheck,
  Zap,
} from 'lucide-react';
import { useInstitution } from '@/store/InstitutionContext';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { downloadCsv, getInitials } from '@/utils/formatters';

type ProfileTab = 'overview' | 'courses' | 'grades' | 'attendance' | 'activities';

export function LearnerProfileView() {
  const {
    learners,
    selectedLearnerId,
    openEditLearner,
    switchView,
    showToast,
  } = useInstitution();

  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');
  const learner = learners.find((l) => l.id === selectedLearnerId) || learners[0];

  if (!learner) {
    return (
      <div className="bg-light-surface border border-light-border rounded-xl p-8 text-center">
        <p className="text-base font-semibold text-light-on-surface">No learner selected</p>
        <button
          type="button"
          onClick={() => switchView('learners-all', 'All Learners')}
          className="mt-4 min-h-[40px] px-4 rounded bg-primary text-on-primary text-sm font-semibold"
        >
          Back to All Learners
        </button>
      </div>
    );
  }

  const handleDownloadReport = () => {
    downloadCsv(
      `${learner.id}-academic-report.csv`,
      ['Field', 'Value'],
      [
        ['Full Name', learner.name],
        ['Learner ID', learner.id],
        ['Department', learner.programme],
        ['Grade', learner.grade],
        ['Status', learner.status],
        ['GPA', learner.gpa],
        ['Attendance', learner.attendance],
        ['Credits', learner.credits],
        ['Academic Advisor', learner.advisor],
      ]
    );
    showToast('Learner academic report exported', 'success');
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-9 font-bold tracking-tight text-light-on-surface">
            Learner Profile
          </h1>
          <p className="text-base text-light-on-surface-secondary">
            Academic standing, enrolled subjects, and verification details.
          </p>
        </div>
        <button
          type="button"
          onClick={() => switchView('learners-all', 'All Learners')}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded border border-light-border-strong bg-light-surface text-light-on-surface text-sm font-semibold hover:bg-light-surface-subtle self-start sm:self-auto whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Learners</span>
        </button>
      </section>

      {/* Profile Hero Card */}
      <section className="bg-light-surface border border-light-border rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-6">
          <span className="w-20 h-20 rounded-full bg-indigo-tint text-on-indigo-tint text-2xl font-bold flex items-center justify-center shrink-0">
            {getInitials(learner.name)}
          </span>
          <div className="flex flex-col gap-1">
            <h2 className="text-[22px] leading-[30px] font-semibold text-light-on-surface">
              {learner.name}
            </h2>
            <p className="text-base text-light-on-surface-secondary">
              {learner.programme} Department
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-light-on-surface-secondary">
              <span className="font-mono px-2 py-0.5 rounded bg-indigo-tint text-on-indigo-tint tabular-nums">
                #{learner.id}
              </span>
              <StatusBadge status={learner.status} size="sm" />
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                {learner.grade}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-on-warning-tint font-medium">
                <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                {learner.standing}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => openEditLearner(learner.id)}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded border border-primary-hover bg-light-surface text-primary-hover text-sm font-semibold hover:bg-primary-tint/40 whitespace-nowrap"
          >
            <Pencil className="w-4 h-4" aria-hidden="true" />
            <span>Edit Profile</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadReport}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded border border-light-border-strong bg-light-surface text-light-on-surface text-sm font-semibold hover:bg-light-surface-subtle whitespace-nowrap"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Download Report</span>
          </button>
        </div>
      </section>

      {/* 4-Card Learner KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <article className="bg-light-surface border border-light-border rounded-xl p-4 flex items-center gap-4">
          <span className="w-11 h-11 rounded-full bg-indigo-tint text-on-indigo-tint flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm text-light-on-surface-secondary">Enrolled Subjects</p>
            <p className="text-[22px] font-semibold text-light-on-surface tabular-nums">6</p>
          </div>
        </article>
        <article className="bg-light-surface border border-light-border rounded-xl p-4 flex items-center gap-4">
          <span className="w-11 h-11 rounded-full bg-success-tint text-on-success-tint flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm text-light-on-surface-secondary">GPA</p>
            <p className="text-[22px] font-semibold text-light-on-surface tabular-nums">
              {learner.gpa}
            </p>
          </div>
        </article>
        <article className="bg-light-surface border border-light-border rounded-xl p-4 flex items-center gap-4">
          <span className="w-11 h-11 rounded-full bg-warning-tint text-on-warning-tint flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm text-light-on-surface-secondary">Attendance</p>
            <p className="text-[22px] font-semibold text-light-on-surface tabular-nums">
              {learner.attendance}
            </p>
          </div>
        </article>
        <article className="bg-light-surface border border-light-border rounded-xl p-4 flex items-center gap-4">
          <span className="w-11 h-11 rounded-full bg-primary-tint text-on-primary-tint flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm text-light-on-surface-secondary">Credits Earned</p>
            <p className="text-[22px] font-semibold text-light-on-surface tabular-nums">
              {learner.credits}
            </p>
          </div>
        </article>
      </section>

      {/* Tabbed Learner Details */}
      <section className="bg-light-surface border border-light-border rounded-xl overflow-hidden">
        <div
          className="flex items-center gap-1 px-6 pt-2 border-b border-light-border overflow-x-auto"
          role="tablist"
        >
          {(
            [
              { id: 'overview', label: 'Overview', Icon: User },
              { id: 'courses', label: 'Courses', Icon: BookOpen },
              { id: 'grades', label: 'Grades', Icon: ClipboardCheck },
              { id: 'attendance', label: 'Attendance', Icon: CalendarCheck },
              { id: 'activities', label: 'Activities', Icon: Zap },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2.5 border-b-2 text-sm font-semibold whitespace-nowrap ${
                activeTab === id
                  ? 'border-primary text-light-on-surface'
                  : 'border-transparent text-primary-hover hover:text-light-on-surface'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {activeTab === 'overview' && (
          <div className="p-6 flex flex-col gap-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div>
                <h3 className="text-lg font-semibold text-light-on-surface mb-3">
                  Personal Information
                </h3>
                <dl className="flex flex-col gap-2 text-base">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 py-1">
                    <dt className="text-light-on-surface-secondary">Full Name:</dt>
                    <dd className="sm:col-span-2 text-light-on-surface">{learner.name}</dd>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 py-1">
                    <dt className="text-light-on-surface-secondary">Learner ID:</dt>
                    <dd className="sm:col-span-2 font-mono text-sm text-light-on-surface tabular-nums">
                      {learner.id}
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 py-1">
                    <dt className="text-light-on-surface-secondary">Date of Birth:</dt>
                    <dd className="sm:col-span-2 text-light-on-surface tabular-nums">
                      {learner.dob}
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 py-1">
                    <dt className="text-light-on-surface-secondary">Gender:</dt>
                    <dd className="sm:col-span-2 text-light-on-surface">{learner.gender}</dd>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 py-1">
                    <dt className="text-light-on-surface-secondary">Email:</dt>
                    <dd className="sm:col-span-2">
                      <a
                        href={`mailto:${learner.email}`}
                        className="text-primary-hover hover:underline"
                      >
                        {learner.email}
                      </a>
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 py-1">
                    <dt className="text-light-on-surface-secondary">Phone:</dt>
                    <dd className="sm:col-span-2 text-light-on-surface tabular-nums">
                      {learner.phone}
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 py-1">
                    <dt className="text-light-on-surface-secondary">Address:</dt>
                    <dd className="sm:col-span-2 text-light-on-surface">{learner.address}</dd>
                  </div>
                </dl>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-light-on-surface mb-3">
                  Academic Information
                </h3>
                <dl className="flex flex-col gap-2 text-base">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 py-1">
                    <dt className="text-light-on-surface-secondary">Department:</dt>
                    <dd className="sm:col-span-2 text-light-on-surface">{learner.programme}</dd>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 py-1">
                    <dt className="text-light-on-surface-secondary">Program:</dt>
                    <dd className="sm:col-span-2 text-light-on-surface">
                      Preparatory {learner.programme} Track
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 py-1">
                    <dt className="text-light-on-surface-secondary">Year / Grade:</dt>
                    <dd className="sm:col-span-2 text-light-on-surface">{learner.grade}</dd>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 py-1">
                    <dt className="text-light-on-surface-secondary">Enrollment Date:</dt>
                    <dd className="sm:col-span-2 text-light-on-surface">
                      {learner.enrollmentDate}
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 py-1">
                    <dt className="text-light-on-surface-secondary">Expected Graduation:</dt>
                    <dd className="sm:col-span-2 text-light-on-surface">
                      {learner.expectedGraduation}
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 py-1">
                    <dt className="text-light-on-surface-secondary">Academic Advisor:</dt>
                    <dd className="sm:col-span-2 text-light-on-surface">{learner.advisor}</dd>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 py-1 items-center">
                    <dt className="text-light-on-surface-secondary">Status:</dt>
                    <dd className="sm:col-span-2">
                      <StatusBadge status={learner.status} size="sm" />
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            <div className="pt-6 border-t border-light-border">
              <h3 className="text-lg font-semibold text-light-on-surface mb-3">
                Emergency Contact
              </h3>
              <dl className="grid grid-cols-1 lg:grid-cols-2 gap-2 text-base">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 py-1">
                  <dt className="text-light-on-surface-secondary">Contact Name:</dt>
                  <dd className="sm:col-span-2 text-light-on-surface">{learner.emergencyName}</dd>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 py-1">
                  <dt className="text-light-on-surface-secondary">Contact Phone:</dt>
                  <dd className="sm:col-span-2 text-light-on-surface tabular-nums">
                    {learner.emergencyPhone}
                  </dd>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 py-1">
                  <dt className="text-light-on-surface-secondary">Contact Email:</dt>
                  <dd className="sm:col-span-2 text-light-on-surface">{learner.emergencyEmail}</dd>
                </div>
              </dl>
            </div>
          </div>
        )}

        {activeTab === 'courses' && (
          <div className="p-6 overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-light-border-strong text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">
                  <th className="py-2 px-4 text-start">Subject</th>
                  <th className="py-2 px-4 text-start">Educator</th>
                  <th className="py-2 px-4 text-start">Progress</th>
                  <th className="py-2 px-4 text-start">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-border text-sm">
                <tr>
                  <td className="py-3 px-4 font-semibold text-light-on-surface">
                    Physics · Optics &amp; Waves
                  </td>
                  <td className="py-3 px-4 text-light-on-surface-secondary">Dr. Dawit Tesfaye</td>
                  <td className="py-3 px-4 tabular-nums">92%</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-full bg-success-tint text-on-success-tint text-xs font-medium">
                      On Track
                    </span>
                  </td>
                </tr>
                <tr className="bg-light-surface-subtle">
                  <td className="py-3 px-4 font-semibold text-light-on-surface">
                    Mathematics · Calculus
                  </td>
                  <td className="py-3 px-4 text-light-on-surface-secondary">Prof. Samuel Girma</td>
                  <td className="py-3 px-4 tabular-nums">88%</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-full bg-success-tint text-on-success-tint text-xs font-medium">
                      On Track
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-semibold text-light-on-surface">
                    Chemistry · Organic Reactions
                  </td>
                  <td className="py-3 px-4 text-light-on-surface-secondary">Sara Alemu</td>
                  <td className="py-3 px-4 tabular-nums">84%</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-full bg-success-tint text-on-success-tint text-xs font-medium">
                      On Track
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'grades' && (
          <div className="p-6 overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-light-border-strong text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">
                  <th className="py-2 px-4 text-start">Assessment</th>
                  <th className="py-2 px-4 text-start">Subject</th>
                  <th className="py-2 px-4 text-start">Score</th>
                  <th className="py-2 px-4 text-start">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-border text-sm">
                <tr>
                  <td className="py-3 px-4 font-semibold text-light-on-surface">Midterm Exam</td>
                  <td className="py-3 px-4 text-light-on-surface-secondary">Physics</td>
                  <td className="py-3 px-4 tabular-nums">94 / 100</td>
                  <td className="py-3 px-4 font-semibold text-success-solid">A</td>
                </tr>
                <tr className="bg-light-surface-subtle">
                  <td className="py-3 px-4 font-semibold text-light-on-surface">Term Project</td>
                  <td className="py-3 px-4 text-light-on-surface-secondary">Mathematics</td>
                  <td className="py-3 px-4 tabular-nums">91 / 100</td>
                  <td className="py-3 px-4 font-semibold text-success-solid">A</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-semibold text-light-on-surface">Lab Assessment</td>
                  <td className="py-3 px-4 text-light-on-surface-secondary">Chemistry</td>
                  <td className="py-3 px-4 tabular-nums">86 / 100</td>
                  <td className="py-3 px-4 font-semibold text-primary-hover">B+</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'attendance' && (
          <div className="p-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded border border-light-border bg-light-surface-subtle">
              <p className="text-xs text-light-on-surface-muted">Present Days</p>
              <p className="text-[22px] font-semibold text-success-solid tabular-nums">110 / 120</p>
            </div>
            <div className="p-4 rounded border border-light-border bg-light-surface-subtle">
              <p className="text-xs text-light-on-surface-muted">Excused Absences</p>
              <p className="text-[22px] font-semibold text-light-on-surface tabular-nums">7</p>
            </div>
            <div className="p-4 rounded border border-light-border bg-light-surface-subtle">
              <p className="text-xs text-light-on-surface-muted">Unexcused Absences</p>
              <p className="text-[22px] font-semibold text-on-warning-tint tabular-nums">3</p>
            </div>
          </div>
        )}

        {activeTab === 'activities' && (
          <div className="p-6">
            <ul className="divide-y divide-light-border text-sm">
              <li className="py-2.5 flex items-center justify-between gap-4">
                <span className="text-light-on-surface">
                  Completed Physics Module 4 Quiz (94%)
                </span>
                <span className="text-xs text-light-on-surface-muted">2 days ago</span>
              </li>
              <li className="py-2.5 flex items-center justify-between gap-4">
                <span className="text-light-on-surface">Submitted Calculus Problem Set #6</span>
                <span className="text-xs text-light-on-surface-muted">5 days ago</span>
              </li>
              <li className="py-2.5 flex items-center justify-between gap-4">
                <span className="text-light-on-surface">Guardian Verification Approved</span>
                <span className="text-xs text-light-on-surface-muted">Sep 2026</span>
              </li>
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
