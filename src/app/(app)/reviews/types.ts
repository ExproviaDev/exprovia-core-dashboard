import type { ServiceStatus } from '@/schemas/service';

// Shapes from exprovia-core-backend src/routes/admin/reviews.route.ts

/** GET /admin/reviews row and GET /admin/reviews/:id */
export type Review = {
  id: string;
  slug: string;
  name: string;
  project: string | null;
  quote: string;
  rating: number;
  avatarUrl: string | null;
  tone: 'p' | 's' | 't' | null;
  status: ServiceStatus;
  updatedAt: string;
  siteIds: string[];
};
