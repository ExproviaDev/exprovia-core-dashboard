'use client';

import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Button, inputClass, Modal, Spinner } from '@/components/ui';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import {
  isMainService,
  optionLabel,
  searchesHere,
  SOURCE,
  TYPE_LABEL,
  type EntityType,
  type SourceRow,
} from './order';

type BulkResult = { requested: number; attached: number; skipped: number };

/** Pick content to show on a website. Already attached items are left out of the list.
 *  The page mounts it only while open, so every open starts empty. */
export function AttachModal({
  open,
  onClose,
  siteId,
  siteName,
  entityType,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  siteId: string;
  siteName: string;
  entityType: EntityType;
  onSaved: (r: BulkResult) => void;
}) {
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<string[]>([]);

  // search 300 ms after typing stops (2+ letters, like the backend)
  useEffect(() => {
    const t = setTimeout(() => setQ(text.trim().length >= 2 ? text.trim() : ''), 300);
    return () => clearTimeout(t);
  }, [text]);

  const options = useQuery({
    queryKey: ['attach-options', entityType, q],
    queryFn: () =>
      api.list<SourceRow>(`${SOURCE[entityType]}?limit=100${q ? `&q=${encodeURIComponent(q)}` : ''}`),
    enabled: open,
    placeholderData: keepPreviousData,
  });
  // which of these options this website already shows (the list is paged, so ask about these ones)
  const optionIds = (options.data?.data ?? []).map((r) => r.id);
  const onSite = useQuery({
    queryKey: ['mappings', siteId, entityType, 'attached', optionIds],
    queryFn: () =>
      api.list<{ entityId: string }>(
        `/mappings?siteId=${siteId}&entityType=${entityType}&limit=100&entityIds=${optionIds.join(',')}`,
      ),
    enabled: open && optionIds.length > 0,
    placeholderData: keepPreviousData,
  });
  const attached = new Set(onSite.data?.data.map((r) => r.entityId));
  const main = isMainService(entityType);
  // until the answer comes, nothing to pick (an item already on the website must not show as new)
  const checked = !optionIds.length || (!!onSite.data && !onSite.isPlaceholderData);
  const rows = (checked ? (options.data?.data ?? []) : []).filter((r) => {
    if (attached.has(r.id)) return false;
    if (!searchesHere(entityType) || !q) return true;
    // the service categories and solution categories lists have no search on the server: they are short, so filter here
    const { title, slug } = optionLabel(r);
    return `${title} ${slug}`.toLowerCase().includes(q.toLowerCase());
  });
  const more = (options.data?.meta?.total ?? 0) > (options.data?.data.length ?? 0);

  const save = useMutation({
    mutationFn: () => api.post<BulkResult>('/mappings/bulk', { siteId, entityType, entityIds: picked }),
    onSuccess: onSaved,
    onError: (err) => showApiError(err),
  });

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const noun = TYPE_LABEL[entityType].toLowerCase();

  return (
    <Modal open={open} onClose={onClose} title={`Add ${noun} to ${siteName}`} wide>
      <div className="space-y-3">
        {main && (
          <p className="rounded-2xl border border-line bg-canvas/60 p-3 text-sm text-ink-soft">
            Added service categories go to the end of the list, not featured. Turn on Featured to show one on
            the home page.
          </p>
        )}
        <input
          type="search"
          aria-label={`Search ${noun}`}
          placeholder="Search by title or slug"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className={inputClass}
        />

        <div className="max-h-80 overflow-y-auto rounded-2xl border border-line">
          {options.isPending || (!checked && !onSite.isError) ? (
            <div className="flex justify-center py-10">
              <Spinner />
            </div>
          ) : options.isError || onSite.isError ? (
            <div role="alert" className="space-y-2 p-6 text-center text-sm">
              <p className="text-ink">Could not load the list.</p>
              <Button onClick={() => (options.isError ? options.refetch() : onSite.refetch())}>
                Try again
              </Button>
            </div>
          ) : rows.length === 0 ? (
            <p className="p-6 text-center text-sm text-ink-soft">
              {q
                ? `Nothing found for “${q}”.`
                : `Every ${noun.replace(/s$/, '')} is already on this website.`}
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {rows.map((r) => {
                const { title, slug } = optionLabel(r);
                return (
                  <li key={r.id}>
                    <label className="flex cursor-pointer items-start gap-3 px-4 py-3 hover:bg-canvas">
                      <input
                        type="checkbox"
                        className="mt-0.5 size-4 accent-accent"
                        checked={picked.includes(r.id)}
                        onChange={() => toggle(r.id)}
                      />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-ink">{title}</span>
                        <span className="block truncate font-mono text-xs text-ink-soft">{slug}</span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        {more && <p className="text-xs text-ink-faint">Showing the first 100. Search to find the rest.</p>}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink-soft" aria-live="polite">
            {picked.length} selected
          </p>
          <div className="flex gap-2">
            <Button onClick={onClose}>Cancel</Button>
            <Button
              variant="primary"
              disabled={!picked.length}
              loading={save.isPending}
              onClick={() => save.mutate()}
            >
              Add {picked.length || ''} to website
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
