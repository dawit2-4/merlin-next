'use client';

import React, { useMemo, useState } from 'react';
import {
  Atom,
  BookOpen,
  Cpu,
  Dna,
  Download,
  FlaskConical,
  MoreVertical,
  PlusCircle,
  ScrollText,
  Sigma,
} from 'lucide-react';
import { useInstitution } from '@/store/InstitutionContext';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { downloadCsv, getInitials } from '@/utils/formatters';

function ModuleIcon({ iconKey, className }: { iconKey: string; className?: string }) {
  switch (iconKey) {
    case 'memory':
      return <Cpu className={className} aria-hidden="true" />;
    case 'functions':
      return <Sigma className={className} aria-hidden="true" />;
    case 'science':
      return <Atom className={className} aria-hidden="true" />;
    case 'biotech':
      return <Dna className={className} aria-hidden="true" />;
    case 'experiment':
      return <FlaskConical className={className} aria-hidden="true" />;
    case 'history_edu':
      return <ScrollText className={className} aria-hidden="true" />;
    case 'menu_book':
    default:
      return <BookOpen className={className} aria-hidden="true" />;
  }
}

export function ContentCatalogueView() {
  const { modules, switchView, openReviewForModule, showToast } = useInstitution();

  const [deptFilter, setDeptFilter] = useState('all');
  const [semesterFilter, setSemesterFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const pageSize = 7;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return modules.filter((m) => {
      const matchDept = deptFilter === 'all' || m.subject === deptFilter;
      const matchSemester = semesterFilter === 'all' || m.semester === semesterFilter;
      const matchStatus = statusFilter === 'all' || m.status === statusFilter;
      const matchSearch =
        !q ||
        m.code.toLowerCase().includes(q) ||
        m.title.toLowerCase().includes(q) ||
        m.author.toLowerCase().includes(q) ||
        m.subject.toLowerCase().includes(q);
      return matchDept && matchSemester && matchStatus && matchSearch;
    });
  }, [modules, deptFilter, semesterFilter, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const totalModulesCount = 149 + modules.length;
  const activeModulesCount =
    137 + modules.filter((m) => m.status === 'Active' || m.status === 'Published').length;
  const totalLearnersEnrolled =
    3027 + modules.reduce((acc, m) => acc + m.learners, 0);
  const avgEnrollment = Math.round(totalLearnersEnrolled / Math.max(1, totalModulesCount));

  const allVisibleSelected =
    paginated.length > 0 && paginated.every((m) => selectedIds.includes(m.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      const visibleIds = new Set(paginated.map((m) => m.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.has(id)));
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        paginated.forEach((m) => next.add(m.id));
        return Array.from(next);
      });
    }
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleExport = () => {
    const rowsToExport =
      selectedIds.length > 0
        ? modules.filter((m) => selectedIds.includes(m.id))
        : filtered;

    downloadCsv(
      'adadinext-academic-content.csv',
      ['Code', 'Title', 'Subject', 'Grade', 'Semester', 'Educator', 'Credits', 'Learners', 'Capacity', 'Status'],
      rowsToExport.map((m) => [
        m.code,
        m.title,
        m.subject,
        m.grade,
        m.semester,
        m.author,
        m.credits,
        m.learners,
        m.capacity,
        m.status,
      ])
    );
    showToast(
      `Exported ${rowsToExport.length} academic module${rowsToExport.length === 1 ? '' : 's'} to CSV`,
      'success'
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-9 font-bold tracking-tight text-light-on-surface">
            Academic Content
          </h1>
          <p className="text-base text-light-on-surface-secondary">
            Manage your institution&apos;s academic content catalogue
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => switchView('content-add', 'Create Module')}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded bg-primary text-on-primary text-sm font-semibold transition-all duration-150 hover:bg-primary-hover hover:text-on-primary-hover hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary whitespace-nowrap shrink-0"
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            <span>Add New Module</span>
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded border border-light-border-strong bg-light-surface text-light-on-surface text-sm font-semibold hover:bg-light-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{selectedIds.length > 0 ? `Export (${selectedIds.length})` : 'Export'}</span>
          </button>
        </div>
      </section>

      {/* 4-Card KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        <article className="bg-light-surface border border-light-border rounded-xl p-4 flex flex-col justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">
            Total Modules
          </span>
          <p className="text-[28px] leading-9 font-bold text-light-on-surface tabular-nums">
            {totalModulesCount}
          </p>
          <div>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-success-tint text-on-success-tint text-xs font-medium">
              +12% from last month
            </span>
          </div>
        </article>

        <article className="bg-light-surface border border-light-border rounded-xl p-4 flex flex-col justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">
            Active Modules
          </span>
          <p className="text-[28px] leading-9 font-bold text-light-on-surface tabular-nums">
            {activeModulesCount}
          </p>
          <div>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-success-tint text-on-success-tint text-xs font-medium">
              +8 new
            </span>
          </div>
        </article>

        <article className="bg-light-surface border border-light-border rounded-xl p-4 flex flex-col justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">
            Total Learners
          </span>
          <p className="text-[28px] leading-9 font-bold text-light-on-surface tabular-nums">
            {totalLearnersEnrolled.toLocaleString()}
          </p>
          <div>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-success-tint text-on-success-tint text-xs font-medium">
              +18%
            </span>
          </div>
        </article>

        <article className="bg-light-surface border border-light-border rounded-xl p-4 flex flex-col justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">
            Avg. Enrollment
          </span>
          <p className="text-[28px] leading-9 font-bold text-light-on-surface tabular-nums">
            {avgEnrollment}
          </p>
          <div>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-error-tint text-on-error-tint text-xs font-medium">
              -2
            </span>
          </div>
        </article>
      </section>

      {/* 4-Control Filter Bar */}
      <section className="bg-light-surface border border-light-border rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-light-on-surface">Department</span>
          <select
            value={deptFilter}
            onChange={(e) => {
              setDeptFilter(e.target.value);
              setPage(1);
            }}
            className="w-full h-[44px] px-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <option value="all">All Departments</option>
            <option value="Computer Science">Computer Science</option>
            <option value="Mathematics">Mathematics</option>
            <option value="Physics">Physics</option>
            <option value="Biology">Biology</option>
            <option value="Chemistry">Chemistry</option>
            <option value="English">English</option>
            <option value="History">History</option>
            <option value="Civics">Civics</option>
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-light-on-surface">Semester</span>
          <select
            value={semesterFilter}
            onChange={(e) => {
              setSemesterFilter(e.target.value);
              setPage(1);
            }}
            className="w-full h-[44px] px-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <option value="all">All Semesters</option>
            <option value="Term 1 2026">Term 1 2026</option>
            <option value="Term 2 2026">Term 2 2026</option>
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-light-on-surface">Status</span>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-full h-[44px] px-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <option value="all">All Status</option>
            <option value="Active">Active</option>
            <option value="Full">Full</option>
            <option value="Inactive">Inactive</option>
            <option value="Under Review">Under Review</option>
            <option value="Published">Published</option>
            <option value="Draft">Draft</option>
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-light-on-surface">Search</span>
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search modules..."
            className="w-full h-[44px] px-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
        </label>
      </section>

      {/* Academic Content Table */}
      <section className="bg-light-surface border border-light-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="bg-light-surface-subtle border-b border-light-border">
                <th scope="col" className="py-3 px-4 w-10">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleSelectAll}
                    aria-label="Select all modules"
                    className="w-4 h-4 rounded border-light-border-strong text-primary focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </th>
                <th scope="col" className="py-3 px-4 text-start text-sm font-semibold text-light-on-surface">
                  Module Code
                </th>
                <th scope="col" className="py-3 px-4 text-start text-sm font-semibold text-light-on-surface">
                  Module Name
                </th>
                <th scope="col" className="py-3 px-4 text-start text-sm font-semibold text-light-on-surface">
                  Department
                </th>
                <th scope="col" className="py-3 px-4 text-start text-sm font-semibold text-light-on-surface">
                  Educator
                </th>
                <th scope="col" className="py-3 px-4 text-start text-sm font-semibold text-light-on-surface">
                  Credits
                </th>
                <th scope="col" className="py-3 px-4 text-start text-sm font-semibold text-light-on-surface">
                  Learners
                </th>
                <th scope="col" className="py-3 px-4 text-start text-sm font-semibold text-light-on-surface">
                  Status
                </th>
                <th scope="col" className="py-3 px-4 text-end text-sm font-semibold text-light-on-surface">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-border">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 px-4 text-center text-sm text-light-on-surface-muted">
                    No academic modules match your filter criteria.
                  </td>
                </tr>
              ) : (
                paginated.map((m) => {
                  const pct = Math.min(100, Math.round((m.learners / Math.max(1, m.capacity)) * 100));
                  const isChecked = selectedIds.includes(m.id);
                  return (
                    <tr
                      key={m.id}
                      className="hover:bg-primary-tint/30 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleRow(m.id)}
                          aria-label={`Select module ${m.code}`}
                          className="w-4 h-4 rounded border-light-border-strong text-primary focus-visible:ring-2 focus-visible:ring-primary"
                        />
                      </td>
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-light-on-surface tabular-nums whitespace-nowrap">
                        {m.code}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <span
                            className={`w-9 h-9 rounded-lg ${m.iconBg} flex items-center justify-center shrink-0`}
                          >
                            <ModuleIcon iconKey={m.icon} className="w-4 h-4" />
                          </span>
                          <div>
                            <button
                              type="button"
                              onClick={() => openReviewForModule(m.id)}
                              className="text-sm font-semibold text-light-on-surface hover:text-primary-hover text-start"
                            >
                              {m.title}
                            </button>
                            <p className="text-xs text-light-on-surface-muted">{m.schedule}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm text-light-on-surface-secondary whitespace-nowrap">
                        {m.subject}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-7 h-7 rounded-full ${m.avatarBg} text-xs font-semibold flex items-center justify-center shrink-0`}
                          >
                            {getInitials(m.author)}
                          </span>
                          <span className="text-sm text-light-on-surface">{m.author}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm text-light-on-surface tabular-nums whitespace-nowrap">
                        {m.credits} Credits
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex flex-col gap-1 min-w-[96px]">
                          <span className="text-xs font-semibold text-light-on-surface tabular-nums">
                            {m.learners}/{m.capacity}
                          </span>
                          <div className="w-24 h-1.5 bg-light-border rounded-full overflow-hidden">
                            <div
                              className={`h-full ${m.barColor} rounded-full`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusBadge status={m.status} size="sm" />
                      </td>
                      <td className="py-3 px-4 text-end whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openReviewForModule(m.id)}
                          aria-label={`Review module ${m.code}`}
                          className="w-8 h-8 rounded border border-light-border-strong bg-light-surface text-light-on-surface-secondary hover:bg-light-surface-subtle hover:text-primary-hover inline-flex items-center justify-center"
                        >
                          <MoreVertical className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-light-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-light-on-surface-secondary tabular-nums">
            Showing {filtered.length === 0 ? 0 : (currentPage - 1) * pageSize + 1} to{' '}
            {Math.min(currentPage * pageSize, filtered.length)} of {filtered.length} entries
          </p>
          <nav
            aria-label="Module table pagination"
            className="inline-flex items-center rounded border border-light-border-strong overflow-hidden"
          >
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 bg-light-surface-subtle text-light-on-surface-secondary text-sm font-semibold border-e border-light-border-strong hover:bg-light-surface disabled:opacity-50"
            >
              Previous
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
              <button
                key={pageNum}
                type="button"
                aria-current={pageNum === currentPage ? 'page' : undefined}
                onClick={() => setPage(pageNum)}
                className={`px-3 py-1.5 text-sm font-semibold border-e border-light-border-strong tabular-nums ${
                  pageNum === currentPage
                    ? 'bg-primary text-on-primary'
                    : 'bg-light-surface text-primary-hover hover:bg-light-surface-subtle'
                }`}
              >
                {pageNum}
              </button>
            ))}
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 bg-light-surface text-primary-hover text-sm font-semibold hover:bg-light-surface-subtle disabled:opacity-50"
            >
              Next
            </button>
          </nav>
        </div>
      </section>
    </div>
  );
}
