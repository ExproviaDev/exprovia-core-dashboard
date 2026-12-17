export const ENTITY_TYPES = [
  'SERVICE',
  'SERVICE_CATEGORY',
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
  slug?: string;
};
export const optionLabel = (r: SourceRow) => ({
  title:
    r.title ?? (r.client && r.headline ? `${r.client}: ${r.headline}` : undefined) ?? r.name ?? '(no title)',
  slug: r.slug ?? '',
});

/** Service categories: only the ones on the list show on the website; Featured = the home page cards */
export const isMainService = (t: EntityType) => t === 'SERVICE_CATEGORY';

/** Lists without search on the server (short): the picker filters them itself */
export const searchesHere = (t: EntityType) => t === 'SERVICE_CATEGORY' || t === 'SOLUTION_GROUP';

/** Every list has the Featured switch (for Work it puts a project on the home page) */
export const hasFeatured = (_t: EntityType) => true;

/** What the Featured switch means for each list */
export const featuredLabel = (t: EntityType) =>
  t === 'SOLUTION_GROUP'
    ? 'On the home page'
    : t === 'SOLUTION'
      ? 'Most requested'
      : t === 'INSIGHT'
        ? 'Editor’s pick'
        : t === 'REVIEW' || t === 'WORK'
          ? 'On the home page'
          : 'Featured';

/** How many items one website may feature (the backend says 400 FEATURED_LIMIT past it); null = no limit */
export const featuredLimit = (t: EntityType): number | null =>
  t === 'REVIEW' || t === 'SERVICE_CATEGORY' ? 6 : t === 'WORK' ? 4 : t === 'INSIGHT' ? 1 : null;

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
  const what = t === 'SERVICE_CATEGORY' ? 'service categories' : t === 'WORK' ? 'projects' : 'reviews';
  return {
    title: 'The home page is full',
    message: `At most ${featuredLimit(t) ?? 6} ${what} can be on the home page of one website. Turn one off first, then turn this one on.`,
  };
}

/** ?entityType= from the URL; anything else → SERVICE */
export const readType = (v: string | null): EntityType =>
  (ENTITY_TYPES as readonly string[]).includes(v ?? '') ? (v as EntityType) : 'SERVICE';

/** What one item of each list is called, in a sentence */
export const NOUN: Record<EntityType, [string, string]> = {
  SERVICE: ['service', 'services'],
  SERVICE_CATEGORY: ['service category', 'service categories'],
  CASE_STUDY: ['case study', 'case studies'],
  WORK: ['work item', 'work items'],
  SOLUTION_GROUP: ['solution category', 'solution categories'],
  SOLUTION: ['solution', 'solutions'],
  INSIGHT: ['article', 'articles'],
  REVIEW: ['review', 'reviews'],
};

/** draft / published / archived → the word on the list; null for a live item */
export const offlineLabel = (status: string | null | undefined) =>
  status === 'draft' ? 'Draft' : status === 'archived' ? 'Archived' : null;

/**
 * The toast when an item that is not live (draft or archived) is switched on (the server also says 400 on
 * isFeatured / isOnHome): only live items hold a Featured or home page place, and taking one offline
 * switches it off by itself.
 */
export function notLiveToast(t: EntityType, which: 'featured' | 'home') {
  const label = featuredLabel(t);
  const where =
    which === 'home' || label === 'On the home page'
      ? 'on the home page'
      : label === 'Editor’s pick'
        ? 'the Editor’s pick'
        : label === 'Most requested'
          ? 'Most requested'
          : 'featured';
  const [one, many] = NOUN[t];
  return {
    title: `This ${one} is not live`,
    message: `Only live ${many} can be ${where}. Put it live in its editor first, then turn this on.`,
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
