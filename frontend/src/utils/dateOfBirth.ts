// Date-of-birth validation for the learner onboarding forms.
//
// The backend rejects a learner profile without a date of birth
// (binding:"required" on CreateLearnerProfileRequest), so the forms must
// guarantee a real, complete date before submitting — never an invented
// fallback date.

/** True for a real calendar date (e.g. rejects 30 February) that is not in the future. */
export function isValidDateOfBirth(year: number, month: number, day: number): boolean {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return false;
  }
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return false;
  }
  return date.getTime() <= Date.now();
}

/** True for a "YYYY-MM-DD" string holding a real calendar date that is not in the future. */
export function isValidDateOfBirthString(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return false;
  return isValidDateOfBirth(Number(match[1]), Number(match[2]), Number(match[3]));
}

/**
 * Normalizes a stored date (YYYY-MM-DD or RFC3339) to the YYYY-MM-DD value
 * a date input needs. Returns "" for anything that does not start with a
 * YYYY-MM-DD date, so no invented value is ever prefilled.
 */
export function toDateInputValue(value?: string): string {
  if (!value) return "";
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(value.trim());
  return match ? match[1] : "";
}
