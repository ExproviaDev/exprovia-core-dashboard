export type WorkStatus = 'draft' | 'published' | 'archived';

/** An industry: the filters on /work (work_categories in the backend) */
export type WorkCategory = {
  id: string;
  slug: string;
  name: string;
  position: number;
  status: WorkStatus;
  workCount?: number;
};

/** A project size from the catalog (One Page … Enterprise), smallest first: the meter's steps */
export type WorkSizeRow = { id: string; slug: string; name: string; position: number; workCount?: number };

export type WorkRow = {
  id: string;
  slug: string;
  title: string;
  tagline: string | null;
  screenshotSrc: string | null;
  /** the card on /work */
  status: WorkStatus;
  /** the page /work/<slug>: it shows once the card is live too */
  pagePublished: boolean;
  updatedAt: string;
};

// ── The catalog: written once, picked on many projects ──────────────────────────────────────

export type WorkTechnology = {
  id: string;
  slug: string;
  name: string;
  logoSrc: string | null;
  layer: string | null;
  summary: string | null;
  whyUsed: string | null;
  compareNote: string | null;
  alternatives?: string[];
  workCount?: number;
};
export type WorkIntegrationGroup = {
  id: string;
  slug: string;
  stage: string | null;
  name: string;
  description: string | null;
  icon: string | null;
  position: number;
  integrationCount?: number;
};
export type WorkIntegration = {
  id: string;
  slug: string;
  name: string;
  logoSrc: string | null;
  note: string | null;
  groupId: string | null;
  groupName?: string | null;
  workCount?: number;
};

/** One catalog entry as a project shows it */
export type Picked = {
  id: string;
  slug: string;
  name: string;
  icon?: string | null;
  logoSrc?: string | null;
  // a platform or "built with": what the stack section says about it on this project
  layer?: string | null;
  summary?: string | null;
  whyUsed?: string | null;
  compareNote?: string | null;
  alternatives?: string[];
};

/** A plugin in a card of the plugins section, with what it did on this project */
export type PluginForm = Picked & { title: string; note: string };
export type PluginCardForm = {
  icon: string;
  stage: string;
  name: string;
  description: string;
  items: PluginForm[];
};

export type WorkEditor = WorkRow & {
  summary: string | null;
  liveUrl: string | null;
  screenshotAlt: string | null;
  theme: string | null;
  sizeFromId: string | null;
  sizeToId: string | null;
  heroText: string | null;
  heroCaseStudyLabel: string;
  heroLiveLabel: string;
  heroIndustriesLabel: string;
  heroBuiltForLabel: string;
  heroPlatformsLabel: string;
  heroPlatformNote: string | null;
  heroThemeLabel: string;
  heroSizeLabel: string;
  heroBuiltWithLabel: string;
  heroSeeAllLabel: string;
  heroFeaturesLabel: string;
  overviewEyebrow: string;
  overviewTitle: string;
  overviewTitleAccent: string | null;
  overviewText: string;
  overviewCaseStudyId: string | null;
  overviewCaseStudyLabel: string;
  overviewScopeLabel: string;
  overviewScopeLinkLabel: string;
  workflowEyebrow: string;
  workflowTitle: string;
  workflowTitleAccent: string | null;
  workflowIntro: string;
  workflowSteps: { icon: string | null; title: string; description: string | null }[];
  stackEyebrow: string;
  stackTitle: string;
  stackTitleAccent: string | null;
  stackIntro: string;
  pluginsEyebrow: string;
  pluginsTitle: string;
  pluginsTitleAccent: string | null;
  pluginsIntro: string;
  faqEyebrow: string;
  faqTitle: string;
  faqTitleAccent: string | null;
  faqIntro: string;
  faqCtaAvatarSrc: string | null;
  faqCtaAvatarAlt: string | null;
  faqCtaTitle: string;
  faqCtaText: string;
  faqCtaButtonLabel: string;
  faqCtaButtonHref: string;
  faqCtaLinkLabel: string;
  faqCtaLinkHref: string | null;
  sortOrder: number;
  seoTitle: string | null;
  seoDescription: string | null;
  categories: { id: string; slug: string; name: string }[];
  /** written on the project, each with its Lucide icon */
  features: { icon: string | null; name: string }[];
  platforms: Picked[];
  builtWith: Picked[];
  /** the plugins section: its cards, each with its plugins */
  integrationGroups: {
    icon: string | null;
    stage: string | null;
    name: string;
    description: string | null;
    items: (Picked & { title: string; note: string | null })[];
  }[];
  gallery: { src: string; alt: string; caption: string | null }[];
  faqs: { question: string; answer: string }[];
  related: { id: string; slug: string; title: string }[];
  siteIds: string[];
  /** the case studies about this project (set in the case study editor) */
  caseStudies?: { id: string; slug: string; client: string; headline: string; status: WorkStatus }[];
};
