'use client';

import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { FormCard } from '@/components/FormPage';
import { Badge, Button, inputClass, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { move } from '../../mappings/order';
import { STATUS_LABEL } from '../../services/types';
import type { ServiceStatus } from '@/schemas/service';

/** One choice in the picker, whatever it is (a service or a solution) */
export type Pick = { id: string; title: string; slug: string; status?: ServiceStatus };

const KINDS = {
  services: {
    owner: '/solutions',
    source: '/services',
    put: 'services',
    body: (ids: string[]) => ({ serviceIds: ids }),
    max: 30,
    noun: 'service',
    row: (r: Record<string, unknown>): Pick => ({
      id: String(r.id),
      title: String(r.title),
      slug: String(r.slug),
      status: r.status as ServiceStatus,
    }),
  },
  related: {
    owner: '/solutions',
    source: '/solutions',
    put: 'related',
    body: (ids: string[]) => ({ solutionIds: ids }),
    max: 3,
    noun: 'solution',
    row: (r: Record<string, unknown>): Pick => ({
      id: String(r.id),
      title: String(r.name),
      slug: String(r.slug),
      status: r.status as ServiceStatus,
    }),
  },
  /** an article's Related tab (insights) */
  insightRelated: {
    owner: '/insights',
    source: '/insights',
    put: 'related',
    body: (ids: string[]) => ({ insightIds: ids }),
    max: 3,
    noun: 'article',
    row: (r: Record<string, unknown>): Pick => ({
      id: String(r.id),
      title: String(r.title),
      slug: String(r.slug),
      status: r.status as ServiceStatus,
    }),
  },
} as const;

/**
 * Pick items from a searchable list and put them in order (Services involved, Related).
 * Saved as a whole: the order here is the order on the page.
 */
export function PickerPanel({
  kind,
  solutionId,
  initial,
  title,
  text,
  onSaved,
  onDirty,
}: {
  kind: keyof typeof KINDS;
  solutionId: string;
  initial: Pick[];
  title: string;
  text: string;
  onSaved: () => Promise<unknown>;
  onDirty: (dirty: boolean) => void;
}) {
  const k = KINDS[kind];
  const [picked, setPicked] = useState<Pick[]>(initial);
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string>();
  const dirty = picked.map((p) => p.id).join() !== initial.map((p) => p.id).join();
  useEffect(() => onDirty(dirty), [dirty, onDirty]);
  // search 300 ms after typing stops, 2+ letters like the backend
  useEffect(() => {
    const t = setTimeout(() => setQuery(q.trim().length >= 2 ? q.trim() : ''), 300);
    return () => clearTimeout(t);
  }, [q]);

  const options = useQuery({
    queryKey: ['picker', kind, query],
    queryFn: () =>
      api.list<Record<string, unknown>>(
        `${k.source}?limit=100${query ? `&q=${encodeURIComponent(query)}` : ''}`,
      ),
    placeholderData: keepPreviousData,
  });
  const have = new Set(picked.map((p) => p.id));
  const rows = (options.data?.data ?? []).map(k.row).filter((r) => !have.has(r.id) && r.id !== solutionId); // never itself
  const full = picked.length >= k.max;

  const save = useMutation({
    mutationFn: () => api.put(`${k.owner}/${solutionId}/${k.put}`, k.body(picked.map((p) => p.id))),
    onSuccess: async () => {
      await onSaved();
      toast({ tone: 'green', message: `${title} was saved` });
    },
    onError: (err) => {
      if (err instanceof ApiError && (err.code === 'BAD_REQUEST' || err.code === 'VALIDATION_ERROR'))
        return setError(err.details[0]?.message ?? err.message);
      showApiError(err);
    },
  });
  const change = (next: Pick[]) => {
    setPicked(next);
    setError(undefined);
  };

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
      className="space-y-6"
    >
      <FormCard title={title} text={text}>
        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm font-semibold text-ink">
            Chosen{' '}
            <span className="font-normal text-ink-faint">
              ({picked.length} / {k.max})
            </span>
          </legend>
          {picked.length === 0 && (
            <p className="rounded-2xl border border-dashed border-line p-4 text-sm text-ink-soft">
              Nothing chosen yet. Pick from the list below.
            </p>
          )}
          <ol className="space-y-2">
            {picked.map((p, i) => (
              <li
                key={p.id}
                className="flex flex-col gap-2 rounded-2xl border border-line bg-canvas/40 p-3 sm:flex-row sm:items-center"
              >
                <span className="flex min-w-0 flex-1 items-start gap-3">
                  <span className="w-5 shrink-0 text-right text-sm text-ink-faint tabular-nums">{i + 1}</span>
                  <span className="min-w-0">
                    <span className="block font-medium break-words text-ink">{p.title}</span>
                    <span className="block font-mono text-xs break-all text-ink-faint">{p.slug}</span>
                  </span>
                  {p.status && p.status !== 'published' && <Badge>{STATUS_LABEL[p.status]}</Badge>}
                </span>
                <span className="flex gap-1 pl-8 sm:pl-0">
                  <Button
                    variant="subtle"
                    className="size-10 px-0"
                    aria-label={`Move ${p.title} up`}
                    disabled={i === 0}
                    onClick={() => change(move(picked, i, i - 1))}
                  >
                    ↑
                  </Button>
                  <Button
                    variant="subtle"
                    className="size-10 px-0"
                    aria-label={`Move ${p.title} down`}
                    disabled={i === picked.length - 1}
                    onClick={() => change(move(picked, i, i + 1))}
                  >
                    ↓
                  </Button>
                  <Button
                    variant="subtle"
                    className="size-10 px-0"
                    aria-label={`Remove ${p.title}`}
                    onClick={() => change(picked.filter((x) => x.id !== p.id))}
                  >
                    ✕
                  </Button>
                </span>
              </li>
            ))}
          </ol>
          {error && (
            <p role="alert" className="text-xs font-medium text-danger">
              {error}
            </p>
          )}
        </fieldset>

        <div className="space-y-2">
          <input
            type="search"
            aria-label={`Search ${k.noun}s to add`}
            placeholder={`Search ${k.noun}s by name or slug`}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className={inputClass}
          />
          {full && <p className="text-xs text-ink-faint">At most {k.max}. Remove one to add another.</p>}
          {options.isPending ? (
            <div className="flex justify-center py-4">
              <Spinner />
            </div>
          ) : options.isError ? (
            <div role="alert" className="space-y-2 text-sm text-danger">
              <p>The list could not be loaded.</p>
              <Button onClick={() => options.refetch()}>Try again</Button>
            </div>
          ) : rows.length === 0 ? (
            <p className="text-sm text-ink-soft">{query ? 'Nothing matches.' : 'Nothing left to add.'}</p>
          ) : (
            <ul className="max-h-80 divide-y divide-line overflow-y-auto rounded-2xl border border-line">
              {rows.map((r) => (
                <li key={r.id} className="flex items-center gap-3 p-3">
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium break-words text-ink">{r.title}</span>
                    <span className="block font-mono text-xs break-all text-ink-faint">{r.slug}</span>
                  </span>
                  {r.status && r.status !== 'published' && <Badge>{STATUS_LABEL[r.status]}</Badge>}
                  <Button
                    disabled={full}
                    aria-label={`Add ${r.title}`}
                    onClick={() => change([...picked, r])}
                  >
                    Add
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs text-ink-faint">
            A {k.noun} that is a draft or not on a website is left out on that website.
          </p>
        </div>
      </FormCard>
      <div className="sticky bottom-0 z-10 -mx-1 flex flex-col-reverse gap-2 rounded-2xl border border-line bg-surface/90 p-3 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <p className="hidden text-sm text-ink-soft sm:block">
          {dirty ? 'You have unsaved changes in this tab.' : 'No changes in this tab.'}
        </p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button disabled={!dirty || save.isPending} onClick={() => change(initial)}>
            Undo changes
          </Button>
          <Button type="submit" variant="primary" loading={save.isPending} disabled={!dirty}>
            Save {title.toLowerCase()}
          </Button>
        </div>
      </div>
    </form>
  );
}
