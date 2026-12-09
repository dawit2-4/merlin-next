import React from "react";
import { AcademicUnavailable } from "@/features/dashboard/components/student/AcademicUnavailable";

export default function StudentAcademicProgressPage() {
  return (
    <AcademicUnavailable
      title="Academic Progress"
      description="Progress by subject and topic will appear here once academic content is published. There is no academic progress to show yet — progress on Skills & Interests courses is tracked on your enrollments instead."
    />
  );
}
