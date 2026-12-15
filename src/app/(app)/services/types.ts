import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ServiceStatus } from '@/schemas/service';

// Shapes from exprovia-core-backend src/routes/admin/services.route.ts and serviceCategories.route.ts

export type SectionKey =
  | 'problems'
  | 'use_cases'
  | 'features'
  | 'architecture'
  | 'integrations'
  | 'process'
  | 'engagements'
  | 'trust'
  | 'faq';

/** GET /admin/services list row */
export type ServiceRow = {
  id: string;
  slug: string;
  title: string;
  iconName: string | null;
  shortDescription: string;
  status: ServiceStatus;
  pagePublished: boolean;
  categoryId: string;
  categoryName: string;
  updatedAt: string;
};

/** GET /admin/services/:id — the service's columns, and every tab in the shape its PUT takes */
export type ServiceEditor = {
  id: string;
  slug: string;
  title: string;
  status: ServiceStatus;
  pagePublished: boolean;
  publishedAt: string | null;
  categoryId: string;
  updatedAt: string;
  sections: Record<SectionKey, Record<string, unknown>>;
  facts: unknown[];
  problems: unknown[];
  cards: { use_cases: unknown[]; features: unknown[]; trust: unknown[] };
  stages: unknown[];
  integrations: unknown[];
  processSteps: unknown[];
  plans: unknown[];
  faqs: unknown[];
  chatScenarios: unknown[];
  extraSections: unknown[];
} & Record<string, unknown>;

/** GET /admin/service-categories row */
export type CategoryRow = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  icon: string;
  color: string; // #RRGGBB
  imageUrl: string | null; // null only for service categories made before pictures were links
  /** the title of its page's Overview; null: the page shows none */
  overviewTitle: string | null;
  position: number;
  status: ServiceStatus;
  updatedAt: string;
  serviceCount: number;
  /** the only websites that show it; [] = every website */
  siteIds: string[];
};

/** GET /admin/service-categories/:id (no serviceCount) */
export type Category = Omit<CategoryRow, 'serviceCount'> & {
  description: string;
  cardDescription: string;
  tags: string[];
  overview: CategoryOverview;
};

/** A category page's Overview, as the editor saves it (PUT /admin/service-categories/:id/overview) */
export type CategoryOverview = {
  title: string | null;
  accent: string | null;
  intro: string[];
  fit: string[];
  benefits: { title: string; text: string }[];
  steps: { title: string; text: string }[];
};

export const CATEGORIES_KEY = ['service-categories'] as const;

/** The 6 service categories, for the category picker and the list filter */
export function useCategories() {
  return useQuery({
    queryKey: CATEGORIES_KEY,
    queryFn: () => api.get<CategoryRow[]>('/service-categories'),
    staleTime: 60_000,
  });
}

export const STATUS_LABEL: Record<ServiceStatus, string> = {
  draft: 'Draft',
  published: 'Live',
  archived: 'Archived',
};
