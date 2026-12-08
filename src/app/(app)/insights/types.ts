import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ServiceStatus } from '@/schemas/service';

// Shapes from exprovia-core-backend src/routes/admin/insights.route.ts and insightTaxonomy.route.ts

/** GET /admin/insight-categories row */
export type CategoryRow = {
  id: string;
  slug: string;
  label: string;
  tag: string;
  color: string | null; // #RRGGBB; null = purple
  position: number;
  articleCount: number;
};

/** GET /admin/insights list row */
export type InsightRow = {
  id: string;
  slug: string;
  title: string;
  status: ServiceStatus;
  categoryId: string;
  category: string;
  publishedAt: string | null;
  updatedAt: string;
  siteIds: string[];
};

export type TableRowValue = { isHeader: boolean; cells: string[] };

/** One body block as GET /admin/insights/:id sends it (every column; only its type's are filled) */
export type ApiBlock = {
  type: BlockType;
  level: number | null;
  anchor: string | null;
  title: string | null;
  text: string | null;
  cite: string | null;
  ordered: boolean | null;
  items: string[];
  imageUrl: string | null;
  imageAlt: string | null;
  caption: string | null;
  language: string | null;
  code: string | null;
  rows: TableRowValue[];
};

export const BLOCK_TYPES = [
  'heading',
  'paragraph',
  'list',
  'callout',
  'quote',
  'image',
  'table',
  'code',
] as const;
export type BlockType = (typeof BLOCK_TYPES)[number];
export const CODE_LANGUAGES = [
  'javascript',
  'typescript',
  'python',
  'bash',
  'json',
  'sql',
  'html',
  'css',
] as const;

/** GET /admin/insights/:id */
export type InsightEditor = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  categoryId: string;
  color: string | null;
  coverUrl: string | null;
  coverAlt: string | null;
  takeaways: string[];
  readMinutes: number | null;
  seoTitle: string | null;
  seoDescription: string | null;
  focusKeyword: string | null;
  keywords: string[];
  ctaHeading: string | null;
  ctaText: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  status: ServiceStatus;
  publishedAt: string | null;
  contentUpdatedAt: string | null;
  updatedAt: string;
  blocks: ApiBlock[];
  faqs: { question: string; answer: string }[];
  related: { id: string; slug: string; title: string; status: ServiceStatus }[];
  siteIds: string[];
} & Record<string, unknown>;

export const CATEGORIES_KEY = ['insight-categories'] as const;

/** Every category, in order (a few rows, no paging) */
export function useCategories() {
  return useQuery({
    queryKey: CATEGORIES_KEY,
    queryFn: () => api.get<CategoryRow[]>('/insight-categories'),
    staleTime: 30_000,
  });
}
