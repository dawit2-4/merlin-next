'use client';

import React, { useMemo, useState } from 'react';
import { Building2, Clock, PlusCircle, Users } from 'lucide-react';
import { useInstitution } from '@/store/InstitutionContext';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { getInitials } from '@/utils/formatters';

export function ClassesStructureView() {
  const { classes, setIsCreateClassModalOpen } = useInstitution();

  const [search, setSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return classes.filter((c) => {
      const matchGrade = gradeFilter === 'all' || c.grade === gradeFilter;
      const matchSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.stream.toLowerCase().includes(q) ||
        c.homeroomEducator.toLowerCase().includes(q) ||
        c.room.toLowerCase().includes(q);
      return matchGrade && matchSearch;
    });
  }, [classes, search, gradeFilter]);

  const totalSeats = classes.reduce((sum, c) => sum + c.capacity, 0);
  const occupiedSeats = classes.reduce((sum, c) => sum + c.learnerCount, 0);
  const utilization = Math.round((occupiedSeats / Math.max(1, totalSeats)) * 100);

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-9 font-bold tracking-tight text-light-on-surface">
            Classes &amp; Structure
          </h1>
          <p className="text-base text-light-on-surface-secondary">
            Manage Grades 9–12 sections, academic streams, homeroom educators, and room capacity.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsCreateClassModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover hover:text-on-primary-hover whitespace-nowrap shrink-0"
        >
          <PlusCircle className="w-4 h-4" aria-hidden="true" />
          <span>Create Class</span>
        </button>
      </section>

      {/* Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <article className="bg-light-surface border border-light-border rounded-xl p-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">
              Active Sections
            </p>
            <p className="text-2xl font-bold text-light-on-surface tabular-nums mt-1">
              {classes.length}
            </p>
          </div>
          <span className="w-10 h-10 rounded-lg bg-indigo-tint text-on-indigo-tint flex items-center justify-center">
            <Building2 className="w-5 h-5" aria-hidden="true" />
          </span>
        </article>
        <article className="bg-light-surface border border-light-border rounded-xl p-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">
              Enrolled Learners
            </p>
            <p className="text-2xl font-bold text-light-on-surface tabular-nums mt-1">
              {occupiedSeats} / {totalSeats}
            </p>
          </div>
          <span className="w-10 h-10 rounded-lg bg-success-tint text-on-success-tint flex items-center justify-center">
            <Users className="w-5 h-5" aria-hidden="true" />
          </span>
        </article>
        <article className="bg-light-surface border border-light-border rounded-xl p-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">
              Seat Utilization
            </p>
            <p className="text-2xl font-bold text-light-on-surface tabular-nums mt-1">
              {utilization}%
            </p>
          </div>
          <span className="w-10 h-10 rounded-lg bg-primary-tint text-on-primary-tint flex items-center justify-center">
            <Clock className="w-5 h-5" aria-hidden="true" />
          </span>
        </article>
      </section>

      {/* Filters */}
      <section className="bg-light-surface border border-light-border rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search sections, rooms, or educators..."
          aria-label="Search class sections"
          className="h-[44px] px-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface w-full sm:w-72 focus:outline-none focus:ring-2 focus:ring-primary"
        />
        <select
          value={gradeFilter}
          onChange={(e) => setGradeFilter(e.target.value)}
          aria-label="Filter by grade"
          className="h-[44px] px-3 rounded bg-light-surface border border-light-border-strong text-sm font-semibold text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="all">All Grades (9–12)</option>
          <option value="Grade 12">Grade 12</option>
          <option value="Grade 11">Grade 11</option>
          <option value="Grade 10">Grade 10</option>
          <option value="Grade 9">Grade 9</option>
        </select>
      </section>

      {/* Sections Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <div className="col-span-full bg-light-surface border border-light-border rounded-xl p-8 text-center text-sm text-light-on-surface-muted">
            No class sections match your filter.
          </div>
        ) : (
          filtered.map((cls) => {
            const pct = Math.min(100, Math.round((cls.learnerCount / Math.max(1, cls.capacity)) * 100));
            return (
              <article
                key={cls.id}
                className="bg-light-surface border border-light-border rounded-xl p-5 flex flex-col gap-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs text-light-on-surface-muted tabular-nums">
                      {cls.id} · {cls.grade}
                    </p>
                    <h2 className="text-base font-bold text-light-on-surface mt-0.5">{cls.name}</h2>
                    <p className="text-xs text-light-on-surface-secondary mt-0.5">
                      Stream: {cls.stream}
                    </p>
                  </div>
                  <StatusBadge status={cls.status} size="sm" />
                </div>

                <div className="flex items-center gap-3 p-3 rounded-lg bg-light-surface-subtle border border-light-border">
                  <span className="w-8 h-8 rounded-full bg-indigo-tint text-on-indigo-tint text-xs font-semibold flex items-center justify-center shrink-0">
                    {getInitials(cls.homeroomEducator)}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs text-light-on-surface-muted">Homeroom Educator</p>
                    <p className="text-sm font-semibold text-light-on-surface truncate">
                      {cls.homeroomEducator}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-light-on-surface-secondary">Section Capacity</span>
                    <span className="font-semibold text-light-on-surface tabular-nums">
                      {cls.learnerCount} / {cls.capacity} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-light-border rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${pct >= 95 ? 'bg-warning' : 'bg-success'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-light-border flex items-center justify-between text-xs text-light-on-surface-secondary">
                  <span>{cls.room}</span>
                  <span className="tabular-nums">{cls.schedule}</span>
                </div>
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
