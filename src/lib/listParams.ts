import { z } from 'zod';

// URL → list query. A wrong or hand-edited value quietly falls back to the default
// (same limits as the backend's paginationQuery / searchQuery).
export const listParams = z.object({
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
  limit: z.coerce.number().int().min(1).max(100).catch(20),
  q: z.string().trim().min(2).max(100).optional().catch(undefined),
  sortBy: z.string().optional().catch(undefined),
  sortOrder: z.enum(['asc', 'desc']).catch('desc'),
});

export type Params = z.infer<typeof listParams> & Record<string, string | number | undefined>;

/** filters = extra URL keys passed through as-is (e.g. serviceId, status) */
export function readParams(sp: URLSearchParams, filters: string[] = []): Params {
  const base = listParams.parse(Object.fromEntries(sp));
  const extra = Object.fromEntries(filters.map((k) => [k, sp.get(k) ?? undefined]).filter(([, v]) => v));
  return { ...base, ...extra };
}

export const toQuery = (p: Record<string, unknown>) =>
  '?' +
  new URLSearchParams(
    Object.entries(p)
      .filter(([, v]) => v !== undefined && v !== '')
      .map(([k, v]) => [k, String(v)]),
  ).toString();

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** A filter id from the URL (?groupId=, ?categoryId=): anything else is left out instead of a 400 */
export const isUuid = (v: string | null | undefined) => !!v && UUID.test(v);
