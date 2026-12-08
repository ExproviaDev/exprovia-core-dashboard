'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef } from 'react';
import { DeleteCard, LoadError } from '@/components/FormPage';
import { Badge, Button, inputClass, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { showApiError } from '@/lib/formErrors';
import { useUrlState } from '@/lib/useUrlState';
import { STATUS_LABEL } from '../../services/types';
import { PickerPanel } from '../../solutions/editor/PickerPanel';
import { CATEGORIES_KEY, useCategories, type InsightEditor as Insight } from '../types';
import { BodyEditor } from './BodyEditor';
import { InsightTabPanel } from './InsightTabPanel';
import { InsightWebsitesPanel } from './InsightWebsitesPanel';
import { TABS, tabByKey } from './tabs';

const GROUPS = ['Article', 'Page', 'Listing'] as const;
const LEAVE = 'This tab has changes that are not saved. Leave without saving?';

export function InsightEditor({ id }: { id: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const { sp, update } = useUrlState();
  const tab = tabByKey(sp.get('tab'));
  const categories = useCategories();
  const key = ['insight', id];
  const article = useQuery({ queryKey: key, queryFn: () => api.get<Insight>(`/insights/${id}`) });

  // unsaved changes in the open tab: ask before switching tabs or leaving the page
  const dirty = useRef(false);
  const onDirty = useCallback((d: boolean) => {
    dirty.current = d;
  }, []);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty.current) e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);
  const openTab = (k: string) => {
    if (k === tab.key || (dirty.current && !window.confirm(LEAVE))) return;
    dirty.current = false;
    update({ tab: k === TABS[0]!.key ? undefined : k });
  };

  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: key }),
      qc.invalidateQueries({ queryKey: ['list', '/insights'] }),
      qc.invalidateQueries({ queryKey: CATEGORIES_KEY }),
    ]);

  const act = useMutation({
    mutationFn: (path: 'publish' | 'unpublish') => api.post(`/insights/${id}/${path}`),
    onSuccess: async (_d, path) => {
      await refresh();
      toast({
        tone: 'green',
        message:
          path === 'publish'
            ? 'The article is live on the websites it is on'
            : 'The article was taken offline',
      });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === 'PUBLISH_INCOMPLETE') {
        const missing = (err.details as unknown as { missing?: string[] }).missing ?? [];
        return toast({
          tone: 'red',
          title: 'Not published',
          message: missing.length ? `Fill these in first: ${missing.join(', ')}.` : err.message,
        });
      }
      showApiError(err);
    },
  });
  const remove = useMutation({
    mutationFn: () => api.del(`/insights/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['list', '/insights'] });
      qc.invalidateQueries({ queryKey: CATEGORIES_KEY });
      qc.removeQueries({ queryKey: key });
      toast({ tone: 'green', message: `${article.data?.title ?? 'The article'} was deleted` });
      router.push('/insights');
    },
    onError: (err) => showApiError(err),
  });

  if (article.isPending)
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  if (article.isError)
    return (
      <LoadError
        error={article.error}
        noun="article"
        backHref="/insights"
        backLabel="All articles"
        retrying={article.isFetching}
        onRetry={() => article.refetch()}
      />
    );

  const a = article.data;
  const live = a.status === 'published';
  const category = categories.data?.find((c) => c.id === a.categoryId);
  const options = { categoryId: (categories.data ?? []).map((c) => ({ value: c.id, label: c.label })) };
  const panelProps = { onSaved: refresh, onDirty };

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link
          href="/insights"
          className="inline-flex text-sm font-medium text-ink-soft transition-colors hover:text-accent"
        >
          ← All articles
        </Link>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 space-y-2">
            <h1 className="text-2xl font-bold tracking-tight break-words text-ink sm:text-3xl">{a.title}</h1>
            <div className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
              <Badge tone={live ? 'green' : 'gray'}>{STATUS_LABEL[a.status]}</Badge>
              {category && <span>{category.label}</span>}
              <span className="font-mono text-xs break-all">/insights/{a.slug}</span>
              <span>· Last changed {fmtDate(a.updatedAt)}</span>
            </div>
          </div>
          <Button
            variant={live ? 'default' : 'primary'}
            loading={act.isPending}
            onClick={() => act.mutate(live ? 'unpublish' : 'publish')}
          >
            {live ? 'Take article offline' : 'Put article live'}
          </Button>
        </div>
        <p className="text-sm text-ink-soft">
          The article shows on a website when it is live and that website is ticked in its Websites tab. Every
          tab is saved on its own.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
        {/* phones: a dropdown, no sideways scrolling */}
        <label className="block lg:hidden">
          <span className="mb-1.5 block text-sm font-semibold text-ink">Part of the article</span>
          <select className={inputClass} value={tab.key} onChange={(e) => openTab(e.target.value)}>
            {GROUPS.map((g) => (
              <optgroup key={g} label={g}>
                {TABS.filter((t) => t.group === g).map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <nav aria-label="Parts of the article" className="hidden lg:block">
          <div className="sticky top-4 space-y-4 rounded-3xl border border-line bg-surface p-3 shadow-sm">
            {GROUPS.map((g) => (
              <div key={g} className="space-y-1 border-t border-line pt-3 first:border-t-0 first:pt-0">
                <p className="flex items-center gap-2 px-3 pb-1 text-xs font-bold tracking-wider text-ink uppercase">
                  <span aria-hidden className="h-3.5 w-1 rounded-full bg-accent" />
                  {g}
                </p>
                {TABS.filter((t) => t.group === g).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    aria-current={t.key === tab.key ? 'page' : undefined}
                    onClick={() => openTab(t.key)}
                    className={`block w-full rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${
                      t.key === tab.key
                        ? 'bg-accent-soft text-accent'
                        : 'text-ink-soft hover:bg-canvas hover:text-ink'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </nav>

        <div className="min-w-0 space-y-6">
          {/* key: a new tab (or fresh data after a save) gets a fresh form */}
          {tab.custom === 'websites' ? (
            <InsightWebsitesPanel key={tab.key} insightId={a.id} {...panelProps} />
          ) : tab.custom === 'body' ? (
            <BodyEditor key={`${tab.key}-${a.updatedAt}`} article={a} {...panelProps} />
          ) : tab.custom === 'related' ? (
            <PickerPanel
              key={`${tab.key}-${a.updatedAt}`}
              kind="insightRelated"
              solutionId={a.id}
              initial={a.related.map((x) => ({ id: x.id, title: x.title, slug: x.slug, status: x.status }))}
              title="Related articles"
              text={tab.text}
              {...panelProps}
            />
          ) : (
            <InsightTabPanel key={tab.key} tab={tab} article={a} options={options} {...panelProps} />
          )}
          {tab.key === TABS[0]!.key && (
            <DeleteCard
              title="Delete this article"
              text="Its page and its place on every website are removed. Other articles drop it from Related. This cannot be undone."
              label="Delete article"
              confirm={`Delete ${a.title}? Its page and its place on every website are removed too. This cannot be undone.`}
              deleting={remove.isPending}
              onDelete={() => remove.mutate()}
            />
          )}
        </div>
      </div>
    </div>
  );
}
