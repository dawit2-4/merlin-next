import React from "react";
import type { Metadata } from "next";
import { InstitutionPortalDashboard } from "@/features/institution/components/InstitutionPortalDashboard";

export const metadata: Metadata = {
  title: "AdadiNext — Institution Overview Dashboard",
  description:
    "Institution Overview Dashboard and Academic Management Portal for Addis Ababa Science & Technology Academy.",
  openGraph: {
    title: "AdadiNext — Institution Overview Dashboard",
    description:
      "Institution Overview Dashboard and Academic Management Portal for Addis Ababa Science & Technology Academy.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "AdadiNext — Institution Overview Dashboard",
    description:
      "Institution Overview Dashboard and Academic Management Portal for Addis Ababa Science & Technology Academy.",
  },
};

export default function InstitutionDashboardPage() {
  return <InstitutionPortalDashboard />;
}
