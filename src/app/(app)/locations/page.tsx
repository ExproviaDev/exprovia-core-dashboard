'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { DataTable } from '@/components/DataTable';
import { inputClass } from '@/components/ui';
import { fmtDate } from '@/lib/format';
import { useUrlState } from '@/lib/useUrlState';
import { isUuid, useServiceOptions, type LocationRow } from './types';

export default function LocationsPage() {
  const router = useRouter();
  const { sp, update } = useUrlState();
  const services = useServiceOptions();
  const serviceId = sp.get('serviceId') ?? '';
  const titleOf = new Map((services.data ?? []).map((s) => [s.id, s.title]));

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">City pages</h1>
        <p className="text-ink-soft">
          One page for each service in each city, e.g. “Cloud Architecture in Dhaka”. Click one to change it.
        </p>
      </header>

      <DataTable<LocationRow>
        path="/locations"
        filters={['serviceId']}
        // a broken ?serviceId= link shows all city pages instead of a 400
        mapParams={(p) => ({ ...p, serviceId: isUuid(String(p.serviceId)) ? p.serviceId : undefined })}
        noun={['city page', 'city pages']}
        searchPlaceholder="Search by city or address"
        onRowClick={(l) => router.push(`/locations/edit?id=${l.id}`)}
        rowLabel={(l) => `Edit ${l.localizedTitle}`}
        emptyText={
          serviceId
            ? 'No city pages for this service yet.'
            : 'No city pages yet. Press “New city page” to add the first one.'
        }
        toolbar={
          <>
            <select
              aria-label="Show city pages of"
              value={isUuid(serviceId) ? serviceId : ''}
              onChange={(e) => update({ serviceId: e.target.value, page: undefined })}
              className={`${inputClass} w-full sm:w-56`}
            >
              <option value="">All services</option>
              {services.data?.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
            <Link
              href={isUuid(serviceId) ? `/locations/new?serviceId=${serviceId}` : '/locations/new'}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-on-primary shadow-lg shadow-primary-strong/40 transition-colors hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:outline-none sm:w-auto"
            >
              <span aria-hidden className="text-lg leading-none">
                +
              </span>
              New city page
            </Link>
          </>
        }
        columns={[
          {
            key: 'cityName',
            label: 'City',
            sortable: true,
            render: (l) => (
              <span className="block max-w-md">
                <span className="block font-medium text-ink">
                  {l.cityName}
                  <span className="ml-2 text-xs font-semibold text-ink-faint">{l.countryCode}</span>
                </span>
                <span className="line-clamp-1 text-xs text-ink-soft">{l.localizedTitle}</span>
              </span>
            ),
          },
          {
            key: 'service',
            label: 'Service',
            className: 'hidden md:table-cell',
            render: (l) => <span className="text-ink-soft">{titleOf.get(l.serviceId) ?? '…'}</span>,
          },
          {
            key: 'fullSlug',
            label: 'Slug',
            sortable: true,
            render: (l) => (
              <span className="font-mono text-xs whitespace-nowrap text-ink-soft">{l.fullSlug}</span>
            ),
          },
          {
            key: 'countryCode',
            label: 'Country',
            sortable: true,
            className: 'hidden lg:table-cell',
            render: (l) => <span className="text-ink-soft">{l.countryCode}</span>,
          },
          {
            key: 'updatedAt',
            label: 'Last changed',
            sortable: true,
            className: 'hidden sm:table-cell',
            render: (l) => <span className="whitespace-nowrap text-ink-soft">{fmtDate(l.updatedAt)}</span>,
          },
        ]}
      />
    </div>
  );
}
