'use client';

import React, { useMemo, useState } from 'react';
import { UserPlus, LayoutGrid, Table } from 'lucide-react';
import { useInstitution } from '@/store/InstitutionContext';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { getInitials } from '@/utils/formatters';

export function AllEducatorsView() {
  const { educators, switchView, openEducatorProfile, openEditEducator } = useInstitution();

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('table');

  const fullTimeCount = 93 + educators.filter((e) => e.type === 'Full-Time').length;
  const partTimeCount = 51 + educators.filter((e) => e.type === 'Part-Time').length;
  const totalCount = fullTimeCount + partTimeCount;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return educators.filter((e) => {
      const matchText =
        !q ||
        e.name.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.dept.toLowerCase().includes(q);
      const matchDept = deptFilter === 'all' || e.dept === deptFilter;
      return matchText && matchDept;
    });
  }, [educators, search, deptFilter]);

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-9 font-bold tracking-tight text-light-on-surface">
            All Educators
          </h1>
          <p className="text-base text-light-on-surface-secondary">
            Manage verified faculty, department assignments, and teaching load.
          </p>
        </div>
        <button
          type="button"
          onClick={() => switchView('educators-add', 'Add Educator')}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded bg-primary text-on-primary text-sm font-semibold transition-all duration-150 hover:bg-primary-hover hover:text-on-primary-hover hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary whitespace-nowrap shrink-0"
        >
          <UserPlus className="w-4 h-4" aria-hidden="true" />
          <span>Add Educator</span>
        </button>
      </section>

      {/* 4-Card Educator KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        <article className="bg-light-surface border border-light-border rounded-xl p-4 flex flex-col justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">
            Total Educators
          </p>
          <p className="text-[28px] leading-9 font-bold text-light-on-surface tabular-nums">
            {totalCount}
          </p>
          <span className="inline-flex self-start items-center px-2 py-0.5 rounded-full bg-success-tint text-on-success-tint text-xs font-medium">
            +6 this month
          </span>
          <div className="w-full h-1.5 bg-light-border rounded-full overflow-hidden">
            <div className="h-full bg-indigo-accent rounded-full" style={{ width: '82%' }} />
          </div>
        </article>

        <article className="bg-light-surface border border-light-border rounded-xl p-4 flex flex-col justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">
            Full-Time
          </p>
          <p className="text-[28px] leading-9 font-bold text-light-on-surface tabular-nums">
            {fullTimeCount}
          </p>
          <span className="inline-flex self-start items-center px-2 py-0.5 rounded-full bg-success-tint text-on-success-tint text-xs font-medium">
            +4 this month
          </span>
          <div className="w-full h-1.5 bg-light-border rounded-full overflow-hidden">
            <div className="h-full bg-success rounded-full" style={{ width: '65%' }} />
          </div>
        </article>

        <article className="bg-light-surface border border-light-border rounded-xl p-4 flex flex-col justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">
            Part-Time
          </p>
          <p className="text-[28px] leading-9 font-bold text-light-on-surface tabular-nums">
            {partTimeCount}
          </p>
          <span className="inline-flex self-start items-center px-2 py-0.5 rounded-full bg-warning-tint text-on-warning-tint text-xs font-medium">
            +2 this month
          </span>
          <div className="w-full h-1.5 bg-light-border rounded-full overflow-hidden">
            <div className="h-full bg-primary rounded-full" style={{ width: '35%' }} />
          </div>
        </article>

        <article className="bg-light-surface border border-light-border rounded-xl p-4 flex flex-col justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">
            Departments
          </p>
          <p className="text-[28px] leading-9 font-bold text-light-on-surface tabular-nums">14</p>
          <span className="inline-flex self-start items-center px-2 py-0.5 rounded-full bg-indigo-tint text-on-indigo-tint text-xs font-medium">
            All staffed
          </span>
          <div className="w-full h-1.5 bg-light-border rounded-full overflow-hidden">
            <div className="h-full bg-indigo-accent rounded-full" style={{ width: '100%' }} />
          </div>
        </article>
      </section>

      {/* Featured Educators 4-Card Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
        {educators.slice(0, 4).map((e) => (
          <article
            key={e.id}
            className="bg-light-surface border border-light-border rounded-xl p-6 flex flex-col items-center text-center gap-3"
          >
            <span
              className={`w-16 h-16 rounded-full ${e.avatarBg} text-xl font-semibold flex items-center justify-center`}
            >
              {getInitials(e.name)}
            </span>
            <div>
              <h3 className="text-lg font-semibold text-light-on-surface">{e.name}</h3>
              <p className="text-sm text-light-on-surface-secondary">{e.dept}</p>
            </div>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                e.type === 'Full-Time'
                  ? 'bg-success-tint text-on-success-tint'
                  : 'bg-warning-tint text-on-warning-tint'
              }`}
            >
              {e.type}
            </span>
            <div className="w-full flex items-center gap-2 mt-auto pt-2">
              <button
                type="button"
                onClick={() => openEducatorProfile(e.id)}
                className="flex-1 min-h-[36px] px-3 rounded border border-primary-hover text-primary-hover text-sm font-semibold hover:bg-primary-tint/40 whitespace-nowrap"
              >
                View Profile
              </button>
              <button
                type="button"
                onClick={() => openEditEducator(e.id)}
                className="min-h-[36px] px-3 rounded border border-light-border-strong bg-light-surface text-light-on-surface text-sm font-semibold hover:bg-light-surface-subtle whitespace-nowrap"
              >
                Edit
              </button>
            </div>
          </article>
        ))}
      </section>

      {/* Educators Directory - Grid / Table View */}
      {viewMode === 'grid' ? (
        <section className="bg-light-surface border border-light-border rounded-xl overflow-hidden">
          <div className="p-4 flex flex-wrap items-center justify-between gap-3 border-b border-light-border">
            <h2 className="text-lg font-semibold text-light-on-surface">Educators Directory</h2>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search educators..."
                aria-label="Search educators"
                className="h-10 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                aria-label="Filter by department"
                className="h-10 px-3 rounded bg-light-surface border border-light-border-strong text-sm font-semibold text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="all">All Departments</option>
                <option value="Physics">Physics</option>
                <option value="Chemistry">Chemistry</option>
                <option value="Mathematics">Mathematics</option>
                <option value="Computer Science">Computer Science</option>
                <option value="Languages & Civics">Languages &amp; Civics</option>
              </select>

              {/* View Mode Toggle - Single button toggles between grid/table */}
              <button
                type="button"
                onClick={() => setViewMode('table')}
                aria-label="Switch to table view"
                title="Switch to table view"
                className="h-10 w-10 rounded bg-light-surface border border-light-border-strong text-light-on-surface hover:bg-light-surface-subtle hover:border-primary-hover transition-all duration-150 flex items-center justify-center"
              >
                <Table className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="p-4">
            {filtered.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-sm text-light-on-surface-muted">No educators match your filter.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filtered.map((e) => (
                  <article
                    key={e.id}
                    className="bg-light-surface-subtle/50 border border-light-border rounded-xl p-5 flex flex-col items-center text-center gap-3 hover:shadow-[0_2px_8px_rgba(15,23,42,0.08)] transition-all"
                  >
                    <span
                      className={`w-14 h-14 rounded-full ${e.avatarBg} text-lg font-semibold flex items-center justify-center`}
                    >
                      {getInitials(e.name)}
                    </span>
                    <div className="w-full">
                      <h3 className="font-semibold text-light-on-surface">{e.name}</h3>
                      <p className="text-sm text-light-on-surface-secondary">{e.dept}</p>
                      <p className="text-xs text-light-on-surface-muted mt-1">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                            e.type === 'Full-Time'
                              ? 'bg-success-tint text-on-success-tint'
                              : 'bg-warning-tint text-on-warning-tint'
                          }`}
                        >
                          {e.type}
                        </span>
                      </p>
                    </div>
                    <StatusBadge status={e.status} size="sm" />
                    <div className="flex items-center gap-2 w-full pt-3 border-t border-light-border mt-auto">
                      <button
                        type="button"
                        onClick={() => openEducatorProfile(e.id)}
                        className="flex-1 min-h-[36px] px-3 rounded border border-primary-hover text-primary-hover text-sm font-semibold hover:bg-primary-tint/40 whitespace-nowrap"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditEducator(e.id)}
                        className="flex-1 min-h-[36px] px-3 rounded border border-light-border-strong text-light-on-surface text-sm font-semibold hover:bg-light-surface-subtle whitespace-nowrap"
                      >
                        Edit
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      ) : (
        <section className="bg-light-surface border border-light-border rounded-xl overflow-hidden">
          <div className="p-4 flex flex-wrap items-center justify-between gap-3 border-b border-light-border">
            <h2 className="text-lg font-semibold text-light-on-surface">Educators Directory</h2>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search educators..."
                aria-label="Search educators"
                className="h-10 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                aria-label="Filter by department"
                className="h-10 px-3 rounded bg-light-surface border border-light-border-strong text-sm font-semibold text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="all">All Departments</option>
                <option value="Physics">Physics</option>
                <option value="Chemistry">Chemistry</option>
                <option value="Mathematics">Mathematics</option>
                <option value="Computer Science">Computer Science</option>
                <option value="Languages & Civics">Languages &amp; Civics</option>
              </select>

              {/* View Mode Toggle - Single button toggles between grid/table */}
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Switch to grid view"
                title="Switch to grid view"
                className="h-10 w-10 rounded bg-light-surface border border-light-border-strong text-light-on-surface hover:bg-light-surface-subtle hover:border-primary-hover transition-all duration-150 flex items-center justify-center"
              >
                <LayoutGrid className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead className="bg-chrome text-on-chrome">
                <tr>
                  <th scope="col" className="py-3 px-4 text-start text-sm font-semibold">
                    Educator
                  </th>
                  <th scope="col" className="py-3 px-4 text-start text-sm font-semibold">
                    Department
                  </th>
                  <th scope="col" className="py-3 px-4 text-start text-sm font-semibold">
                    Employment
                  </th>
                  <th scope="col" className="py-3 px-4 text-start text-sm font-semibold">
                    Courses
                  </th>
                  <th scope="col" className="py-3 px-4 text-start text-sm font-semibold">
                    Status
                  </th>
                  <th scope="col" className="py-3 px-4 text-end text-sm font-semibold">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-border">
                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 px-4 text-center text-sm text-light-on-surface-muted"
                    >
                      No educators match your filter.
                    </td>
                  </tr>
                ) : (
                  filtered.map((e, idx) => (
                    <tr
                      key={e.id}
                      className={`${
                        idx % 2 === 0 ? 'bg-light-surface' : 'bg-light-surface-subtle'
                      } hover:bg-primary-tint/40 transition-colors`}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <span
                            className={`w-9 h-9 rounded-full ${e.avatarBg} text-sm font-semibold flex items-center justify-center shrink-0`}
                          >
                            {getInitials(e.name)}
                          </span>
                          <div>
                            <div className="text-sm font-semibold text-light-on-surface">
                              {e.name}
                            </div>
                            <div className="text-sm text-light-on-surface-muted">{e.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm text-light-on-surface-secondary">
                        {e.dept}
                      </td>
                      <td className="py-3 px-4 text-sm text-light-on-surface-secondary">
                        {e.type}
                      </td>
                      <td className="py-3 px-4 text-sm text-light-on-surface tabular-nums">
                        {e.courses} courses
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={e.status} />
                      </td>
                      <td className="py-3 px-4 text-end whitespace-nowrap">
                        <div className="inline-flex items-center gap-4">
                          <button
                            type="button"
                            onClick={() => openEducatorProfile(e.id)}
                            className="text-primary-hover text-sm font-semibold hover:underline"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditEducator(e.id)}
                            className="text-light-on-surface-secondary text-sm font-semibold hover:text-primary-hover hover:underline"
                          >
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
