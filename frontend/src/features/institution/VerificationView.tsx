'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, FileCheck2, ShieldCheck } from 'lucide-react';
import { useInstitution } from '@/store/InstitutionContext';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function VerificationView() {
  const { institution, updateInstitution, showToast } = useInstitution();

  const [name, setName] = useState(institution.name);
  const [ministryLicense, setMinistryLicense] = useState(institution.ministryLicense);
  const [charterValidThrough, setCharterValidThrough] = useState(institution.charterValidThrough);
  const [region, setRegion] = useState(institution.region);

  useEffect(() => {
    setName(institution.name);
    setMinistryLicense(institution.ministryLicense);
    setCharterValidThrough(institution.charterValidThrough);
    setRegion(institution.region);
  }, [institution]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateInstitution({
      name: name.trim() || institution.name,
      ministryLicense: ministryLicense.trim() || institution.ministryLicense,
      charterValidThrough: charterValidThrough.trim() || institution.charterValidThrough,
      region: region.trim() || institution.region,
    });
    showToast('Institution verification dossier updated.', 'success');
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-9 font-bold tracking-tight text-light-on-surface">
            Profile &amp; Verification
          </h1>
          <p className="text-base text-light-on-surface-secondary">
            Manage official institutional identity, Ministry license, and accreditation renewal.
          </p>
        </div>
        <StatusBadge status="Verified Institution" />
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Credential Summary */}
        <article className="lg:col-span-5 bg-light-surface border border-light-border rounded-xl p-6 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <span className="w-12 h-12 rounded-xl bg-success-tint text-on-success-tint flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" aria-hidden="true" />
            </span>
            <div>
              <p className="font-mono text-xs text-light-on-surface-muted tabular-nums">
                {institution.institutionId}
              </p>
              <h2 className="text-lg font-bold text-light-on-surface">{institution.name}</h2>
            </div>
          </div>

          <div className="divide-y divide-light-border text-sm">
            <div className="py-2.5 flex items-center justify-between gap-2">
              <span className="text-light-on-surface-secondary">Ministry License</span>
              <span className="font-mono font-semibold text-light-on-surface tabular-nums">
                {institution.ministryLicense}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-2">
              <span className="text-light-on-surface-secondary">Charter Valid Through</span>
              <span className="font-semibold text-light-on-surface">
                {institution.charterValidThrough}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-2">
              <span className="text-light-on-surface-secondary">Jurisdiction</span>
              <span className="font-semibold text-light-on-surface">{institution.region}</span>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-2">
              <span className="text-light-on-surface-secondary">Compliance Status</span>
              <span className="inline-flex items-center gap-1 text-success font-semibold">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>In Good Standing</span>
              </span>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-light-surface-subtle border border-light-border flex items-start gap-2.5 text-xs text-light-on-surface-secondary">
            <FileCheck2 className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              National curriculum audit passed for Academic Year {institution.academicYear}. Next
              periodic inspection scheduled before charter expiry.
            </span>
          </div>
        </article>

        {/* Right: Editable Charter & Profile Form */}
        <article className="lg:col-span-7 bg-light-surface border border-light-border rounded-xl p-6">
          <h2 className="text-lg font-bold text-light-on-surface mb-4">
            Update Accreditation &amp; Profile Details
          </h2>
          <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="text-sm font-semibold text-light-on-surface">
                Official Institution Name
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-[44px] px-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-light-on-surface">
                Ministry License Number
              </span>
              <input
                type="text"
                required
                value={ministryLicense}
                onChange={(e) => setMinistryLicense(e.target.value)}
                className="w-full h-[44px] px-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm font-mono text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-light-on-surface">
                Charter Valid Through
              </span>
              <input
                type="text"
                required
                value={charterValidThrough}
                onChange={(e) => setCharterValidThrough(e.target.value)}
                className="w-full h-[44px] px-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </label>

            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="text-sm font-semibold text-light-on-surface">Region / Location</span>
              <input
                type="text"
                required
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full h-[44px] px-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </label>

            <div className="sm:col-span-2 pt-3 border-t border-light-border flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 rounded bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover hover:text-on-primary-hover"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>Save Verification Details</span>
              </button>
            </div>
          </form>
        </article>
      </section>
    </div>
  );
}
