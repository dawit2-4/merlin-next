'use client';

import React, { useState } from 'react';
import { ArrowLeft, Save, Send } from 'lucide-react';
import { useInstitution } from '@/store/InstitutionContext';
import { generateNextId } from '@/utils/formatters';
import type { AcademicModule, ModuleStatus } from '@/types/institution';

const SUBJECT_ICON_MAP: Record<string, { icon: string; iconBg: string; prefix: string }> = {
  Physics: { icon: 'science', iconBg: 'bg-success-tint text-on-success-tint', prefix: 'PHY' },
  Chemistry: { icon: 'experiment', iconBg: 'bg-indigo-tint text-on-indigo-tint', prefix: 'CHEM' },
  Mathematics: { icon: 'functions', iconBg: 'bg-chrome text-on-chrome', prefix: 'MATH' },
  'Computer Science': { icon: 'memory', iconBg: 'bg-success-tint text-on-success-tint', prefix: 'CS' },
  Biology: { icon: 'biotech', iconBg: 'bg-error-tint text-on-error-tint', prefix: 'BIO' },
  English: { icon: 'menu_book', iconBg: 'bg-warning-tint text-on-warning-tint', prefix: 'ENG' },
  History: { icon: 'history_edu', iconBg: 'bg-warning-tint text-on-warning-tint', prefix: 'HIST' },
  Civics: { icon: 'menu_book', iconBg: 'bg-indigo-tint text-on-indigo-tint', prefix: 'CIV' },
};

export function CreateModuleView() {
  const { modules, educators, addModule, switchView, showToast } = useInstitution();

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Physics');
  const [grade, setGrade] = useState('Grade 12');
  const [semester, setSemester] = useState('Term 1 2026');
  const [credits, setCredits] = useState(4);
  const [author, setAuthor] = useState(educators[0]?.name || 'Dr. Dawit Tesfaye');
  const [lessons, setLessons] = useState(12);
  const [capacity, setCapacity] = useState(50);
  const [schedule, setSchedule] = useState('Mon, Wed - 2:00 PM');
  const [summary, setSummary] = useState('');

  const createAndRedirect = (status: ModuleStatus) => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      showToast('Please enter a module title before saving.', 'warning');
      return;
    }

    const meta = SUBJECT_ICON_MAP[subject] || SUBJECT_ICON_MAP.Physics;
    const nextCode = generateNextId(meta.prefix, modules.map((m) => m.code), 301);
    const newMod: AcademicModule = {
      id: nextCode,
      code: nextCode,
      title: trimmedTitle,
      schedule: schedule.trim() || 'Mon, Wed - 2:00 PM',
      subject,
      semester,
      grade,
      author,
      avatarBg: 'bg-indigo-tint text-on-indigo-tint',
      icon: meta.icon,
      iconBg: meta.iconBg,
      credits: Number(credits) || 3,
      learners: 0,
      capacity: Number(capacity) || 50,
      barColor: status === 'Under Review' ? 'bg-warning' : 'bg-light-border-strong',
      lessons: Number(lessons) || 10,
      status,
      summary:
        summary.trim() ||
        `${grade} ${subject} module covering core curriculum standards, worked examples, and formative checks.`,
    };

    addModule(newMod);
    if (status === 'Under Review') {
      showToast(`"${trimmedTitle}" (${nextCode}) submitted for academic review.`, 'success');
      switchView('content-review', 'Review Queue');
    } else {
      showToast(`"${trimmedTitle}" (${nextCode}) saved as draft.`, 'info');
      switchView('content-all', 'Content Catalogue');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createAndRedirect('Under Review');
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-9 font-bold tracking-tight text-light-on-surface">
            Create Academic Module
          </h1>
          <p className="text-base text-light-on-surface-secondary">
            Draft curriculum content and submit for academic review.
          </p>
        </div>
        <button
          type="button"
          onClick={() => switchView('content-all', 'Content Catalogue')}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded border border-light-border-strong bg-light-surface text-light-on-surface text-sm font-semibold hover:bg-light-surface-subtle whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Catalogue</span>
        </button>
      </section>

      <section className="bg-light-surface border border-light-border rounded-xl p-6">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1 md:col-span-2">
            <span className="text-sm font-semibold text-light-on-surface">Module Title *</span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Grade 12 Physics · Wave Optics"
              className="w-full h-[44px] px-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-light-on-surface">Subject *</span>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full h-[44px] px-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option>Physics</option>
              <option>Chemistry</option>
              <option>Mathematics</option>
              <option>Computer Science</option>
              <option>Biology</option>
              <option>English</option>
              <option>History</option>
              <option>Civics</option>
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-light-on-surface">Grade Level *</span>
            <select
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              className="w-full h-[44px] px-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option>Grade 12</option>
              <option>Grade 11</option>
              <option>Grade 10</option>
              <option>Grade 9</option>
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-light-on-surface">Lead Educator</span>
            <select
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              className="w-full h-[44px] px-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {educators.map((ed) => (
                <option key={ed.id} value={ed.name}>
                  {ed.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-light-on-surface">Semester</span>
            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="w-full h-[44px] px-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option>Term 1 2026</option>
              <option>Term 2 2026</option>
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-light-on-surface">Credit Hours</span>
            <input
              type="number"
              min={1}
              max={8}
              value={credits}
              onChange={(e) => setCredits(Number(e.target.value))}
              className="w-full h-[44px] px-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-light-on-surface">Lessons</span>
              <input
                type="number"
                min={1}
                max={40}
                value={lessons}
                onChange={(e) => setLessons(Number(e.target.value))}
                className="w-full h-[44px] px-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-light-on-surface">Seat Capacity</span>
              <input
                type="number"
                min={10}
                max={150}
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                className="w-full h-[44px] px-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1 md:col-span-2">
            <span className="text-sm font-semibold text-light-on-surface">Schedule</span>
            <input
              type="text"
              value={schedule}
              onChange={(e) => setSchedule(e.target.value)}
              placeholder="e.g. Mon, Wed - 2:00 PM"
              className="w-full h-[44px] px-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>

          <label className="flex flex-col gap-1 md:col-span-2">
            <span className="text-sm font-semibold text-light-on-surface">
              Learning Objectives
            </span>
            <textarea
              rows={4}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Key concepts, practice activities, and assessment criteria..."
              className="w-full p-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>

          <div className="md:col-span-2 flex flex-wrap items-center gap-3 pt-4 border-t border-light-border">
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover hover:text-on-primary-hover"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>Submit for Review</span>
            </button>
            <button
              type="button"
              onClick={() => createAndRedirect('Draft')}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded border border-light-border-strong bg-light-surface text-light-on-surface text-sm font-semibold hover:bg-light-surface-subtle"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>Save as Draft</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
