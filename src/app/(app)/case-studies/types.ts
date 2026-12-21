import type { CaseStudyBlockInput } from '@/schemas/caseStudy';
import type { ServiceStatus } from '@/schemas/service';

// Shapes from exprovia-core-backend src/routes/admin/caseStudies.route.ts

/** GET /admin/case-studies list row */
export type CaseStudyRow = {
  id: string;
  slug: string;
  client: string;
  headline: string;
  status: ServiceStatus;
  demo: boolean;
  updatedAt: string;
  siteIds: string[];
};

export type ApiSection = {
  anchor: string;
  navLabel: string;
  title: string;
  intro: string | null;
  aliases: string[];
  blocks: CaseStudyBlockInput[];
};
export type ApiPhase = {
  title: string;
  summary: string | null;
  /** optional picture of the phase; alt null = the phase title */
  imageUrl: string | null;
  imageAlt: string | null;
  sections: ApiSection[];
};

/** GET /admin/case-studies/:id: every tab's data */
export type CaseStudyEditor = {
  id: string;
  slug: string;
  client: string;
  headline: string;
  summary: string;
  demo: boolean;
  /** the project (Work item) it is about */
  workId: string | null;
  coverUrl: string | null;
  coverAlt: string | null;
  heroHeadline: string | null;
  heroEyebrow: string | null;
  coverCaption: string | null;
  showcaseTitle: string | null;
  showcaseEyebrow: string | null;
  showcaseIntro: string | null;
  status: ServiceStatus;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  metrics: { value: string; label: string; detail: string | null }[];
  heroFacts: { label: string; value: string }[];
  slides: { src: string; alt: string; title: string; caption: string | null }[];
  phases: ApiPhase[];
  siteIds: string[];
};
