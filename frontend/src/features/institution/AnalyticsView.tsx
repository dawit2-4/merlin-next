'use client';

import React, { useState } from 'react';
import { Award, Download, TrendingUp, Users } from 'lucide-react';
import { useInstitution } from '@/store/InstitutionContext';
import { downloadCsv } from '@/utils/formatters';

interface SubjectPerformance {
  subject: string;
  departmentHead: string;
  learners: number;
  completion: number;
  avgScore: number;
  attendance: number;
}

const SUBJECT_PERFORMANCE: SubjectPerformance[] = [
  { subject: 'Physics', departmentHead: 'Dr. Dawit Tesfaye', learners: 412, completion: 91, avgScore: 86.4, attendance: 95 },
  { subject: 'Mathematics', departmentHead: 'Prof. Samuel Girma', learners: 486, completion: 94, avgScore: 88.2, attendance: 96 },
  { subject: 'Chemistry', departmentHead: 'Sara Alemu', learners: 378, completion: 87, avgScore: 83.1, attendance: 93 },
  { subject: 'Computer Science', departmentHead: 'Tigist Haile', learners: 295, completion: 92, avgScore: 89.7, attendance: 97 },
  { subject: 'Biology', departmentHead: 'Dr. Meron Bekele', learners: 354, completion: 84, avgScore: 81.9, attendance: 92 },
  { subject: 'Languages & Civics', departmentHead: 'Prof. Hiwot Tadesse', learners: 510, completion: 95, avgScore: 90.5, attendance: 96 },
];

const GRADE_COMPLETION = [
  { grade: 'Grade 12', cohorts: 6, completion: 91, examReadiness: 94, color: 'bg-success' },
  { grade: 'Grade 11', cohorts: 6, completion: 86, examReadiness: 88, color: 'bg-indigo-accent' },
  { grade: 'Grade 10', cohorts: 7, completion: 83, examReadiness: 85, color: 'bg-primary' },
  { grade: 'Grade 9', cohorts: 7, completion: 89, examReadiness: 90, color: 'bg-success' },
];

export function AnalyticsView() {
  const { institution, learners, modules, showToast } = useInstitution();
  const [termFilter, setTermFilter] = useState(institution.currentTerm);

  const handleExportAnalytics = () => {
    downloadCsv(
      'adadinext-progress-analytics.csv',
      ['Subject', 'Department Head', 'Enrolled Learners', 'Completion (%)', 'Avg Score (%)', 'Attendance (%)'],
      SUBJECT_PERFORMANCE.map((row) => [
        row.subject,
        row.departmentHead,
        row.learners,
        row.completion,
        row.avgScore,
        row.attendance,
      ])
    );
    showToast(`Analytics snapshot exported for ${termFilter}.`, 'success');
  };

  const verifiedCount = learners.filter((l) => l.status === 'Verified').length;
  const publishedCount = modules.filter((m) => m.status === 'Active' || m.status === 'Published').length;

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-9 font-bold tracking-tight text-light-on-surface">
            Progress &amp; Analytics
          </h1>
          <p className="text-base text-light-on-surface-secondary">
            Cohort completion, subject mastery, and attendance telemetry across Grades 9–12.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={termFilter}
            onChange={(e) => setTermFilter(e.target.value)}
            aria-label="Select term"
            className="h-[44px] px-3 rounded bg-light-surface border border-light-border-strong text-sm font-semibold text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="Term 1 2026">Term 1 2026</option>
            <option value="Term 2 2026">Term 2 2026</option>
          </select>
          <button
            type="button"
            onClick={handleExportAnalytics}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover hover:text-on-primary-hover whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export Analytics CSV</span>
          </button>
        </div>
      </section>

      {/* Top KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <article className="bg-light-surface border border-light-border rounded-xl p-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">
              Overall Mastery Rate
            </p>
            <p className="text-2xl font-bold text-light-on-surface tabular-nums mt-1">88.8%</p>
            <p className="text-xs text-success font-medium mt-0.5">+4.2% vs Term 1</p>
          </div>
          <span className="w-10 h-10 rounded-lg bg-success-tint text-on-success-tint flex items-center justify-center">
            <TrendingUp className="w-5 h-5" aria-hidden="true" />
          </span>
        </article>

        <article className="bg-light-surface border border-light-border rounded-xl p-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">
              Verified Roster Sample
            </p>
            <p className="text-2xl font-bold text-light-on-surface tabular-nums mt-1">
              {verifiedCount} / {learners.length}
            </p>
            <p className="text-xs text-light-on-surface-secondary mt-0.5">Active learner records</p>
          </div>
          <span className="w-10 h-10 rounded-lg bg-indigo-tint text-on-indigo-tint flex items-center justify-center">
            <Users className="w-5 h-5" aria-hidden="true" />
          </span>
        </article>

        <article className="bg-light-surface border border-light-border rounded-xl p-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">
              Live Modules
            </p>
            <p className="text-2xl font-bold text-light-on-surface tabular-nums mt-1">
              {publishedCount}
            </p>
            <p className="text-xs text-light-on-surface-secondary mt-0.5">Approved &amp; active</p>
          </div>
          <span className="w-10 h-10 rounded-lg bg-primary-tint text-on-primary-tint flex items-center justify-center">
            <Award className="w-5 h-5" aria-hidden="true" />
          </span>
        </article>
      </section>

      {/* Grade-Level Completion Bars */}
      <section className="bg-light-surface border border-light-border rounded-xl p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-light-on-surface">
              Grade-Level Completion &amp; Readiness
            </h2>
            <p className="text-sm text-light-on-surface-secondary">
              Curriculum progress across all four secondary grade cohorts ({termFilter}).
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {GRADE_COMPLETION.map((item) => (
            <div
              key={item.grade}
              className="p-4 rounded-lg bg-light-surface-subtle border border-light-border flex flex-col gap-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-light-on-surface">{item.grade}</span>
                <span className="text-xs text-light-on-surface-secondary tabular-nums">
                  {item.cohorts} sections · Exam Readiness {item.examReadiness}%
                </span>
              </div>
              <div className="w-full h-2.5 bg-light-border rounded-full overflow-hidden">
                <div
                  className={`h-full ${item.color} rounded-full`}
                  style={{ width: `${item.completion}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-light-on-surface-muted tabular-nums">
                <span>Module Completion</span>
                <span className="font-semibold text-light-on-surface">{item.completion}%</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Subject-Level Performance Table */}
      <section className="bg-light-surface border border-light-border rounded-xl overflow-hidden">
        <div className="p-4 border-b border-light-border">
          <h2 className="text-lg font-bold text-light-on-surface">Subject-Level Performance</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead className="bg-chrome text-on-chrome">
              <tr>
                <th scope="col" className="py-3 px-4 text-start text-sm font-semibold">
                  Subject
                </th>
                <th scope="col" className="py-3 px-4 text-start text-sm font-semibold">
                  Department Lead
                </th>
                <th scope="col" className="py-3 px-4 text-end text-sm font-semibold">
                  Learners
                </th>
                <th scope="col" className="py-3 px-4 text-end text-sm font-semibold">
                  Completion
                </th>
                <th scope="col" className="py-3 px-4 text-end text-sm font-semibold">
                  Avg. Score
                </th>
                <th scope="col" className="py-3 px-4 text-end text-sm font-semibold">
                  Attendance
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-border">
              {SUBJECT_PERFORMANCE.map((row, idx) => (
                <tr
                  key={row.subject}
                  className={idx % 2 === 0 ? 'bg-light-surface' : 'bg-light-surface-subtle'}
                >
                  <td className="py-3 px-4 text-sm font-semibold text-light-on-surface">
                    {row.subject}
                  </td>
                  <td className="py-3 px-4 text-sm text-light-on-surface-secondary">
                    {row.departmentHead}
                  </td>
                  <td className="py-3 px-4 text-sm text-light-on-surface text-end tabular-nums">
                    {row.learners}
                  </td>
                  <td className="py-3 px-4 text-sm font-semibold text-success text-end tabular-nums">
                    {row.completion}%
                  </td>
                  <td className="py-3 px-4 text-sm font-semibold text-light-on-surface text-end tabular-nums">
                    {row.avgScore}%
                  </td>
                  <td className="py-3 px-4 text-sm text-light-on-surface-secondary text-end tabular-nums">
                    {row.attendance}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
