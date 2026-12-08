"use client";

import React from "react";
import { cn } from "@/utils/cn";
import { X, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";

interface ConfirmationModalProps {
  /** Whether the modal is open */
  isOpen: boolean;
  /** Callback when modal is closed (either confirm or cancel) */
  onClose: () => void;
  /** Callback when user confirms the action */
  onConfirm: () => void | Promise<void>;
  /** Modal title */
  title: string;
  /** Main message/description */
  message: string;
  /** Optional list of items to show (e.g., validation errors or incomplete requirements) */
  items?: string[];
  /** Label for the confirm button */
  confirmLabel?: string;
  /** Label for the cancel button */
  cancelLabel?: string;
  /** Color theme for the confirm button */
  variant?: "danger" | "primary" | "success";
  /** Whether the confirm action is in progress */
  loading?: boolean;
  /** Whether to show the cancel button */
  showCancel?: boolean;
  /** Optional icon to display */
  icon?: "warning" | "info" | "success" | "error";
  /** Custom className for the modal container */
  className?: string;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  items,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "primary",
  loading = false,
  showCancel = true,
  icon = "warning",
  className = "",
}) => {
  if (!isOpen) return null;

  const getIcon = () => {
    switch (icon) {
      case "warning":
        return (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-400">
            <AlertCircle size={24} />
          </div>
        );
      case "error":
        return (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-400">
            <AlertCircle size={24} />
          </div>
        );
      case "success":
        return (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400">
            <CheckCircle2 size={24} />
          </div>
        );
      case "info":
      default:
        return (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400">
            <AlertCircle size={24} />
          </div>
        );
    }
  };

  const getConfirmButtonClass = () => {
    const base = "px-5 py-2.5 rounded-xl text-sm font-bold transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2";
    switch (variant) {
      case "danger":
        return `${base} bg-red-600 text-white hover:bg-red-700 shadow-md shadow-red-500/20`;
      case "success":
        return `${base} bg-success-solid text-white hover:bg-emerald-700 shadow-md shadow-emerald-500/20`;
      case "primary":
      default:
        return `${base} bg-[#FF7A00] text-[#1E293B] hover:bg-[#FF8C1A] shadow-md shadow-orange-500/20`;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      onClose();
    }
  };

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 flex items-center justify-center p-4",
        "bg-black/40 backdrop-blur-sm animate-fade-in",
        className
      )}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirmation-modal-title"
      onKeyDown={handleKeyDown}
    >
      <div
        className={cn(
          "w-full max-w-md rounded-[16px] border border-slate-200 bg-white shadow-2xl",
          "dark:border-slate-800 dark:bg-slate-900",
          "animate-slide-up"
        )}
      >
        <div className="flex items-start justify-between p-5 sm:p-6">
          <div className="flex items-start gap-4">
            {getIcon()}
            <div className="flex-1 min-w-0">
              <h2
                id="confirmation-modal-title"
                className="text-lg font-bold text-slate-900 dark:text-white"
              >
                {title}
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                {message}
              </p>
              {items && items.length > 0 && (
                <ul className="mt-3 space-y-1.5" role="list">
                  {items.map((item, index) => (
                    <li
                      key={index}
                      className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300"
                    >
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300 disabled:opacity-50"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <div className="border-t border-slate-100 p-4 sm:p-5 dark:border-slate-800">
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            {showCancel && (
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold transition-colors hover:bg-slate-50 active:scale-[0.98] disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {cancelLabel}
              </button>
            )}
            <button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              className={getConfirmButtonClass()}
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              {!loading && confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// CSS animations (these should be in your global CSS or tailwind config)
// @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
// @keyframes slide-up { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
// .animate-fade-in { animation: fade-in 150ms ease-out; }
// .animate-slide-up { animation: slide-up 200ms ease-out; }