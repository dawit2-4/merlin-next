"use client";

import React, { useState, useEffect, useCallback, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/store/AuthContext";
import { ROUTES } from "@/constants/routes";

interface RequireRoleProps {
  role: "educator" | "student" | "parent" | "institution" | "admin";
  children: ReactNode;
  fallback?: string; // route to redirect to if unauthorized
}

export function RequireRole({
  role,
  children,
  fallback = "/",
}: RequireRoleProps) {
  const { isAuthenticated, activeRole } = useAuth();
  const router = useRouter();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push(ROUTES.LOGIN);
      return;
    }
    if (activeRole !== role) {
      router.push(fallback);
      return;
    }
    setChecked(true);
  }, [isAuthenticated, activeRole, router, role, fallback]);

  if (!checked) return null;

  return <>{children}</>;
}

export function RequireEducator({
  children,
  fallback = ROUTES.DASHBOARD,
}: {
  children: ReactNode;
  fallback?: string;
}) {
  return (
    <RequireRole role="educator" fallback={fallback}>
      {children}
    </RequireRole>
  );
}

export function RequireStudent({
  children,
  fallback = ROUTES.DASHBOARD,
}: {
  children: ReactNode;
  fallback?: string;
}) {
  return (
    <RequireRole role="student" fallback={fallback}>
      {children}
    </RequireRole>
  );
}
