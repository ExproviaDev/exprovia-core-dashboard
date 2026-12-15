export const ENTITY_TYPES = [
  'SERVICE',
  'SERVICE_CATEGORY',
  'LOCATION',
  'CASE_STUDY',
  'WORK',
  'SOLUTION_GROUP',
  'SOLUTION',
  'INSIGHT',
  'REVIEW',
] as const;
export type EntityType = (typeof ENTITY_TYPES)[number];

export const TYPE_LABEL: Record<EntityType, string> = {
  SERVICE: 'Services',
  SERVICE_CATEGORY: 'Service categories',
  LOCATION: 'City pages',
  CASE_STUDY: 'Case studies',
  WORK: 'Work',
  SOLUTION_GROUP: 'Solution categories',
  SOLUTION: 'Solutions',
  INSIGHT: 'Insights',
  REVIEW: 'Reviews',
};

/** Where the "Attach" picker gets its options (the content's own admin list) */
export const SOURCE: Record<EntityType, string> = {
  SERVICE: '/services',
  SERVICE_CATEGORY: '/service-categories', // not paged and no search: filtered in the picker
  LOCATION: '/locations',
  CASE_STUDY: '/case-studies',
  WORK: '/work',
  SOLUTION_GROUP: '/solution-groups', // not paged and no search: filtered in the picker
  SOLUTION: '/solutions',
  INSIGHT: '/insights',
  REVIEW: '/reviews',
};

/** One row of the picker, whatever the content type */
export type SourceRow = {
  id: string;
  title?: string;
  /** case studies: the card headline */
  headline?: string;
  client?: string;
  name?: string;
  localizedTitle?: string;
  slug?: string;
  fullSlug?: string;
};
export const optionLabel = (r: SourceRow) => ({
  title:
    r.title ??
    (r.client && r.headline ? `${r.client}: ${r.headline}` : undefined) ??
    r.localizedTitle ??
    r.name ??
    '(no title)',
  slug: r.slug ?? r.fullSlug ?? '',
});

/** Service categories: only the ones on the list show on the website; Featured = the home page cards */
export const isMainService = (t: EntityType) => t === 'SERVICE_CATEGORY';

/** Lists without search on the server (short): the picker filters them itself */
export const searchesHere = (t: EntityType) => t === 'SERVICE_CATEGORY' || t === 'SOLUTION_GROUP';

/** Work has no Featured switch here: a work item's own Featured (its editor) marks it on /work */
export const hasFeatured = (t: EntityType) => t !== 'WORK';

/** What the Featured switch means for each list */
export const featuredLabel = (t: EntityType) =>
  t === 'SOLUTION_GROUP'
    ? 'On the home page'
    : t === 'SOLUTION'
      ? 'Most requested'
      : t === 'INSIGHT'
        ? 'Editor’s pick'
        : t === 'REVIEW'
          ? 'On the home page'
          : 'Featured';

/** How many items one website may feature (the backend says 400 FEATURED_LIMIT past it); null = no limit */
export const featuredLimit = (t: EntityType): number | null =>
  t === 'REVIEW' ? 6 : t === 'INSIGHT' ? 1 : null;

/** Insights only: how many articles one website shows on its home page (400 HOME_LIMIT past it) */
export const HOME_LIMIT = 6;
/** Only insights have the "On the home page" switch (reviews use Featured for it) */
export const hasHomeSwitch = (t: EntityType) => t === 'INSIGHT';

/** The toast when a switch cannot go on: the website already has as many as it may */
export function limitToast(t: EntityType, which: 'featured' | 'home') {
  if (which === 'home')
    return {
      title: 'The home page is full',
      message: `At most ${HOME_LIMIT} articles can be on the home page of one website. Turn one off first, then turn this one on.`,
    };
  if (t === 'INSIGHT')
    return {
      title: 'There is already an Editor’s pick',
      message:
        'Only 1 article can be the Editor’s pick on one website. Turn the other one off first, then turn this one on.',
    };
  return {
    title: 'The home page is full',
    message: `At most ${featuredLimit(t) ?? 6} reviews can be on the home page of one website. Turn one off first, then turn this one on.`,
  };
}

/** ?entityType= from the URL; anything else → SERVICE */
export const readType = (v: string | null): EntityType =>
  (ENTITY_TYPES as readonly string[]).includes(v ?? '') ? (v as EntityType) : 'SERVICE';

/**
 * The toast when an article that is not live is made the Editor’s pick or put on the home page (the server
 * says 400 on isFeatured / isOnHome): only live articles can be either.
 */
export function notLiveToast(which: 'featured' | 'home') {
  const where = which === 'home' ? 'on the home page' : 'the Editor’s pick';
  return {
    title: 'This article is not live',
    message: `Only live articles can be ${where}. Put it live in its editor first, then turn this on.`,
  };
}

/** Move one item: ↑ = move(ids, i, i - 1). Out-of-range moves return the list unchanged. */
export function move<T>(arr: T[], from: number, to: number) {
  if (from < 0 || from >= arr.length || to < 0 || to >= arr.length) return [...arr];
  const a = [...arr];
  const [x] = a.splice(from, 1);
  a.splice(to, 0, x!);
  return a;
}
