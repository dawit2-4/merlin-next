"use client";

import React from "react";
import { cn } from "@/utils/cn";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
  fullWidth?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      variant = "primary",
      size = "md",
      loading = false,
      icon,
      iconPosition = "left",
      fullWidth = false,
      className = "",
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      "inline-flex items-center justify-center font-semibold transition-all duration-150 ease-out rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]";

    // Stitch button styles. Primary is Brand Orange #FF7A00 with Dark Slate
    // #1E293B text (never white on orange); on hover it shifts to Deep
    // Orange #C2410C with white text and lifts 2px.
    const variantStyles = {
      primary:
        "bg-primary text-on-primary hover:bg-primary-hover hover:text-on-primary-hover hover:-translate-y-0.5 shadow-sm focus-visible:ring-primary/50",
      secondary:
        "bg-white text-light-on-surface border border-light-border-strong hover:bg-light-surface-subtle dark:bg-slate-900 dark:text-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 shadow-sm focus-visible:ring-slate-400/50",
      outline:
        "border border-light-border-strong dark:border-slate-700 bg-transparent text-light-on-surface-secondary dark:text-slate-300 hover:bg-light-surface-subtle dark:hover:bg-slate-800 focus-visible:ring-slate-400/50",
      ghost:
        "bg-transparent text-light-on-surface-secondary dark:text-slate-400 hover:bg-light-surface-subtle dark:hover:bg-slate-800 hover:text-light-on-surface dark:hover:text-white focus-visible:ring-slate-400/50",
      danger:
        "bg-error text-on-error hover:bg-[#B91C1C] shadow-sm focus-visible:ring-error/50",
    };

    const sizeStyles = {
      xs: "px-2.5 py-1.5 text-[10px] gap-1",
      sm: "px-3 py-1.5 text-xs gap-1.5",
      md: "min-h-[44px] px-4 py-2 text-sm gap-2",
      lg: "min-h-[44px] px-6 py-3 text-base gap-2",
      xl: "min-h-[48px] px-8 py-3.5 text-base gap-2.5",
    };

    const widthStyles = fullWidth ? "w-full" : "";

    return (
      <button
        ref={ref}
        className={cn(baseStyles, variantStyles[variant], sizeStyles[size], widthStyles, className)}
        disabled={disabled || loading}
        {...props}
      >
        {loading && (
          <svg
            className="animate-spin h-4 w-4"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="3"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        )}
        {!loading && icon && iconPosition === "left" && (
          <span className="flex-shrink-0" aria-hidden="true">{icon}</span>
        )}
        <span>{children}</span>
        {!loading && icon && iconPosition === "right" && (
          <span className="flex-shrink-0" aria-hidden="true">{icon}</span>
        )}
      </button>
    );
  }
);

Button.displayName = "Button";