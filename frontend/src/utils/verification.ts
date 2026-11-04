import { CertificateRequirement } from "@/types/verification";

/**
 * Calculates the required verification document based on the learner's grade level.
 * For example:
 * - Grade 6 -> "Grade 5 Certificate"
 * - Grade 1 -> "Kindergarten / Early Childhood Certificate"
 * - Grade 12 -> "Grade 11 Certificate"
 */
export function getRequiredCertificate(gradeLevel: string): CertificateRequirement {
  if (!gradeLevel) {
    return {
      certificateName: "Prior Grade Completion Certificate",
      description: "Upload your latest official school certificate or report card for verification.",
      priorGrade: "Previous Grade",
    };
  }

  const match = gradeLevel.trim().match(/Grade\s*(\d+)/i);
  if (match) {
    const num = parseInt(match[1], 10);
    if (num <= 1) {
      return {
        certificateName: "Kindergarten / Early Childhood Certificate",
        description: "Upload kindergarten completion certificate or birth certificate for Grade 1 enrollment verification.",
        priorGrade: "Kindergarten",
      };
    }
    const priorNum = num - 1;
    return {
      certificateName: `Grade ${priorNum} Certificate`,
      description: `Please upload your official Grade ${priorNum} completion certificate or report card to verify your ${gradeLevel} enrollment.`,
      priorGrade: `Grade ${priorNum}`,
    };
  }

  return {
    certificateName: `${gradeLevel} Prerequisite Certificate`,
    description: `Upload prior completion certificate or official report card for ${gradeLevel} enrollment verification.`,
    priorGrade: "Prerequisite",
  };
}
