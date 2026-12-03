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

/** apiKey only comes back right after create or rotate-key */
export type SiteWithKey = Site & { apiKey?: string };
