import type { ServiceStatus } from '@/schemas/service';

// Shapes from exprovia-core-backend src/routes/admin/reviews.route.ts

/** GET /admin/reviews row and GET /admin/reviews/:id */
export type Review = {
  id: string;
  name: string;
  /** the Work item it is about */
  workId: string | null;
  /** that Work item's headline (list rows only) */
  project?: string | null;
  quote: string;
  rating: number;
  avatarUrl: string | null;
  /** #RRGGBB behind the initial; null = by position */
  color: string | null;
  status: ServiceStatus;
  updatedAt: string;
  siteIds: string[];
};
