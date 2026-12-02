'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useInstitution } from '@/store/InstitutionContext';
import { generateNextId } from '@/utils/formatters';

export function CreateClassModal() {
  const {
    isCreateClassModalOpen,
    setIsCreateClassModalOpen,
    classes,
    educators,
    addClassSection,
    showToast,
  } = useInstitution();

  const [name, setName] = useState('');
  const [grade, setGrade] = useState('Grade 12');
  const [stream, setStream] = useState('Natural Science');
  const [homeroomEducator, setHomeroomEducator] = useState(educators[0]?.name || 'Dr. Dawit Tesfaye');
  const [room, setRoom] = useState('');
  const [capacity, setCapacity] = useState('45');

  useEffect(() => {
    if (educators.length > 0 && !educators.some((e) => e.name === homeroomEducator)) {
      setHomeroomEducator(educators[0].name);
    }
  }, [educators, homeroomEducator]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && isCreateClassModalOpen) {
        setIsCreateClassModalOpen(false);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isCreateClassModalOpen, setIsCreateClassModalOpen]);

  if (!isCreateClassModalOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const newId = generateNextId('CLS-', classes.map((c) => c.id), 100);
    addClassSection({
      id: newId,
      name: name.trim(),
      grade,
      stream,
      homeroomEducator,
      learnerCount: 0,
      capacity: Number(capacity) || 45,
      room: room.trim() || 'Academic Hall 201',
      schedule: 'Mon–Fri · 8:00 AM – 3:00 PM',
      status: 'Active',
    });
    setName('');
    setRoom('');
    setIsCreateClassModalOpen(false);
    showToast(`Class "${name.trim()}" created`, 'success');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="class-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-deep/60"
      onClick={(e) => {
        if (e.target === e.currentTarget) setIsCreateClassModalOpen(false);
      }}
    >
      <div className="w-full max-w-lg bg-light-surface rounded-2xl shadow-[0_12px_32px_rgba(15,23,42,0.18)] overflow-hidden border border-light-border">
        <header className="px-6 py-4 bg-chrome text-on-chrome flex items-center justify-between">
          <h2 id="class-modal-title" className="text-lg font-semibold text-on-chrome">
            Create Class Section
          </h2>
          <button
            type="button"
            onClick={() => setIsCreateClassModalOpen(false)}
            aria-label="Close modal"
            className="w-9 h-9 rounded text-chrome-muted hover:text-on-chrome flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-light-on-surface">Section Name *</span>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Grade 11 · Section B (Natural Science)"
              className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-light-on-surface">Grade Level</span>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option>Grade 12</option>
                <option>Grade 11</option>
                <option>Grade 10</option>
                <option>Grade 9</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-light-on-surface">Programme Stream</span>
              <select
                value={stream}
                onChange={(e) => setStream(e.target.value)}
                className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option>Natural Science</option>
                <option>Social Science</option>
                <option>STEM Prep</option>
                <option>Languages &amp; Civics</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-light-on-surface">Homeroom Educator</span>
              <select
                value={homeroomEducator}
                onChange={(e) => setHomeroomEducator(e.target.value)}
                className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              >
                {educators.map((ed) => (
                  <option key={ed.id} value={ed.name}>
                    {ed.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-light-on-surface">Capacity</span>
              <input
                type="number"
                min={10}
                max={80}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-light-on-surface">Room / Building</span>
            <input
              type="text"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="e.g. Science Hall 302"
              className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-light-border">
            <button
              type="button"
              onClick={() => setIsCreateClassModalOpen(false)}
              className="min-h-[44px] px-4 rounded border border-light-border-strong bg-light-surface text-light-on-surface text-sm font-semibold hover:bg-light-surface-subtle whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover hover:text-on-primary-hover whitespace-nowrap"
            >
              Create Class
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
