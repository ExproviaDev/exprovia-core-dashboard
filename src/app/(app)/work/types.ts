export type WorkStatus = 'draft' | 'published' | 'archived';
export type WorkCategory = {
  id: string;
  slug: string;
  name: string;
  position: number;
  status: WorkStatus;
  workCount?: number;
};
export type WorkRow = {
  id: string;
  slug: string;
  client: string;
  sector: string;
  headline: string;
  summary: string;
  featured: boolean;
  hasPage: boolean;
  status: WorkStatus;
  updatedAt: string;
};
