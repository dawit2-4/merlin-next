'use client';

import React from 'react';
import { CheckCircle2, Clock, ShieldCheck, AlertCircle } from 'lucide-react';
import { LANGUAGE_LABELS } from '@/constants/initialData';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
}

const VERIFIED_BADGE_LABELS = new Set(
  Object.values(LANGUAGE_LABELS).map((l) => l.verifiedBadge)
);

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const padding = size === 'sm' ? 'px-2 py-0.5' : 'px-3 py-1';

  if (
    status === 'Verified' ||
    status === 'Verified Institution' ||
    VERIFIED_BADGE_LABELS.has(status) ||
    status === 'Published' ||
    status === 'Active'
  ) {
    const Icon =
      status === 'Verified Institution' || status === 'Verified' || VERIFIED_BADGE_LABELS.has(status)
        ? ShieldCheck
        : CheckCircle2;
    return (
      <span
        className={`inline-flex items-center gap-1 ${padding} rounded-full bg-success-tint text-on-success-tint text-xs font-medium whitespace-nowrap shrink-0`}
      >
        <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  if (status === 'Pending Review' || status === 'Under Review' || status === 'Full' || status === 'Scheduled') {
    return (
      <span
        className={`inline-flex items-center gap-1 ${padding} rounded-full bg-warning-tint text-on-warning-tint text-xs font-medium whitespace-nowrap shrink-0`}
      >
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  if (status === 'Inactive' || status === 'Suspended') {
    return (
      <span
        className={`inline-flex items-center gap-1 ${padding} rounded-full bg-error-tint text-on-error-tint text-xs font-medium whitespace-nowrap shrink-0`}
      >
        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 ${padding} rounded-full bg-light-border text-light-on-surface-secondary text-xs font-medium whitespace-nowrap shrink-0`}
    >
      <span>{status}</span>
    </span>
  );
}
