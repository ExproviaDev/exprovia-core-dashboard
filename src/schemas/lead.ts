// Rules from exprovia-core-backend src/validators/lead.validator.ts (leadListQuery)
import { z } from 'zod';

export const LEAD_STATUS = ['NEW', 'PROCESSED', 'ARCHIVED'] as const;
export const SYNC_STATUS = ['PENDING', 'SYNCED', 'FAILED', 'SKIPPED'] as const;
export type LeadStatus = (typeof LEAD_STATUS)[number];
export type SyncStatus = (typeof SYNC_STATUS)[number];

/** A real calendar day: "2026-13-01" or "2026-02-30" pass the pattern but are not days */
const isDay = (v: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [y, m, d] = v.split('-').map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
};
const day = z.string().refine(isDay).optional();

/** The filter bar, read from the URL. A wrong or hand-edited value is dropped, not an error,
 *  except "to" before "from": that one the person must see and fix. */
export const leadFilters = z
  .object({
    siteId: z.string().uuid().optional().catch(undefined),
    status: z.enum(LEAD_STATUS).optional().catch(undefined),
    syncStatus: z.enum(SYNC_STATUS).optional().catch(undefined),
    canEmail: z.enum(['yes', 'no']).optional().catch(undefined),
    from: day.catch(undefined),
    to: day.catch(undefined),
  })
  .refine((f) => !f.from || !f.to || f.from <= f.to, {
    message: '"To" must be on or after "From"',
    path: ['to'],
  });
export type LeadFilters = z.infer<typeof leadFilters>;

/** "2026-12-01" + "00:00:00" → that moment in the person's own time zone, as UTC ISO.
 *  (A plain "…Z" would be UTC days: in Dhaka a lead at 03:00 would fall on the day before.) */
// DataTable maps the raw URL through toLeadQuery, so a bad day must not throw (it used to crash the page)
const localMoment = (d: string, time: string) =>
  isDay(d) ? new Date(`${d}T${time}`).toISOString() : undefined;

/** The backend reads a date as a moment: send the start of "from" and the very end of "to",
 *  so a lead at 23:59 on the "to" day is still in the list. */
export const toLeadQuery = (f: Record<string, unknown>): Record<string, unknown> => ({
  ...f,
  from: f.from ? localMoment(String(f.from), '00:00:00.000') : undefined,
  to: f.to ? localMoment(String(f.to), '23:59:59.999') : undefined,
});
