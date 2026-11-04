"use client";

import React, { useState, useEffect } from "react";
import { StudentDashboardScreen } from "@/features/dashboard/components/StudentDashboardScreen";
import { ParentDashboardScreen } from "@/features/dashboard/components/ParentDashboardScreen";
import { EducatorDashboardScreen } from "@/features/dashboard/components/EducatorDashboardScreen";

export default function DashboardPage() {
  const [role, setRole] = useState<string>("student");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlRole = params.get("role");

      if (urlRole && ["student", "parent", "educator"].includes(urlRole)) {
        setRole(urlRole);
        localStorage.setItem("adadinext_active_role", urlRole);
      } else {
        const savedRole = localStorage.getItem("adadinext_active_role");
        if (savedRole && ["student", "parent", "educator"].includes(savedRole)) {
          setRole(savedRole);
        }
      }
    }
  }, []);

  if (!mounted) {
    return <div className="min-h-screen bg-slate-50" />;
  }

  if (role === "parent") {
    return <ParentDashboardScreen />;
  }

  if (role === "educator") {
    return <EducatorDashboardScreen />;
  }

  return <StudentDashboardScreen />;
}
