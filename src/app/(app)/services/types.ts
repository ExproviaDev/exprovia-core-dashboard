import type { SeoFields } from '@/schemas/common';

export type Service = {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  fullContentHtml: string;
  iconName: string | null;
  seoMetadata: Omit<SeoFields, 'ogImage'> & { ogImage?: string | null };
  createdAt: string;
  updatedAt: string;
};

/** The list leaves out the big fields */
export type ServiceRow = Pick<
  Service,
  'id' | 'slug' | 'title' | 'iconName' | 'shortDescription' | 'updatedAt'
>;
