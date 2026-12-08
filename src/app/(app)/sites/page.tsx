'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Badge, Button } from '@/components/ui';
import { api } from '@/lib/api';
import type { Site } from './types';

const HEADERS = ['Website', 'Addresses', 'Status', 'Key starts with'];

// GET /sites returns a plain array (no paging), so a simple table instead of DataTable
export default function SitesPage() {
  const router = useRouter();
  const sites = useQuery({ queryKey: ['sites'], queryFn: () => api.get<Site[]>('/sites') });
  const open = (s: Site) => router.push(`/sites/edit?id=${s.id}`);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Websites</h1>
          <p className="text-ink-soft">
            Every Exprovia website that reads content from here. Click one to change it or get new keys.
          </p>
        </div>
        <Link
          href="/sites/new"
          className="inline-flex items-center justify-center gap-2 self-start min-h-11 shrink-0 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold whitespace-nowrap text-on-primary shadow-md shadow-primary-strong/30 transition-colors hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:outline-none sm:self-auto"
        >
          <span aria-hidden className="text-lg leading-none">
            +
          </span>
          New website
        </Link>
      </header>

      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-160 text-left text-sm">
            <thead className="border-b border-line bg-canvas/60 text-xs tracking-wide text-ink-soft uppercase">
              <tr>
                {HEADERS.map((h) => (
                  <th key={h} scope="col" className="px-4 py-3 font-semibold whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {sites.isPending &&
                Array.from({ length: 3 }, (_, i) => (
                  <tr key={i} aria-hidden>
                    {HEADERS.map((h) => (
                      <td key={h} className="px-4 py-4">
                        <span className="block h-3 w-3/4 animate-pulse rounded-md bg-ink/10" />
                      </td>
                    ))}
                  </tr>
                ))}
              {sites.data?.map((s) => (
                <tr
                  key={s.id}
                  onClick={() => open(s)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      open(s);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  aria-label={`Edit ${s.name}`}
                  className="cursor-pointer transition-colors hover:bg-accent-soft/50 focus-visible:bg-accent-soft/50 focus-visible:outline-none"
                >
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={1.8}
                          strokeLinecap="round"
                          className="size-5"
                          aria-hidden
                        >
                          <path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18M12 3a9 9 0 1 1 0 18a9 9 0 0 1 0-18" />
                        </svg>
                      </span>
                      <span>
                        <span className="block font-medium whitespace-nowrap text-ink">{s.name}</span>
                        <span className="block text-xs text-ink-faint">{s.slug}</span>
                      </span>
                    </span>
                  </td>
                  <td className="px-4 py-3 text-ink-soft">
                    <span className="whitespace-nowrap">{s.allowedOrigins[0] ?? '—'}</span>
                    {s.allowedOrigins.length > 1 && (
                      <span className="ml-2 text-xs text-ink-faint">+{s.allowedOrigins.length - 1} more</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {s.isActive ? <Badge tone="green">Live</Badge> : <Badge tone="red">Turned off</Badge>}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs whitespace-nowrap text-ink-soft">
                    {s.apiKeyPrefix}…
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {sites.isError && (
          <div role="alert" className="flex flex-col items-center gap-3 px-4 py-10 text-center">
            <p className="font-semibold text-ink">Could not load the websites</p>
            <p className="text-sm text-ink-soft">{sites.error.message}</p>
            <Button loading={sites.isFetching} onClick={() => sites.refetch()}>
              Try again
            </Button>
          </div>
        )}
        {sites.isSuccess && sites.data.length === 0 && (
          <div className="px-4 py-12 text-center text-sm text-ink-soft">
            No websites yet. Press “New website” to add the first one.
          </div>
        )}
      </div>

      {sites.isSuccess && sites.data.length > 0 && (
        <p className="text-center text-sm text-ink-soft sm:text-left">
          <b className="text-ink">{sites.data.length}</b> {sites.data.length === 1 ? 'website' : 'websites'}
        </p>
      )}
    </div>
  );
}
