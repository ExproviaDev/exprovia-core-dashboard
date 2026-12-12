import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ServiceStatus } from '@/schemas/service';
import type { SolutionSectionKey } from '@/schemas/solution';

// Shapes from exprovia-core-backend src/routes/admin/solutionGroups.route.ts and solutions.route.ts

/** GET /admin/solution-groups row */
export type GroupRow = {
  id: string;
  slug: string;
  anchor: string | null;
  label: string;
  title: string;
  intro: string;
  icon: string | null; // Lucide name, e.g. LuFactory
  iconUrl: string | null; // old Cloudinary SVG: the website draws it only while icon is null
  color: string | null; // #RRGGBB; null = Auto
  statLabel: string | null;
  badge: string | null;
  position: number;
  status: ServiceStatus;
  updatedAt: string;
  solutionCount: number;
  siteIds: string[];
};
export type Group = Omit<GroupRow, 'solutionCount'>;

/** GET /admin/solutions list row */
export type SolutionRow = {
  id: string;
  slug: string;
  name: string;
  summary: string;
  icon: string | null; // Lucide name, e.g. LuFactory
  iconUrl: string | null; // old Cloudinary SVG: the website draws it only while icon is null
  color: string | null; // #RRGGBB; null = Auto
  status: ServiceStatus;
  groupId: string;
  groupPosition: number;
  groupLabel: string;
  updatedAt: string;
  siteIds: string[];
};

type Head = { eyebrow: string | null; heading: string | null; intro: string | null };

/** GET /admin/solutions/:id — the columns, and every tab in the shape its PUT takes */
export type SolutionEditor = {
  id: string;
  slug: string;
  name: string;
  groupId: string;
  status: ServiceStatus;
  publishedAt: string | null;
  updatedAt: string;
  useDefaultProcess: boolean;
  group: { id: string; slug: string; label: string };
  sections: Record<SolutionSectionKey, Head>;
  heroStats: unknown[];
  resultStats: unknown[];
  challenges: unknown[];
  capabilities: unknown[];
  processSteps: unknown[];
  faqs: unknown[];
  services: { id: string; slug: string; title: string }[];
  related: { id: string; slug: string; name: string }[];
  siteIds: string[];
} & Record<string, unknown>;

export const GROUPS_KEY = ['solution-groups'] as const;

/** Every group, in order (a few rows, no paging) */
export function useGroups() {
  return useQuery({
    queryKey: GROUPS_KEY,
    queryFn: () => api.get<GroupRow[]>('/solution-groups'),
    staleTime: 30_000,
  });
}
