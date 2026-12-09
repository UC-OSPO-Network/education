// Where a lesson we created has been taught. Dependency-free so client
// components (LessonCard) can import it.

export type TaughtEvent = {
  event: string;
  organization?: string;
  /** ISO 'YYYY-MM' or 'YYYY-MM-DD'. */
  date: string;
  audience?: string;
  url?: string;
};

/** Newest first. */
export function sortTaughtEvents(events: TaughtEvent[]): TaughtEvent[] {
  return [...events].sort((a, b) => b.date.localeCompare(a.date));
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** '2026-02' -> 'Feb 2026'. Falls back to the raw string if it does not parse. */
export function formatTaughtDate(date: string): string {
  const m = /^(\d{4})-(\d{2})/.exec(date);
  if (!m) return date;
  const month = MONTHS[Number(m[2]) - 1];
  return month ? `${month} ${m[1]}` : date;
}

/** 'UC Carpentries workshop series, UC OSPO Network' style label. */
export function formatTaughtLabel(e: TaughtEvent): string {
  return [e.event, e.organization].filter(Boolean).join(', ');
}
