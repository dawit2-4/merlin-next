'use client';

import React, { useMemo, useState } from 'react';
import { UserPlus, Search, LayoutGrid, Table } from 'lucide-react';
import { useInstitution } from '@/store/InstitutionContext';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { getInitials } from '@/utils/formatters';

export function AllLearnersView() {
  const { learners, switchView, openLearnerProfile, openEditLearner } = useInstitution();

  const [search, setSearch] = useState('');
  const [programmeFilter, setProgrammeFilter] = useState('all');
  const [gradeFilter, setGradeFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return learners.filter((l) => {
      const matchText =
        !q || l.name.toLowerCase().includes(q) || l.id.toLowerCase().includes(q);
      const matchProg = programmeFilter === 'all' || l.programme === programmeFilter;
      const matchGrade = gradeFilter === 'all' || l.grade === gradeFilter;
      return matchText && matchProg && matchGrade;
    });
  }, [learners, search, programmeFilter, gradeFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-9 font-bold tracking-tight text-light-on-surface">
            All Learners
          </h1>
          <p className="text-base text-light-on-surface-secondary">
            Manage enrolled learners, verification status, and programme assignments.
          </p>
        </div>
        <button
          type="button"
          onClick={() => switchView('learners-add', 'Add Learner')}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded bg-primary text-on-primary text-sm font-semibold transition-all duration-150 hover:bg-primary-hover hover:text-on-primary-hover hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary whitespace-nowrap shrink-0"
        >
          <UserPlus className="w-4 h-4" aria-hidden="true" />
          <span>Add New Learner</span>
        </button>
      </section>

      {/* Search & Filters Bar */}
      <section className="bg-light-surface border border-light-border rounded-xl p-4 flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-light-on-surface-muted absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search learners by name or ID..."
            aria-label="Search all learners"
            className="w-full h-11 ps-9 pe-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface placeholder:text-light-on-surface-muted focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <select
          value={programmeFilter}
          onChange={(e) => {
            setProgrammeFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by programme"
          className="h-11 px-3 rounded bg-light-surface border border-light-border-strong text-sm font-semibold text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="all">All Programmes</option>
          <option value="Natural Science">Natural Science</option>
          <option value="Social Science">Social Science</option>
          <option value="STEM Prep">STEM Prep</option>
          <option value="Languages & Civics">Languages &amp; Civics</option>
        </select>

        <select
          value={gradeFilter}
          onChange={(e) => {
            setGradeFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by grade"
          className="h-11 px-3 rounded bg-light-surface border border-light-border-strong text-sm font-semibold text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="all">All Grades</option>
          <option value="Grade 12">Grade 12</option>
          <option value="Grade 11">Grade 11</option>
          <option value="Grade 10">Grade 10</option>
          <option value="Grade 9">Grade 9</option>
        </select>

        {/* View Mode Toggle - Single button toggles between grid/table */}
        <div className="md:ml-auto">
          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'grid' ? 'table' : 'grid')}
            aria-label={viewMode === 'grid' ? 'Switch to table view' : 'Switch to grid view'}
            title={viewMode === 'grid' ? 'Switch to table view' : 'Switch to grid view'}
            className="h-11 w-11 rounded bg-light-surface border border-light-border-strong text-light-on-surface hover:bg-light-surface-subtle hover:border-primary-hover transition-all duration-150 flex items-center justify-center"
          >
            {viewMode === 'grid' ? (
              <Table className="w-5 h-5" aria-hidden="true" />
            ) : (
              <LayoutGrid className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </section>

      {/* 4-Column Learner Card Grid / Table View */}
      {paged.length === 0 ? (
        <div className="bg-light-surface border border-light-border rounded-xl p-10 text-center flex flex-col items-center gap-3">
          <p className="text-base font-semibold text-light-on-surface">No learners found</p>
          <p className="text-sm text-light-on-surface-secondary">
            Try clearing your search filters or register a new learner.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setProgrammeFilter('all');
              setGradeFilter('all');
            }}
            className="min-h-[40px] px-4 rounded border border-light-border-strong text-sm font-semibold text-light-on-surface hover:bg-light-surface-subtle"
          >
            Reset Filters
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <section
          aria-label="Learners Directory"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch"
        >
          {paged.map((l) => (
            <article
              key={l.id}
              className="bg-light-surface border border-light-border rounded-xl p-6 flex flex-col items-center text-center gap-3 hover:shadow-[0_2px_8px_rgba(15,23,42,0.08)] transition-all"
            >
              <span
                className={`w-16 h-16 rounded-full ${l.avatarBg} text-xl font-semibold flex items-center justify-center`}
              >
                {getInitials(l.name)}
              </span>
              <div>
                <h3 className="text-lg font-semibold text-light-on-surface">{l.name}</h3>
                <p className="text-sm text-light-on-surface-secondary">{l.programme}</p>
                <p className="font-mono text-xs text-light-on-surface-muted mt-1 tabular-nums">
                  {l.grade} · {l.id}
                </p>
              </div>
              <StatusBadge status={l.status} size="sm" />
              <div className="flex items-center justify-center gap-2 w-full pt-3 border-t border-light-border mt-auto">
                <button
                  type="button"
                  onClick={() => openLearnerProfile(l.id)}
                  className="flex-1 min-h-[36px] px-3 rounded border border-primary-hover text-primary-hover text-sm font-semibold hover:bg-primary-tint/40"
                >
                  View
                </button>
                <button
                  type="button"
                  onClick={() => openEditLearner(l.id)}
                  className="flex-1 min-h-[36px] px-3 rounded border border-light-border-strong text-light-on-surface text-sm font-semibold hover:bg-light-surface-subtle"
                >
                  Edit
                </button>
              </div>
            </article>
          ))}
        </section>
      ) : (
        <section aria-label="Learners Directory" className="bg-light-surface border border-light-border rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full" role="grid">
              <thead className="bg-light-surface-subtle border-b border-light-border">
                <tr>
                  <th className="px-4 py-3 text-start text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">Learner</th>
                  <th className="px-4 py-3 text-start text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">Programme</th>
                  <th className="px-4 py-3 text-start text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">Grade</th>
                  <th className="px-4 py-3 text-start text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">ID</th>
                  <th className="px-4 py-3 text-start text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">Status</th>
                  <th className="px-4 py-3 text-start text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-border">
                {paged.map((l) => (
                  <tr key={l.id} className="hover:bg-light-surface-subtle/50 transition-colors">
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <span className={`w-10 h-10 rounded-full ${l.avatarBg} text-sm font-semibold flex items-center justify-center shrink-0`}>
                          {getInitials(l.name)}
                        </span>
                        <div>
                          <p className="font-semibold text-light-on-surface">{l.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-sm text-light-on-surface-secondary">{l.programme}</td>
                    <td className="px-4 py-4 text-sm text-light-on-surface-muted font-mono tabular-nums">{l.grade}</td>
                    <td className="px-4 py-4 text-sm text-light-on-surface-muted font-mono tabular-nums">{l.id}</td>
                    <td className="px-4 py-4"><StatusBadge status={l.status} size="sm" /></td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openLearnerProfile(l.id)}
                          className="min-h-[36px] px-3 rounded border border-primary-hover text-primary-hover text-sm font-semibold hover:bg-primary-tint/40 whitespace-nowrap"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditLearner(l.id)}
                          className="min-h-[36px] px-3 rounded border border-light-border-strong text-light-on-surface text-sm font-semibold hover:bg-light-surface-subtle whitespace-nowrap"
                        >
                          Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <span className="text-sm text-light-on-surface-secondary tabular-nums">
          Showing {paged.length} of {filtered.length} learners
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="min-h-[40px] px-3 rounded border border-light-border-strong bg-light-surface text-sm font-semibold text-light-on-surface hover:bg-light-surface-subtle disabled:opacity-40"
          >
            Previous
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
            <button
              key={pNum}
              type="button"
              onClick={() => setPage(pNum)}
              className={`min-h-[40px] px-3 rounded text-sm font-semibold tabular-nums ${
                pNum === safePage
                  ? 'bg-primary text-on-primary'
                  : 'border border-light-border-strong bg-light-surface text-light-on-surface hover:bg-light-surface-subtle'
              }`}
            >
              {pNum}
            </button>
          ))}
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="min-h-[40px] px-3 rounded border border-light-border-strong bg-light-surface text-sm font-semibold text-light-on-surface hover:bg-light-surface-subtle disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
