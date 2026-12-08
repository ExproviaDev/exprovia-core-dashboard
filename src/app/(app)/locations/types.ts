import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ApiSeo } from '@/schemas/common';

export type Location = {
  id: string;
  serviceId: string;
  citySlug: string;
  fullSlug: string; // made by the server: "{service slug}-{city slug}"
  cityName: string;
  countryCode: string;
  localizedTitle: string;
  localizedContentHtml: string;
  schemaJson: Record<string, unknown> | null;
  seoMetadata: ApiSeo | null; // null = uses the service's SEO
  createdAt: string;
  updatedAt: string;
};

/** The list leaves out the big fields */
export type LocationRow = Pick<
  Location,
  'id' | 'serviceId' | 'fullSlug' | 'cityName' | 'countryCode' | 'localizedTitle' | 'updatedAt'
>;

export type ServiceOption = { id: string; title: string; slug: string };

/** Services for the pickers (filter and form). The API gives at most 100 per page. */
export function useServiceOptions() {
  return useQuery({
    queryKey: ['services-options'],
    queryFn: async () =>
      (await api.list<ServiceOption>('/services?limit=100&sortBy=title&sortOrder=asc')).data,
  });
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v: string | null | undefined) => !!v && UUID.test(v);
