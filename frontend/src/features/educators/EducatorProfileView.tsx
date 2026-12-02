'use client';

import React, { useState } from 'react';
import {
  ArrowLeft,
  Pencil,
  Mail,
  Phone,
  Calendar,
  MapPin,
  Clock,
  Globe,
  Info,
  BookOpen,
  FileText,
  TrendingUp,
} from 'lucide-react';
import { useInstitution } from '@/store/InstitutionContext';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { getInitials } from '@/utils/formatters';

type EducatorTab = 'overview' | 'courses' | 'research' | 'performance' | 'activity';

export function EducatorProfileView() {
  const {
    educators,
    selectedEducatorId,
    openEditEducator,
    switchView,
    showToast,
  } = useInstitution();

  const [activeTab, setActiveTab] = useState<EducatorTab>('overview');
  const edu = educators.find((e) => e.id === selectedEducatorId) || educators[0];

  if (!edu) {
    return (
      <div className="bg-light-surface border border-light-border rounded-xl p-8 text-center">
        <p className="text-base font-semibold text-light-on-surface">No educator selected</p>
        <button
          type="button"
          onClick={() => switchView('educators-all', 'All Educators')}
          className="mt-4 min-h-[40px] px-4 rounded bg-primary text-on-primary text-sm font-semibold"
        >
          Back to All Educators
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-9 font-bold tracking-tight text-light-on-surface">
            Educator Profile
          </h1>
          <p className="text-base text-light-on-surface-secondary">
            Comprehensive faculty member information and performance overview.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openEditEducator(edu.id)}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover hover:text-on-primary-hover whitespace-nowrap"
          >
            <Pencil className="w-4 h-4" aria-hidden="true" />
            <span>Edit Profile</span>
          </button>
          <button
            type="button"
            onClick={() => switchView('educators-all', 'All Educators')}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded border border-light-border-strong bg-light-surface text-light-on-surface text-sm font-semibold hover:bg-light-surface-subtle whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Educators</span>
          </button>
        </div>
      </section>

      {/* Hero Card */}
      <section className="bg-light-surface border border-light-border rounded-xl p-6 flex flex-col gap-6">
        <div className="flex flex-col items-center text-center gap-1">
          <span
            className={`w-20 h-20 rounded-full ${edu.avatarBg} text-2xl font-bold flex items-center justify-center`}
          >
            {getInitials(edu.name)}
          </span>
          <div className="mt-2">
            <StatusBadge status={edu.status} />
          </div>
          <p className="text-xs text-light-on-surface-muted mt-1">Last seen: Today at 9:30 AM</p>
        </div>

        <div>
          <h2 className="text-[22px] leading-[30px] font-semibold text-light-on-surface">
            {edu.name}
          </h2>
          <p className="text-base text-light-on-surface-secondary mb-3">
            {edu.position || 'Senior Educator'} of {edu.dept}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-light-on-surface-secondary">
            <div>
              <strong className="text-light-on-surface">Employee ID:</strong>{' '}
              <span className="font-mono tabular-nums">{edu.id}</span>
            </div>
            <div>
              <strong className="text-light-on-surface">Office:</strong>{' '}
              <span>{edu.office || 'Room 301, Science Building'}</span>
            </div>
            <div>
              <strong className="text-light-on-surface">Department:</strong>{' '}
              <span>{edu.dept}</span>
            </div>
            <div>
              <strong className="text-light-on-surface">Joining Date:</strong>{' '}
              <span>{edu.joiningDate || 'August 15, 2018'}</span>
            </div>
            <div>
              <strong className="text-light-on-surface">Email:</strong> <span>{edu.email}</span>
            </div>
            <div>
              <strong className="text-light-on-surface">Experience:</strong>{' '}
              <span>{edu.experience || '12'} years</span>
            </div>
            <div>
              <strong className="text-light-on-surface">Phone:</strong>{' '}
              <span className="tabular-nums">{edu.phone || '+251 91 222 3344'}</span>
            </div>
            <div>
              <strong className="text-light-on-surface">Employment:</strong>{' '}
              <span>{edu.type}</span>
            </div>
            <div>
              <strong className="text-light-on-surface">Office Hours:</strong>{' '}
              <span>{edu.officeHours || 'Mon–Wed 2–4 PM, Fri 10–12 PM'}</span>
            </div>
            <div>
              <strong className="text-light-on-surface">Qualification:</strong>{' '}
              <span>{edu.degree}</span>
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 pt-4">
            <a
              href={`mailto:${edu.email}`}
              aria-label="Email Educator"
              className="w-10 h-10 rounded border border-light-border-strong bg-light-surface text-primary-hover flex items-center justify-center hover:bg-primary-tint/40"
            >
              <Mail className="w-4 h-4" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() =>
                showToast(`Office phone: ${edu.phone || '+251 91 222 3344'}`, 'info')
              }
              aria-label="Call Educator"
              className="w-10 h-10 rounded border border-light-border-strong bg-light-surface text-light-on-surface flex items-center justify-center hover:bg-light-surface-subtle"
            >
              <Phone className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() =>
                showToast(
                  `Office Hours: ${edu.officeHours || 'Mon–Wed 2–4 PM'}`,
                  'info'
                )
              }
              aria-label="Schedule Meeting"
              className="w-10 h-10 rounded border border-light-border-strong bg-light-surface text-indigo-accent flex items-center justify-center hover:bg-indigo-tint/40"
            >
              <Calendar className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 pt-4 border-t border-light-border text-center">
          <div>
            <p className="text-[22px] font-semibold text-primary-hover tabular-nums">
              {edu.courses}
            </p>
            <p className="text-sm text-light-on-surface-secondary">Courses</p>
          </div>
          <div className="border-s border-e border-light-border">
            <p className="text-[22px] font-semibold text-success-solid tabular-nums">184</p>
            <p className="text-sm text-light-on-surface-secondary">Learners</p>
          </div>
          <div>
            <p className="text-[22px] font-semibold text-indigo-accent tabular-nums">14</p>
            <p className="text-sm text-light-on-surface-secondary">Published Modules</p>
          </div>
        </div>
      </section>

      {/* 5-Tab Details Card */}
      <section className="bg-light-surface border border-light-border rounded-xl overflow-hidden">
        <div
          className="flex items-center gap-1 px-6 pt-2 border-b border-light-border overflow-x-auto"
          role="tablist"
        >
          {(
            [
              { id: 'overview', label: 'Overview', Icon: Info },
              { id: 'courses', label: 'Courses', Icon: BookOpen },
              { id: 'research', label: 'Research', Icon: FileText },
              { id: 'performance', label: 'Performance', Icon: TrendingUp },
              { id: 'activity', label: 'Activity', Icon: Clock },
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
          <div className="p-6 flex flex-col gap-6">
            <div>
              <h3 className="text-lg font-semibold text-light-on-surface mb-2">Biography</h3>
              <p className="text-base text-light-on-surface-secondary leading-relaxed">
                {edu.bio ||
                  `${edu.name} is a dedicated ${edu.dept} educator and curriculum author at Addis Ababa Science & Technology Academy.`}
              </p>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-light-on-surface mb-3">
                Educational Background
              </h3>
              <div className="flex flex-col gap-3">
                <div>
                  <p className="text-sm font-semibold text-light-on-surface">
                    {edu.degree} in {edu.specialization || edu.dept}
                  </p>
                  <p className="text-sm text-light-on-surface-secondary">
                    {edu.university || 'Addis Ababa University'} · {edu.gradYear || '2015'}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-light-on-surface mb-2">
                Research &amp; Teaching Interests
              </h3>
              <div className="flex flex-wrap gap-2 text-sm text-light-on-surface-secondary">
                {(
                  edu.researchInterests ||
                  `Curriculum Design, ${edu.dept} Pedagogy, Formative Assessment`
                )
                  .split(',')
                  .map((interest) => interest.trim())
                  .filter(Boolean)
                  .map((interest, i, arr) => (
                    <React.Fragment key={interest}>
                      <span>{interest}</span>
                      {i < arr.length - 1 && <span aria-hidden="true">·</span>}
                    </React.Fragment>
                  ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <article className="bg-light-surface-subtle border border-light-border rounded-xl p-6">
                <h3 className="text-lg font-semibold text-light-on-surface mb-4">Quick Stats</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-light-on-surface-muted">Experience</p>
                    <p className="text-lg font-semibold text-light-on-surface tabular-nums">
                      {edu.experience || '12'} years
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-light-on-surface-muted">Published Modules</p>
                    <p className="text-lg font-semibold text-light-on-surface tabular-nums">
                      14 modules
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-light-on-surface-muted">Active Learners</p>
                    <p className="text-lg font-semibold text-light-on-surface tabular-nums">184</p>
                  </div>
                  <div>
                    <p className="text-xs text-light-on-surface-muted">Avg. Completion</p>
                    <p className="text-lg font-semibold text-success-solid tabular-nums">91%</p>
                  </div>
                </div>
              </article>

              <article className="bg-light-surface-subtle border border-light-border rounded-xl p-6">
                <h3 className="text-lg font-semibold text-light-on-surface mb-4">
                  Contact Information
                </h3>
                <ul className="flex flex-col gap-2.5 text-sm">
                  <li className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-primary-hover shrink-0" aria-hidden="true" />
                    <a href={`mailto:${edu.email}`} className="text-primary-hover hover:underline">
                      {edu.email}
                    </a>
                  </li>
                  <li className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-primary-hover shrink-0" aria-hidden="true" />
                    <span className="text-light-on-surface tabular-nums">
                      {edu.phone || '+251 91 222 3344'}
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-primary-hover shrink-0" aria-hidden="true" />
                    <span className="text-light-on-surface">
                      {edu.office || 'Room 301, Science Building'}
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-primary-hover shrink-0" aria-hidden="true" />
                    <span className="text-light-on-surface">
                      {edu.officeHours || 'Mon–Wed 2–4 PM, Fri 10–12 PM'}
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-primary-hover shrink-0" aria-hidden="true" />
                    <button
                      type="button"
                      onClick={() => openEditEducator(edu.id)}
                      className="text-primary-hover hover:underline"
                    >
                      Edit Faculty Directory Entry
                    </button>
                  </li>
                </ul>
              </article>
            </div>
          </div>
        )}

        {activeTab === 'courses' && (
          <div className="p-6 overflow-x-auto">
            <h3 className="text-lg font-semibold text-light-on-surface mb-4">
              Assigned Courses &amp; Teaching History
            </h3>
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-light-border-strong text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">
                  <th className="py-2 px-4 text-start">Course</th>
                  <th className="py-2 px-4 text-start">Term</th>
                  <th className="py-2 px-4 text-start">Learners</th>
                  <th className="py-2 px-4 text-start">Avg. Score</th>
                  <th className="py-2 px-4 text-start">Completion</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-border text-sm">
                <tr>
                  <td className="py-3 px-4 font-semibold text-light-on-surface">
                    {edu.dept} 1201 · Core Seminar
                  </td>
                  <td className="py-3 px-4 text-light-on-surface-secondary">Term 2 2026</td>
                  <td className="py-3 px-4 tabular-nums">48</td>
                  <td className="py-3 px-4 tabular-nums">89%</td>
                  <td className="py-3 px-4 text-success-solid font-semibold tabular-nums">92%</td>
                </tr>
                <tr className="bg-light-surface-subtle">
                  <td className="py-3 px-4 font-semibold text-light-on-surface">
                    {edu.dept} 1104 · Foundations
                  </td>
                  <td className="py-3 px-4 text-light-on-surface-secondary">Term 1 2026</td>
                  <td className="py-3 px-4 tabular-nums">52</td>
                  <td className="py-3 px-4 tabular-nums">86%</td>
                  <td className="py-3 px-4 text-success-solid font-semibold tabular-nums">94%</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'research' && (
          <div className="p-6 flex flex-col gap-6">
            <div>
              <h3 className="text-lg font-semibold text-light-on-surface">
                Research &amp; Curriculum Portfolio
              </h3>
              <p className="text-sm text-light-on-surface-secondary">
                14 Published Modules · 3 Active Curriculum Projects
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <article className="p-4 rounded border border-light-border bg-light-surface-subtle text-center">
                <p className="text-[28px] font-bold text-primary-hover tabular-nums">14</p>
                <p className="text-xs text-light-on-surface-muted">Published Modules</p>
              </article>
              <article className="p-4 rounded border border-light-border bg-light-surface-subtle text-center">
                <p className="text-[28px] font-bold text-indigo-accent tabular-nums">3</p>
                <p className="text-xs text-light-on-surface-muted">Active Grants</p>
              </article>
              <article className="p-4 rounded border border-light-border bg-light-surface-subtle text-center">
                <p className="text-[28px] font-bold text-success-solid tabular-nums">94%</p>
                <p className="text-xs text-light-on-surface-muted">Peer Review Approval</p>
              </article>
            </div>
          </div>
        )}

        {activeTab === 'performance' && (
          <div className="p-6 overflow-x-auto">
            <h3 className="text-lg font-semibold text-light-on-surface mb-4">
              Teaching &amp; Completion Performance
            </h3>
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-light-border-strong text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">
                  <th className="py-2 px-4 text-start">Course</th>
                  <th className="py-2 px-4 text-start">Term</th>
                  <th className="py-2 px-4 text-start">Learners</th>
                  <th className="py-2 px-4 text-start">Avg. Score</th>
                  <th className="py-2 px-4 text-start">Completion</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-border text-sm">
                <tr>
                  <td className="py-3 px-4 font-semibold text-light-on-surface">
                    Grade 12 {edu.dept}
                  </td>
                  <td className="py-3 px-4 text-light-on-surface-secondary">Term 2 2026</td>
                  <td className="py-3 px-4 tabular-nums">48</td>
                  <td className="py-3 px-4 tabular-nums">89%</td>
                  <td className="py-3 px-4 font-semibold text-success-solid tabular-nums">92%</td>
                </tr>
                <tr className="bg-light-surface-subtle">
                  <td className="py-3 px-4 font-semibold text-light-on-surface">
                    Grade 11 {edu.dept}
                  </td>
                  <td className="py-3 px-4 text-light-on-surface-secondary">Term 1 2026</td>
                  <td className="py-3 px-4 tabular-nums">52</td>
                  <td className="py-3 px-4 tabular-nums">86%</td>
                  <td className="py-3 px-4 font-semibold text-success-solid tabular-nums">94%</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'activity' && (
          <div className="p-6">
            <ul className="divide-y divide-light-border text-sm">
              <li className="py-2.5 flex items-center justify-between gap-4">
                <span className="text-light-on-surface">
                  Submitted Grade 12 {edu.dept} module for academic review
                </span>
                <span className="text-xs text-light-on-surface-muted">2 hours ago</span>
              </li>
              <li className="py-2.5 flex items-center justify-between gap-4">
                <span className="text-light-on-surface">
                  Published Term 2 Practice Assessment #3
                </span>
                <span className="text-xs text-light-on-surface-muted">3 days ago</span>
              </li>
              <li className="py-2.5 flex items-center justify-between gap-4">
                <span className="text-light-on-surface">Annual Faculty Verification Renewed</span>
                <span className="text-xs text-light-on-surface-muted">Sep 2026</span>
              </li>
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
