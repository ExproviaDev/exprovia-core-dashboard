export const ENTITY_TYPES = ['SERVICE', 'SERVICE_CATEGORY', 'LOCATION', 'CASE_STUDY'] as const;
export type EntityType = (typeof ENTITY_TYPES)[number];

export const TYPE_LABEL: Record<EntityType, string> = {
  SERVICE: 'Services',
  SERVICE_CATEGORY: 'Main services',
  LOCATION: 'City pages',
  CASE_STUDY: 'Case studies',
};

/** Where the "Attach" picker gets its options (the content's own admin list) */
export const SOURCE: Record<EntityType, string> = {
  SERVICE: '/services',
  SERVICE_CATEGORY: '/service-categories', // not paged and no search: filtered in the picker
  LOCATION: '/locations',
  CASE_STUDY: '/case-studies',
};

/** One row of the picker, whatever the content type */
export type SourceRow = {
  id: string;
  title?: string;
  name?: string;
  localizedTitle?: string;
  slug?: string;
  fullSlug?: string;
};
export const optionLabel = (r: SourceRow) => ({
  title: r.title ?? r.localizedTitle ?? r.name ?? '(no title)',
  slug: r.slug ?? r.fullSlug ?? '',
});

/** Main services work differently: a row limits it to its websites, so there is no order or featured */
export const isMainService = (t: EntityType) => t === 'SERVICE_CATEGORY';

/** ?entityType= from the URL; anything else → SERVICE */
export const readType = (v: string | null): EntityType =>
  (ENTITY_TYPES as readonly string[]).includes(v ?? '') ? (v as EntityType) : 'SERVICE';

/** Move one item: ↑ = move(ids, i, i - 1). Out-of-range moves return the list unchanged. */
export function move<T>(arr: T[], from: number, to: number) {
  if (from < 0 || from >= arr.length || to < 0 || to >= arr.length) return [...arr];
  const a = [...arr];
  const [x] = a.splice(from, 1);
  a.splice(to, 0, x!);
  return a;
}
