"use client";

import React from "react";
import { cn } from "@/utils/cn";

/**
 * Stitch status badge: an icon paired with a text label, never color alone.
 * Pill-shaped, tinted background with a high-contrast text variant.
 */
export type BadgeVariant =
  | "success"
  | "warning"
  | "error"
  | "indigo"
  | "primary"
  | "neutral";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  icon?: React.ReactNode;
}

const variantStyles: Record<BadgeVariant, string> = {
  success: "bg-success-tint text-on-success-tint",
  warning: "bg-warning-tint text-on-warning-tint",
  error: "bg-error-tint text-on-error-tint",
  indigo: "bg-indigo-tint text-on-indigo-tint",
  primary: "bg-primary-tint text-on-primary-tint",
  neutral: "bg-light-surface-subtle text-light-on-surface-secondary",
};

export const Badge: React.FC<BadgeProps> = ({
  variant = "neutral",
  icon,
  children,
  className = "",
  ...props
}) => (
  <span
    className={cn(
      "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium leading-none",
      variantStyles[variant],
      className,
    )}
    {...props}
  >
    {icon ? (
      <span className="flex-shrink-0 [&>svg]:w-3.5 [&>svg]:h-3.5" aria-hidden="true">
        {icon}
      </span>
    ) : null}
    <span>{children}</span>
  </span>
);

Badge.displayName = "Badge";
