"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { NavItem } from "@/config/navigation";

/**
 * Lets a dashboard screen publish its in-screen navigation (its tab keys)
 * to the AppShell rendered by the `(dashboard)` layout, without the layout
 * needing to know the screen's internal state. The screen keeps owning its
 * view state; the shell only renders the nav and calls back into it.
 */
export interface DashboardNavState {
  items: NavItem[];
  activeKey: string;
  onSelect: (key: string) => void;
  /** Optional page title shown in the shell breadcrumb. */
  title?: string;
}

interface DashboardNavContextValue {
  nav: DashboardNavState | null;
  registerNav: (next: DashboardNavState | null) => void;
}

const DashboardNavContext = createContext<DashboardNavContextValue | undefined>(
  undefined,
);

function navSignature(nav: DashboardNavState | null): string {
  if (!nav) return "null";
  return [
    nav.activeKey,
    nav.title ?? "",
    ...nav.items.map((item) => item.key),
  ].join("|");
}

export const DashboardNavProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [nav, setNav] = useState<DashboardNavState | null>(null);
  const navRef = useRef<DashboardNavState | null>(null);
  const signatureRef = useRef<string>("null");

  const registerNav = useCallback((next: DashboardNavState | null) => {
    const signature = navSignature(next);
    if (signature === signatureRef.current) {
      // Same nav identity — only refresh the callback reference so the
      // shell always calls the screen's latest handler.
      navRef.current = next;
      return;
    }
    signatureRef.current = signature;
    navRef.current = next;
    setNav(next);
  }, []);

  const value = useMemo(
    () => ({ nav, registerNav }),
    [nav, registerNav],
  );

  return (
    <DashboardNavContext.Provider value={value}>
      {children}
    </DashboardNavContext.Provider>
  );
};

export function useDashboardNavContext(): DashboardNavContextValue {
  const context = useContext(DashboardNavContext);
  if (!context) {
    throw new Error(
      "useDashboardNavContext must be used within DashboardNavProvider",
    );
  }
  return context;
}

/**
 * Register a screen's navigation with the shell. Pass `null` to unregister.
 * The registration updates only when the nav identity (items, active key,
 * title) changes, so re-renders do not loop.
 *
 * Screens rendered outside the `(dashboard)` layout — e.g. the dashboard
 * preview step in the onboarding flow — have no provider; registration is
 * simply a no-op there instead of crashing.
 */
export function useDashboardNav(config: DashboardNavState | null): void {
  const context = useContext(DashboardNavContext);
  const registerNav = context?.registerNav;
  const configRef = useRef(config);
  configRef.current = config;
  const signature = navSignature(config);

  useEffect(() => {
    if (!registerNav) return;
    registerNav(configRef.current);
    // Re-register when the nav identity changes; the ref always holds the
    // latest config, so the shell's callback never goes stale.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, registerNav]);

  useEffect(() => {
    if (!registerNav) return;
    return () => registerNav(null);
  }, [registerNav]);
}
