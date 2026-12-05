'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import type { Site } from '@/app/(app)/sites/types';
import { DataTable } from '@/components/DataTable';
import { Badge, Button, Field, inputClass } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api, ApiError } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { showApiError } from '@/lib/formErrors';
import { useUrlState } from '@/lib/useUrlState';
import { KNOWN_TAGS, revalidateForm, toTags, type RevalidateForm } from '@/schemas/revalidation';

type RevalResult = {
  siteId: string;
  ok: boolean;
  statusCode: number | null;
  error: string | null;
  durationMs: number;
};

// paths: the cache tags that were sent (rows from before tags hold page paths)
type RevalLog = RevalResult & { id: string; reason: string; paths: string[]; createdAt: string };

const LOGS = '/revalidation/logs';
const box = 'rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6';

/** "manual", "service.update", "mapping.bulk-attach" → words a person can read */
const reasonLabel = (r: string) => (r === 'manual' ? 'Manual' : r.replace(/[.-]/g, ' '));

function ResultBadge({ r }: { r: Pick<RevalResult, 'ok' | 'statusCode'> }) {
  if (r.ok) return <Badge tone="green">OK {r.statusCode}</Badge>;
  return <Badge tone="red">{r.statusCode ? `Failed ${r.statusCode}` : 'Failed'}</Badge>;
}

export default function RevalidationPage() {
  const qc = useQueryClient();
  const { sp, update } = useUrlState();
  const [results, setResults] = useState<{ site: string; rows: RevalResult[] } | null>(null);

  const sites = useQuery({ queryKey: ['sites'], queryFn: () => api.get<Site[]>('/sites') });
  const siteName = (id: string) => sites.data?.find((s) => s.id === id)?.name ?? 'Deleted website';

  const form = useForm<RevalidateForm>({
    resolver: zodResolver(revalidateForm),
    defaultValues: { siteId: sp.get('siteId') ?? '', tags: '' },
  });
  // Next keeps a visited page alive in the background: start clean when it is opened again
  useEffect(() => () => form.reset(), [form]);
  const { errors } = form.formState;

  // The URL decides the website (shared with the log filter below), so Back and reload keep it
  const urlSite = sp.get('siteId') ?? '';
  useEffect(() => {
    if (form.getValues('siteId') !== urlSite)
      form.setValue('siteId', urlSite, { shouldValidate: form.formState.isSubmitted });
  }, [urlSite, form]);

  const run = useMutation({
    mutationFn: (v: RevalidateForm) => api.post<RevalResult[]>(`/revalidation/${v.siteId}`, toTags(v.tags)),
    onSuccess: (rows, v) => {
      setResults({ site: siteName(v.siteId), rows });
      qc.invalidateQueries({ queryKey: ['list', LOGS] });
      const ok = rows.length > 0 && rows.every((r) => r.ok);
      toast(
        ok
          ? { tone: 'green', message: 'The website was told to refresh.' }
          : { tone: 'red', title: 'The website did not accept it', message: 'See the result below.' },
      );
    },
    onError: (err) => {
      // a wrong line comes back as tags.3 → show it under the box
      if (err instanceof ApiError && err.code === 'VALIDATION_ERROR' && err.details.length) {
        form.setError('tags', { message: err.details[0]!.message });
        return;
      }
      showApiError(err, form.setError);
    },
  });

  const picked = sites.data?.find((s) => s.id === urlSite);

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Revalidation</h1>
        <p className="text-ink-soft">
          Tell a website to load fresh content now. It happens by itself after every change; use this when a
          page still shows old content.
        </p>
      </header>

      <form noValidate onSubmit={form.handleSubmit((v) => run.mutate(v))} className={`${box} space-y-4`}>
        <Field
          label="Website"
          error={errors.siteId?.message}
          hint={
            picked && !picked.revalidationUrl ? (
              <>
                This website has no webhook URL yet, so the call will fail.{' '}
                <Link href={`/sites/edit?id=${picked.id}`} className="font-medium text-accent underline">
                  Add it
                </Link>
              </>
            ) : undefined
          }
        >
          {(id, describedBy) => (
            <select
              id={id}
              aria-describedby={describedBy}
              aria-invalid={!!errors.siteId || undefined}
              className={`${inputClass} sm:max-w-sm`}
              disabled={!sites.data}
              // controlled by the URL: the options load later than the page, so a value set
              // before they exist would be lost (the box would show "Pick a website")
              value={sites.data ? urlSite : ''}
              onChange={(e) => {
                // also filters the log below by this website
                update({ siteId: e.target.value || undefined, page: undefined });
                setResults(null);
              }}
            >
              <option value="">{sites.isPending ? 'Loading websites…' : 'Pick a website'}</option>
              {sites.data?.map((s) => (
                <option key={s.id} value={s.id} disabled={!s.isActive}>
                  {s.name}
                  {s.isActive ? '' : ' (turned off)'}
                </option>
              ))}
            </select>
          )}
        </Field>

        <Field
          label="What to refresh (cache tags)"
          error={errors.tags?.message}
          hint={`One tag per line. Leave it empty to refresh everything. Tags: ${KNOWN_TAGS.join(', ')}.`}
        >
          {(id, describedBy) => (
            <textarea
              id={id}
              rows={4}
              spellCheck={false}
              placeholder={'service-pages\nservice-page:ai-chatbots'}
              aria-describedby={describedBy}
              aria-invalid={!!errors.tags || undefined}
              className={`${inputClass} font-mono`}
              {...form.register('tags')}
            />
          )}
        </Field>

        <div className="flex justify-end">
          <Button type="submit" variant="primary" loading={run.isPending}>
            Revalidate now
          </Button>
        </div>

        {results && (
          <div aria-live="polite" className="space-y-2 border-t border-line pt-4">
            <p className="text-sm font-medium text-ink">Result for {results.site}</p>
            {results.rows.length === 0 ? (
              <p className="text-sm text-ink-soft">No call was made.</p>
            ) : (
              <ul className="space-y-1.5 text-sm">
                {results.rows.map((r) => (
                  <li key={r.siteId} className="flex flex-wrap items-center gap-2">
                    <ResultBadge r={r} />
                    <span className="text-ink-soft tabular-nums">{r.durationMs} ms</span>
                    {r.error && <span className="break-all text-danger">{r.error}</span>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </form>

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-bold text-ink">History</h2>
          <p className="text-sm text-ink-soft">
            Every refresh call, newest first{picked ? ` — only ${picked.name}` : ', for all websites'}.
          </p>
        </div>
        <DataTable<RevalLog>
          path={LOGS}
          filters={['siteId']}
          search={false}
          noun={['call', 'calls']}
          emptyText="No refresh calls yet."
          columns={[
            {
              key: 'createdAt',
              label: 'When',
              render: (l) => <span className="whitespace-nowrap text-ink-soft">{fmtDate(l.createdAt)}</span>,
            },
            {
              key: 'siteId',
              label: 'Website',
              render: (l) => <span className="whitespace-nowrap">{siteName(l.siteId)}</span>,
            },
            {
              key: 'reason',
              label: 'Why',
              render: (l) => <span className="whitespace-nowrap capitalize">{reasonLabel(l.reason)}</span>,
            },
            {
              key: 'paths',
              label: 'Refreshed',
              render: (l) => (
                <span
                  className="line-clamp-2 max-w-xs font-mono text-xs break-all text-ink-soft"
                  title={l.paths.join('\n')}
                >
                  {l.paths.includes('*') ? 'Whole website' : l.paths.join(', ')}
                </span>
              ),
            },
            {
              key: 'ok',
              label: 'Result',
              render: (l) => (
                <span className="flex flex-col items-start gap-1">
                  <ResultBadge r={l} />
                  {l.error && (
                    <span className="line-clamp-2 max-w-xs text-xs break-all text-danger" title={l.error}>
                      {l.error}
                    </span>
                  )}
                </span>
              ),
            },
            {
              key: 'durationMs',
              label: 'Time',
              className: 'hidden md:table-cell text-right',
              render: (l) => <span className="text-ink-soft tabular-nums">{l.durationMs} ms</span>,
            },
          ]}
        />
      </section>
    </div>
  );
}
