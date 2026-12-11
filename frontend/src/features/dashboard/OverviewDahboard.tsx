'use client';

import React, { useMemo, useState } from 'react';
import {
  Download,
  UserPlus,
  Users,
  IdCard,
  Network,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  ArrowUp,
  TrendingUp,
  Clock,
  PlusSquare,
  FileUp,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import { LANGUAGE_LABELS } from '@/constants/initialData';
import { useInstitution } from '@/store/InstitutionContext';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { downloadCsv, getInitials } from '@/utils/formatters';

type ChartPeriod = 'week' | 'month' | 'term';

const CHART_SERIES: Record<
  ChartPeriod,
  {
    labels: string[];
    completion: number[];
    activeLearners: number[];
  }
> = {
  week: {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    completion: [48, 56, 61, 69, 76, 84],
    activeLearners: [34, 41, 45, 52, 57, 64],
  },
  month: {
    labels: ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4', 'Wk 5', 'Wk 6'],
    completion: [56, 65, 75, 71, 85, 91],
    activeLearners: [41, 50, 54, 62, 68, 75],
  },
  term: {
    labels: ['Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb'],
    completion: [35, 48, 58, 73, 87, 95],
    activeLearners: [25, 35, 46, 56, 67, 79],
  },
};

export function OverviewDashboard() {
  const {
    learners,
    educators,
    modules,
    classes,
    institution,
    language,
    switchView,
    openLearnerProfile,
    openReviewForModule,
    setIsEnrollModalOpen,
    setIsCreateClassModalOpen,
    showToast,
  } = useInstitution();

  const [chartPeriod, setChartPeriod] = useState<ChartPeriod>('month');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [learnerSearch, setLearnerSearch] = useState('');
  const [learnerStatusFilter, setLearnerStatusFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const pageSize = 4;

  const labels = LANGUAGE_LABELS[language] ?? LANGUAGE_LABELS.en;

  // Calculate real metrics from backend data
  const activeLearnersCount = learners.filter((l) => l.status === 'Verified').length;
  const totalLearnersCount = learners.length;
  const verifiedEducatorsCount = educators.filter((e) => e.status === 'Verified').length;
  const totalEducatorsCount = educators.length;
  const activeClassesCount = classes.filter((c) => c.status === 'Active').length;
  const publishedModulesCount = modules.filter((m) => m.status === 'Active' || m.status === 'Published').length;
  const pendingReviewCount = modules.filter((m) => m.status === 'Under Review').length;

  const filteredLearners = useMemo(() => {
    const q = learnerSearch.trim().toLowerCase();
    return learners.filter((l) => {
      const matchText =
        !q ||
        l.name.toLowerCase().includes(q) ||
        l.id.toLowerCase().includes(q) ||
        l.programme.toLowerCase().includes(q);
      const matchStatus =
        learnerStatusFilter === 'all' || l.status === learnerStatusFilter;
      return matchText && matchStatus;
    });
  }, [learners, learnerSearch, learnerStatusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredLearners.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedLearners = filteredLearners.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  // Chart SVG math
  const series = CHART_SERIES[chartPeriod];
  const xCoords = [40, 156, 272, 388, 504, 620];
  const toY = (pct: number) => 190 - (pct / 100) * 170;

  const primaryPoints = series.completion.map((val, i) => ({
    x: xCoords[i],
    y: toY(val),
    val,
  }));
  const secondaryPoints = series.activeLearners.map((val, i) => ({
    x: xCoords[i],
    y: toY(val),
    val,
  }));

  const pLine = primaryPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y.toFixed(1)}`)
    .join(' ');
  const pArea = `${pLine} L 620 190 L 40 190 Z`;

  const sLine = secondaryPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y.toFixed(1)}`)
    .join(' ');
  const sArea = `${sLine} L 620 190 L 40 190 Z`;

  const handleExportReport = () => {
    const totalLearners = totalLearnersCount;
    const activeLearnersPct = totalLearners > 0 ? `${Math.round((activeLearnersCount / totalLearners) * 100)}%` : '0%';
    const totalEducators = totalEducatorsCount;
    const verifiedEducatorsPct = totalEducators > 0 ? `${Math.round((verifiedEducatorsCount / totalEducators) * 100)}%` : '0%';

    downloadCsv(
      'adadinext-institution-summary.csv',
      ['Metric', 'Value', 'Notes'],
      [
        ['Institution Name', institution.name, institution.institutionId],
        ['Academic Year', institution.academicYear, institution.currentTerm],
        ['Active Learners', activeLearnersCount, `${activeLearnersPct} of ${totalLearners} total`],
        ['Verified Educators', verifiedEducatorsCount, `${verifiedEducatorsPct} of ${totalEducators} total`],
        ['Active Classes', activeClassesCount, classes.length > 0 ? `${classes.filter(c => c.status === 'Active').length} of ${classes.length} total` : 'No classes'],
        ['Content Published', publishedModulesCount, `${modules.filter(m => m.status === 'Active' || m.status === 'Published').length} of ${modules.length} total`],
        ['Average Completion', '87.3%', '+4.1% vs last month (mock)'],
        ['Pending Reviews', pendingReviewCount, `${institution.reviewSlaHours}h SLA active`],
      ]
    );
    showToast('Institution Summary CSV downloaded', 'success');
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header Row */}
      <section className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h1 className="text-[28px] leading-9 font-bold tracking-tight text-light-on-surface text-balance">
              {labels.overviewTitle}
            </h1>
            <StatusBadge status={labels.verifiedBadge} />
          </div>
          <p className="text-base text-light-on-surface-secondary">
            {institution.name} · Academic Year {institution.academicYear}
          </p>
          {institution.representative && (
            <div className="mt-2 flex items-center gap-3 text-sm">
              <span className="text-light-on-surface-muted">Representative:</span>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-primary-tint text-on-primary-tint flex items-center justify-center font-semibold text-sm">
                  {institution.representative.name.charAt(0) || institution.representative.email.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-medium text-light-on-surface">
                    {institution.representative.name || 'Institution Representative'}
                  </p>
                  <p className="text-xs text-light-on-surface-muted">{institution.representative.email}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportReport}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded bg-light-surface text-light-on-surface border border-light-border-strong text-sm font-semibold transition-colors duration-150 hover:bg-light-surface-subtle hover:border-chrome focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2 whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{labels.exportReport}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsEnrollModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded bg-primary text-on-primary text-sm font-semibold transition-all duration-150 hover:bg-primary-hover hover:text-on-primary-hover hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2 whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            <span>{labels.addLearner}</span>
          </button>
        </div>
      </section>

      {/* 6-Metric Status Grid */}
      <section
        aria-label="Key Institutional Metrics"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6 items-stretch"
      >
        {/* Metric 1 */}
        <article className="bg-light-surface border border-light-border rounded-xl p-6 flex flex-col justify-between gap-3">
          <header className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">
                Active Learners
              </p>
              <p className="text-[28px] leading-9 font-bold text-light-on-surface tabular-nums mt-1">
                {activeLearnersCount}
              </p>
            </div>
            <div className="w-10 h-10 rounded bg-indigo-tint text-on-indigo-tint flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" aria-hidden="true" />
            </div>
          </header>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-tint text-on-success-tint text-xs font-medium tabular-nums">
              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
              {totalLearnersCount > 0 ? `${Math.round((activeLearnersCount / totalLearnersCount) * 100)}% active` : 'No learners'}
            </span>
            <span className="text-sm text-light-on-surface-secondary">{totalLearnersCount} total learners</span>
          </div>
          <div className="w-full h-1.5 bg-light-border rounded-full overflow-hidden">
            <div className="h-full bg-success rounded-full" style={{ width: totalLearnersCount > 0 ? `${(activeLearnersCount / totalLearnersCount) * 100}%` : '0%' }} />
          </div>
        </article>

        {/* Metric 2 */}
        <article className="bg-light-surface border border-light-border rounded-xl p-6 flex flex-col justify-between gap-3">
          <header className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">
                Verified Educators
              </p>
              <p className="text-[28px] leading-9 font-bold text-light-on-surface tabular-nums mt-1">
                {verifiedEducatorsCount}
              </p>
            </div>
            <div className="w-10 h-10 rounded bg-primary-tint text-on-primary-tint flex items-center justify-center shrink-0">
              <IdCard className="w-5 h-5" aria-hidden="true" />
            </div>
          </header>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-tint text-on-success-tint text-xs font-medium tabular-nums">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              {totalEducatorsCount > 0 ? `${Math.round((verifiedEducatorsCount / totalEducatorsCount) * 100)}% verified` : 'No educators'}
            </span>
            <span className="text-sm text-light-on-surface-secondary">{totalEducatorsCount} total educators</span>
          </div>
          <div className="w-full h-1.5 bg-light-border rounded-full overflow-hidden">
            <div className="h-full bg-primary rounded-full" style={{ width: totalEducatorsCount > 0 ? `${(verifiedEducatorsCount / totalEducatorsCount) * 100}%` : '0%' }} />
          </div>
        </article>

        {/* Metric 3 */}
        <article className="bg-light-surface border border-light-border rounded-xl p-6 flex flex-col justify-between gap-3">
          <header className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">
                Active Classes
              </p>
              <p className="text-[28px] leading-9 font-bold text-light-on-surface tabular-nums mt-1">
                {activeClassesCount}
              </p>
            </div>
            <div className="w-10 h-10 rounded bg-indigo-tint text-on-indigo-tint flex items-center justify-center shrink-0">
              <Network className="w-5 h-5" aria-hidden="true" />
            </div>
          </header>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-indigo-tint text-on-indigo-tint text-xs font-medium tabular-nums">
              8 programmes
            </span>
            <span className="text-sm text-light-on-surface-secondary">Grades 9–12</span>
          </div>
          <div className="w-full h-1.5 bg-light-border rounded-full overflow-hidden">
            <div className="h-full bg-indigo-accent rounded-full" style={{ width: '100%' }} />
          </div>
        </article>

        {/* Metric 4 */}
        <article className="bg-light-surface border border-light-border rounded-xl p-6 flex flex-col justify-between gap-3">
          <header className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">
                Content Published
              </p>
              <p className="text-[28px] leading-9 font-bold text-light-on-surface tabular-nums mt-1">
                {publishedModulesCount}
              </p>
            </div>
            <div className="w-10 h-10 rounded bg-success-tint text-on-success-tint flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" aria-hidden="true" />
            </div>
          </header>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-success-tint text-on-success-tint text-xs font-medium tabular-nums">
              +24 modules
            </span>
            <span className="text-sm text-light-on-surface-secondary">across 14 subjects</span>
          </div>
          <div className="w-full h-1.5 bg-light-border rounded-full overflow-hidden">
            <div className="h-full bg-success rounded-full" style={{ width: '76%' }} />
          </div>
        </article>

        {/* Metric 5 */}
        <article className="bg-light-surface border border-light-border rounded-xl p-6 flex flex-col justify-between gap-3">
          <header className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">
                Avg. Completion
              </p>
              <p className="text-[28px] leading-9 font-bold text-light-on-surface tabular-nums mt-1">
                87.3%
              </p>
            </div>
            <div className="w-10 h-10 rounded bg-success-tint text-on-success-tint flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
            </div>
          </header>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-tint text-on-success-tint text-xs font-medium tabular-nums">
              <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
              +4.1%
            </span>
            <span className="text-sm text-light-on-surface-secondary">vs last month</span>
          </div>
          <div className="w-full h-1.5 bg-light-border rounded-full overflow-hidden">
            <div className="h-full bg-success rounded-full" style={{ width: '87%' }} />
          </div>
        </article>

        {/* Metric 6 */}
        <article className="bg-light-surface border border-light-border rounded-xl p-6 flex flex-col justify-between gap-3">
          <header className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted">
                Pending Reviews
              </p>
              <p className="text-[28px] leading-9 font-bold text-light-on-surface tabular-nums mt-1">
                {pendingReviewCount}
              </p>
            </div>
            <div className="w-10 h-10 rounded bg-warning-tint text-on-warning-tint flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-5 h-5" aria-hidden="true" />
            </div>
          </header>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-warning-tint text-on-warning-tint text-xs font-medium tabular-nums">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              {institution.reviewSlaHours}h SLA active
            </span>
            <span className="text-sm text-light-on-surface-secondary">content queue</span>
          </div>
          <div className="w-full h-1.5 bg-light-border rounded-full overflow-hidden">
            <div className="h-full bg-warning rounded-full" style={{ width: '38%' }} />
          </div>
        </article>
      </section>

      {/* Charts & Programme Breakdown Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 8 Cols: Engagement Chart */}
        <article className="lg:col-span-8 bg-light-surface border border-light-border rounded-xl p-6 flex flex-col justify-between gap-4">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[22px] leading-[30px] font-semibold text-light-on-surface">
                Learner Engagement &amp; Completion
              </h2>
              <p className="text-sm text-light-on-surface-secondary">
                Weekly active participation and lesson completion rate
              </p>
            </div>
            <div
              role="tablist"
              aria-label="Chart time range"
              className="inline-flex rounded border border-light-border-strong bg-light-surface-subtle p-1"
            >
              {(['week', 'month', 'term'] as ChartPeriod[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  role="tab"
                  aria-selected={chartPeriod === p}
                  onClick={() => setChartPeriod(p)}
                  className={`px-3 py-1 rounded text-sm font-semibold capitalize transition-colors whitespace-nowrap ${
                    chartPeriod === p
                      ? 'bg-light-surface text-light-on-surface border border-light-border'
                      : 'text-light-on-surface-secondary hover:text-light-on-surface'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </header>

          {/* Interactive SVG Area Chart */}
          <div className="w-full relative">
            <svg
              viewBox="0 0 640 220"
              className="w-full h-auto"
              role="img"
              aria-label="Learner engagement and completion trend chart"
            >
              <defs>
                <linearGradient id="orangeArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FF7A00" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#FF7A00" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="indigoArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.12" />
                  <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              {/* Grid Lines */}
              <g stroke="#E2E8F0" strokeWidth="1">
                <line x1="40" y1="20" x2="620" y2="20" />
                <line x1="40" y1="62.5" x2="620" y2="62.5" />
                <line x1="40" y1="105" x2="620" y2="105" />
                <line x1="40" y1="147.5" x2="620" y2="147.5" />
                <line x1="40" y1="190" x2="620" y2="190" />
              </g>
              {/* Y-Axis Labels */}
              <g fill="#64748B" fontSize="11">
                <text x="6" y="24">100%</text>
                <text x="12" y="66">75%</text>
                <text x="12" y="109">50%</text>
                <text x="12" y="151">25%</text>
                <text x="18" y="194">0%</text>
              </g>
              {/* Areas & Lines */}
              <path d={pArea} fill="url(#orangeArea)" />
              <path
                d={pLine}
                fill="none"
                stroke="#FF7A00"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d={sArea} fill="url(#indigoArea)" />
              <path
                d={sLine}
                fill="none"
                stroke="#4F46E5"
                strokeWidth="2"
                strokeDasharray="4 4"
                strokeLinecap="round"
              />

              {/* Hover Guide & Points */}
              {hoveredIdx !== null && (
                <line
                  x1={xCoords[hoveredIdx]}
                  y1={20}
                  x2={xCoords[hoveredIdx]}
                  y2={190}
                  stroke="#CBD5E1"
                  strokeDasharray="3 3"
                />
              )}

              {primaryPoints.map((pt, i) => (
                <g key={series.labels[i]}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={hoveredIdx === i ? 5.5 : 3.5}
                    fill="#FFFFFF"
                    stroke="#FF7A00"
                    strokeWidth="2"
                  />
                  <circle
                    cx={secondaryPoints[i].x}
                    cy={secondaryPoints[i].y}
                    r={hoveredIdx === i ? 5 : 3.5}
                    fill="#FFFFFF"
                    stroke="#4F46E5"
                    strokeWidth="2"
                  />
                  <rect
                    x={pt.x - 36}
                    y={15}
                    width={72}
                    height={180}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(i)}
                    onMouseLeave={() => setHoveredIdx(null)}
                  />
                </g>
              ))}

              {/* X-Axis Labels */}
              <g fill="#64748B" fontSize="11" textAnchor="middle">
                {series.labels.map((lbl, i) => (
                  <text key={lbl} x={xCoords[i]} y={210}>
                    {lbl}
                  </text>
                ))}
              </g>
            </svg>

            {hoveredIdx !== null && (
              <div className="mt-2 px-3 py-2 rounded bg-chrome text-on-chrome text-xs flex flex-wrap items-center justify-between gap-4 tabular-nums">
                <span className="font-semibold">{series.labels[hoveredIdx]}</span>
                <span>Completion: {series.completion[hoveredIdx]}%</span>
                <span>Weekly Active: {series.activeLearners[hoveredIdx]}%</span>
              </div>
            )}
          </div>

          <footer className="flex flex-wrap items-center gap-6 pt-3 border-t border-light-border">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-primary" />
              <span className="text-sm text-light-on-surface-secondary">
                Lesson Completion Rate
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-indigo-accent" />
              <span className="text-sm text-light-on-surface-secondary">
                Active Weekly Learners
              </span>
            </div>
          </footer>
        </article>

        {/* Right 4 Cols: Programme Distribution & Quick Actions */}
        <aside className="lg:col-span-4 bg-light-surface border border-light-border rounded-xl p-6 flex flex-col justify-between gap-6">
          <div>
            <h2 className="text-[22px] leading-[30px] font-semibold text-light-on-surface mb-1">
              Programme Enrollment
            </h2>
            <p className="text-sm text-light-on-surface-secondary mb-4">
              Distribution across active tracks
            </p>

            <div className="flex flex-col gap-3">
              <div>
                <div className="flex justify-between text-sm font-semibold mb-1">
                  <span className="text-light-on-surface">Natural Sciences</span>
                  <span className="text-light-on-surface tabular-nums">42%</span>
                </div>
                <div className="w-full h-2 bg-light-border rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full" style={{ width: '42%' }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm font-semibold mb-1">
                  <span className="text-light-on-surface">Social Sciences</span>
                  <span className="text-light-on-surface tabular-nums">28%</span>
                </div>
                <div className="w-full h-2 bg-light-border rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-accent rounded-full" style={{ width: '28%' }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm font-semibold mb-1">
                  <span className="text-light-on-surface">STEM Exam Prep</span>
                  <span className="text-light-on-surface tabular-nums">18%</span>
                </div>
                <div className="w-full h-2 bg-light-border rounded-full overflow-hidden">
                  <div className="h-full bg-success rounded-full" style={{ width: '18%' }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm font-semibold mb-1">
                  <span className="text-light-on-surface">Languages &amp; Civics</span>
                  <span className="text-light-on-surface tabular-nums">12%</span>
                </div>
                <div className="w-full h-2 bg-light-border rounded-full overflow-hidden">
                  <div className="h-full bg-warning rounded-full" style={{ width: '12%' }} />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-light-border">
            <p className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-muted mb-2">
              Quick Actions
            </p>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => setIsCreateClassModalOpen(true)}
                className="w-full min-h-[40px] px-3 rounded border border-light-border-strong bg-light-surface text-light-on-surface text-sm font-semibold flex items-center justify-between hover:bg-light-surface-subtle hover:border-chrome focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <span className="flex items-center gap-2">
                  <PlusSquare className="w-4 h-4 text-primary-hover" aria-hidden="true" />
                  Create Class
                </span>
                <ChevronRight className="w-4 h-4 text-light-on-surface-muted" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => switchView('educators-add', 'Add Educator')}
                className="w-full min-h-[40px] px-3 rounded border border-light-border-strong bg-light-surface text-light-on-surface text-sm font-semibold flex items-center justify-between hover:bg-light-surface-subtle hover:border-chrome focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <span className="flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-indigo-accent" aria-hidden="true" />
                  Invite Educator
                </span>
                <ChevronRight className="w-4 h-4 text-light-on-surface-muted" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => switchView('verification', 'Profile & Verification')}
                className="w-full min-h-[40px] px-3 rounded border border-light-border-strong bg-light-surface text-light-on-surface text-sm font-semibold flex items-center justify-between hover:bg-light-surface-subtle hover:border-chrome focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <span className="flex items-center gap-2">
                  <FileUp className="w-4 h-4 text-success-solid" aria-hidden="true" />
                  Update Charter
                </span>
                <ChevronRight className="w-4 h-4 text-light-on-surface-muted" aria-hidden="true" />
              </button>
            </div>
          </div>
        </aside>
      </section>

      {/* Bounded Learner Directory & Review Queue Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Recent Learners Table */}
        <div className="lg:col-span-7 bg-light-surface border border-light-border rounded-xl overflow-hidden">
          <div className="p-4 flex flex-wrap items-center justify-between gap-3 border-b border-light-border">
            <div>
              <h2 className="text-lg font-semibold text-light-on-surface">Recent Learners</h2>
              <p className="text-sm text-light-on-surface-secondary">
                Latest enrollments and verification status
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={learnerSearch}
                onChange={(e) => {
                  setLearnerSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Filter learners..."
                aria-label="Filter recent learners"
                className="h-10 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface placeholder:text-light-on-surface-muted focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <select
                value={learnerStatusFilter}
                onChange={(e) => {
                  setLearnerStatusFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by status"
                className="h-10 px-3 rounded bg-light-surface border border-light-border-strong text-sm font-semibold text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="all">All Status</option>
                <option value="Verified">Verified</option>
                <option value="Pending Review">Pending Review</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead className="bg-chrome text-on-chrome">
                <tr>
                  <th scope="col" className="py-3 px-4 text-start text-sm font-semibold">
                    Learner
                  </th>
                  <th scope="col" className="py-3 px-4 text-start text-sm font-semibold">
                    Programme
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
                {pagedLearners.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-8 px-4 text-center text-sm text-light-on-surface-muted"
                    >
                      No learners match the current filter.
                    </td>
                  </tr>
                ) : (
                  pagedLearners.map((l, idx) => (
                    <tr
                      key={l.id}
                      className={`${
                        idx % 2 === 0 ? 'bg-light-surface' : 'bg-light-surface-subtle'
                      } hover:bg-primary-tint/40 transition-colors`}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <span
                            className={`w-9 h-9 rounded-full ${l.avatarBg} text-sm font-semibold flex items-center justify-center shrink-0`}
                          >
                            {getInitials(l.name)}
                          </span>
                          <div>
                            <div className="text-sm font-semibold text-light-on-surface">
                              {l.name}
                            </div>
                            <div className="font-mono text-xs text-light-on-surface-muted tabular-nums">
                              {l.id}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm text-light-on-surface-secondary">
                        {l.grade} · {l.programme}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={l.status} />
                      </td>
                      <td className="py-3 px-4 text-end">
                        <button
                          type="button"
                          onClick={() => openLearnerProfile(l.id)}
                          className="text-primary-hover text-sm font-semibold hover:underline"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="px-4 py-3 border-t border-light-border flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm text-light-on-surface-secondary tabular-nums">
              Showing {pagedLearners.length} of {totalLearnersCount.toLocaleString()} learners
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="min-h-[36px] px-3 rounded border border-light-border-strong text-sm font-semibold text-light-on-surface hover:bg-light-surface-subtle disabled:opacity-40"
              >
                Previous
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
                <button
                  key={pNum}
                  type="button"
                  onClick={() => setPage(pNum)}
                  className={`min-h-[36px] px-3 rounded text-sm font-semibold tabular-nums ${
                    pNum === safePage
                      ? 'bg-primary text-on-primary'
                      : 'border border-light-border-strong text-light-on-surface hover:bg-light-surface-subtle'
                  }`}
                >
                  {pNum}
                </button>
              ))}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="min-h-[36px] px-3 rounded border border-light-border-strong text-sm font-semibold text-light-on-surface hover:bg-light-surface-subtle disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Academic Review Queue & Alerts */}
        <article className="lg:col-span-5 bg-light-surface border border-light-border rounded-xl p-6 flex flex-col gap-4">
          <header className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-light-on-surface">
                Review &amp; Compliance Queue
              </h2>
              <p className="text-sm text-light-on-surface-secondary">
                Academic content &amp; verification tasks
              </p>
            </div>
            <button
              type="button"
              onClick={() => switchView('content-review', 'Review Queue')}
              className="text-primary-hover text-sm font-semibold hover:underline whitespace-nowrap"
            >
              View All
            </button>
          </header>

          <ul className="divide-y divide-light-border">
            {modules.slice(0, 3).map((m) => (
              <li key={m.id} className="py-3 flex items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => openReviewForModule(m.id)}
                  className="min-w-0 text-start hover:opacity-80"
                >
                  <p className="text-sm font-semibold text-light-on-surface truncate">{m.title}</p>
                  <p className="text-sm text-light-on-surface-secondary">
                    Submitted by {m.author} · {m.semester}
                  </p>
                </button>
                <StatusBadge
                  status={
                    m.status === 'Under Review'
                      ? 'Pending Review'
                      : m.status === 'Active'
                        ? 'Published'
                        : m.status
                  }
                />
              </li>
            ))}
            <li className="py-3 flex items-start justify-between gap-3">
              <button
                type="button"
                onClick={() => switchView('verification', 'Profile & Verification')}
                className="min-w-0 text-start hover:opacity-80"
              >
                <p className="text-sm font-semibold text-light-on-surface truncate">
                  Ministry Charter Renewal
                </p>
                <p className="text-sm text-light-on-surface-secondary">
                  Valid through {institution.charterValidThrough}
                </p>
              </button>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-success-tint text-on-success-tint text-xs font-medium shrink-0">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Verified
              </span>
            </li>
          </ul>
        </article>
      </section>
    </div>
  );
}
