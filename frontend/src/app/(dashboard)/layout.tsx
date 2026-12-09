"use client";

import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { DashboardNavProvider } from "@/components/layout/DashboardNavContext";

/**
 * Dashboard route group layout. Every dashboard page sits inside the
 * shared Stitch app shell (dark sidebar, top bar, mobile drawer). Some
 * dashboard screens register their own in-screen navigation with the
 * shell; pages without their own views fall back to the role's real
 * routes. The admin area is not part of this group — it keeps its own login/shell.
 */
export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DashboardNavProvider>
      <AppShell>{children}</AppShell>
    </DashboardNavProvider>
  );
}
