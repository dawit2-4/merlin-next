"use client";

import React from "react";
import { cn } from "@/utils/cn";

/**
 * Stitch input field: 40px height, 1px border-strong, 8px radius,
 * primary focus ring. Label above, optional hint and error text below.
 */
export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  icon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, hint, error, icon, id, className = "", ...props }, ref) => {
    const inputId = id || props.name;
    return (
      <div className="w-full">
        {label ? (
          <label
            htmlFor={inputId}
            className="block text-sm font-semibold text-light-on-surface mb-1.5"
          >
            {label}
          </label>
        ) : null}
        <div className="relative">
          {icon ? (
            <span
              className="absolute start-3 top-1/2 -translate-y-1/2 text-light-on-surface-muted pointer-events-none [&>svg]:w-[18px] [&>svg]:h-[18px]"
              aria-hidden="true"
            >
              {icon}
            </span>
          ) : null}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              "w-full h-10 rounded-lg bg-white border text-sm text-light-on-surface placeholder:text-light-on-surface-muted focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-colors",
              icon ? "ps-10 pe-3" : "px-3",
              error
                ? "border-error focus:ring-error"
                : "border-light-border-strong",
              className,
            )}
            aria-invalid={!!error}
            {...props}
          />
        </div>
        {error ? (
          <p className="mt-1.5 text-xs font-medium text-error" role="alert">
            {error}
          </p>
        ) : hint ? (
          <p className="mt-1.5 text-xs text-light-on-surface-muted">{hint}</p>
        ) : null}
      </div>
    );
  },
);

Input.displayName = "Input";
