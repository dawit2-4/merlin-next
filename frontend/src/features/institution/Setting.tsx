'use client';

import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { useInstitution } from '@/store/InstitutionContext';
import type { LanguageCode } from '@/types/institution';

export function SettingsView() {
  const { institution, updateInstitution, language, setLanguage, showToast } = useInstitution();

  const [academicYear, setAcademicYear] = useState(institution.academicYear);
  const [currentTerm, setCurrentTerm] = useState(institution.currentTerm);
  const [reviewSlaHours, setReviewSlaHours] = useState(institution.reviewSlaHours);
  const [autoApproveVerifiedEducators, setAutoApproveVerifiedEducators] = useState(
    institution.autoApproveVerifiedEducators
  );
  const [emailAlertsEnabled, setEmailAlertsEnabled] = useState(institution.emailAlertsEnabled);
  const [smsGuardianAlerts, setSmsGuardianAlerts] = useState(institution.smsGuardianAlerts);

  useEffect(() => {
    setAcademicYear(institution.academicYear);
    setCurrentTerm(institution.currentTerm);
    setReviewSlaHours(institution.reviewSlaHours);
    setAutoApproveVerifiedEducators(institution.autoApproveVerifiedEducators);
    setEmailAlertsEnabled(institution.emailAlertsEnabled);
    setSmsGuardianAlerts(institution.smsGuardianAlerts);
  }, [institution]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateInstitution({
      academicYear,
      currentTerm,
      reviewSlaHours: Number(reviewSlaHours) || 24,
      autoApproveVerifiedEducators,
      emailAlertsEnabled,
      smsGuardianAlerts,
    });
    showToast('Institution preferences saved.', 'success');
  };

  return (
    <div className="flex flex-col gap-6">
      <section>
        <h1 className="text-[28px] leading-9 font-bold tracking-tight text-light-on-surface">
          Institution Settings
        </h1>
        <p className="text-base text-light-on-surface-secondary">
          Configure academic calendar defaults, review SLAs, language preferences, and guardian
          alerts.
        </p>
      </section>

      <section className="bg-light-surface border border-light-border rounded-xl p-6 max-w-3xl">
        <form onSubmit={handleSave} className="flex flex-col gap-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-light-on-surface">Academic Year</span>
              <input
                type="text"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full h-[44px] px-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-light-on-surface">Active Term</span>
              <select
                value={currentTerm}
                onChange={(e) => setCurrentTerm(e.target.value)}
                className="w-full h-[44px] px-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="Term 1 2026">Term 1 2026</option>
                <option value="Term 2 2026">Term 2 2026</option>
                <option value="Term 3 2026">Term 3 2026</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-light-on-surface">
                Review Queue SLA (Hours)
              </span>
              <input
                type="number"
                min={4}
                max={168}
                value={reviewSlaHours}
                onChange={(e) => setReviewSlaHours(Number(e.target.value))}
                className="w-full h-[44px] px-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-light-on-surface">Portal Language</span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="w-full h-[44px] px-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="en">English (EN)</option>
                <option value="am">Amharic · አማርኛ (AM)</option>
                <option value="om">Afaan Oromoo (OM)</option>
                <option value="ti">Tigrigna · ትግርኛ (TI)</option>
                <option value="ar">Arabic · العربية (AR RTL)</option>
              </select>
            </label>
          </div>

          <div className="flex flex-col gap-3 pt-4 border-t border-light-border">
            <h2 className="text-base font-bold text-light-on-surface">
              Workflow &amp; Notification Controls
            </h2>

            <label className="flex items-start justify-between gap-4 p-3 rounded-lg bg-light-surface-subtle border border-light-border cursor-pointer">
              <div>
                <span className="text-sm font-semibold text-light-on-surface block">
                  Auto-publish from verified department leads
                </span>
                <span className="text-xs text-light-on-surface-secondary">
                  Bypass secondary queue for modules submitted by Verified Senior Educators.
                </span>
              </div>
              <input
                type="checkbox"
                checked={autoApproveVerifiedEducators}
                onChange={(e) => setAutoApproveVerifiedEducators(e.target.checked)}
                className="w-4 h-4 mt-1 rounded border-light-border-strong text-primary focus:ring-primary"
              />
            </label>

            <label className="flex items-start justify-between gap-4 p-3 rounded-lg bg-light-surface-subtle border border-light-border cursor-pointer">
              <div>
                <span className="text-sm font-semibold text-light-on-surface block">
                  Email SLA &amp; Compliance Alerts
                </span>
                <span className="text-xs text-light-on-surface-secondary">
                  Notify institutional administrators when review items exceed 75% of SLA window.
                </span>
              </div>
              <input
                type="checkbox"
                checked={emailAlertsEnabled}
                onChange={(e) => setEmailAlertsEnabled(e.target.checked)}
                className="w-4 h-4 mt-1 rounded border-light-border-strong text-primary focus:ring-primary"
              />
            </label>

            <label className="flex items-start justify-between gap-4 p-3 rounded-lg bg-light-surface-subtle border border-light-border cursor-pointer">
              <div>
                <span className="text-sm font-semibold text-light-on-surface block">
                  SMS Guardian Attendance Alerts
                </span>
                <span className="text-xs text-light-on-surface-secondary">
                  Send automated daily attendance summaries to emergency guardian contacts.
                </span>
              </div>
              <input
                type="checkbox"
                checked={smsGuardianAlerts}
                onChange={(e) => setSmsGuardianAlerts(e.target.checked)}
                className="w-4 h-4 mt-1 rounded border-light-border-strong text-primary focus:ring-primary"
              />
            </label>
          </div>

          <div className="pt-4 border-t border-light-border flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 rounded bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover hover:text-on-primary-hover"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>Save Preferences</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
