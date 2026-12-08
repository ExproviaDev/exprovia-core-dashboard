export type Site = {
  id: string;
  name: string;
  slug: string;
  allowedOrigins: string[];
  revalidationUrl: string | null;
  revalidationSecret: string | null;
  aiSystemPrompt: string;
  isActive: boolean;
  apiKeyPrefix: string;
  createdAt: string;
  updatedAt: string;
};

/** Minimal website details available to content writers when assigning content. */
export type SiteOption = Pick<Site, 'id' | 'name' | 'slug' | 'isActive'>;

/** apiKey only comes back right after create or rotate-key */
export type SiteWithKey = Site & { apiKey?: string };
