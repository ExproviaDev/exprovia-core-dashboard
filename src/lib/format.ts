const dateFmt = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

/** ISO string → "3 Dec 2026, 10:15" in the user's own format, or "—" */
export const fmtDate = (v: string | null | undefined) => (v ? dateFmt.format(new Date(v)) : '—');

/** "Ann Lee" → "AL" */
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('') || '?';

const dayFmt = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });

/** A day, YYYY-MM-DD → "1 Mar 2027" with no time, read as UTC so it never moves a day; or "—" */
export const fmtDay = (v: string | null | undefined) =>
  v ? dayFmt.format(new Date(`${v.slice(0, 10)}T00:00:00Z`)) : '—';
