'use client';

import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-react';
import { useInstitution } from '@/store/InstitutionContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useInstitution();

  return (
    <div
      aria-live="polite"
      className="fixed top-4 end-4 z-50 flex flex-col gap-2 pointer-events-none max-w-sm w-full"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const isSuccess = toast.type === 'success';
          const isError = toast.type === 'error';
          const isWarn = toast.type === 'warning';

          const styleClass = isSuccess
            ? 'bg-success-solid text-on-success-solid'
            : isError
              ? 'bg-error text-on-error'
              : isWarn
                ? 'bg-warning text-white'
                : 'bg-chrome text-on-chrome';

          const Icon = isSuccess
            ? CheckCircle2
            : isError
              ? XCircle
              : isWarn
                ? AlertTriangle
                : Info;

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className={`pointer-events-auto px-4 py-3 rounded shadow-[0_12px_32px_rgba(15,23,42,0.18)] text-sm font-semibold flex items-center justify-between gap-3 ${styleClass}`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{toast.message}</span>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="opacity-80 hover:opacity-100 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
