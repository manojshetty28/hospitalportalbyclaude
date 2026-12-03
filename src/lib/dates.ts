/** The hospital's time zone; "today" for admission dates is the date there. */
export const HOSPITAL_TIME_ZONE = "Asia/Kolkata";

const isoDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: HOSPITAL_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Returns the current date at the hospital as an ISO date, for example `2026-11-30`. */
export function getTodayIsoDate(now: Date = new Date()): string {
  return isoDateFormatter.format(now);
}

/** Returns true for a real calendar date written as `YYYY-MM-DD`. */
export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}
