import type { SectionType } from '@/schemas/section';

export type Section = {
  id: string;
  siteId: string;
  sectionType: SectionType;
  sectionKey: string;
  content: unknown; // JSON: an object, or a list for the mega menu
  displayOrder: number;
  isActive: boolean;
  updatedAt: string;
};

/** From GET /sections/sites: what a content writer may see of a website */
export type SiteOption = { id: string; name: string; slug: string; isActive: boolean };

/** PUT /sections/site/:siteId body. Upsert: the same type + key updates that section. */
export type SectionBody = Omit<Section, 'id' | 'siteId' | 'updatedAt'>;
