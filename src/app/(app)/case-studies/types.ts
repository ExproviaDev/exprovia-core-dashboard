import type { ApiSeo } from '@/schemas/common';

export type Metric = { label: string; value: string };

export type CaseStudy = {
  id: string;
  slug: string;
  clientName: string;
  title: string;
  summary: string;
  fullContentHtml: string;
  coverImage: string | null;
  metrics: Metric[];
  seoMetadata: ApiSeo | null;
  createdAt: string;
  updatedAt: string;
};

/** The list leaves out the big fields */
export type CaseStudyRow = Pick<CaseStudy, 'id' | 'slug' | 'title' | 'clientName' | 'summary' | 'updatedAt'>;
