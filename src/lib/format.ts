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
