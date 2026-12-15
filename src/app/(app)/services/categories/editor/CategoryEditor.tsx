'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useRef } from 'react';
import { DeleteCard, LoadError } from '@/components/FormPage';
import { Badge, inputClass, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { showApiError } from '@/lib/formErrors';
import { useLeaveGuard } from '@/lib/useLeaveGuard';
import { useUrlState } from '@/lib/useUrlState';
import { CATEGORIES_KEY, STATUS_LABEL, useCategories, type Category } from '../../types';
import { CategoryTabPanel } from './CategoryTabPanel';
import { CategoryWebsitesPanel } from './CategoryWebsitesPanel';
import { GROUPS, TABS, tabByKey } from './tabs';

const LEAVE = 'This tab has changes that are not saved. Leave without saving?';

/** /services/categories/edit?id=… — one service category, a tab per part, like the service editor */
export function CategoryEditor({ id }: { id: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const { sp, update } = useUrlState();
  const tab = tabByKey(sp.get('tab'));
  const key = ['service-category', id];
  const category = useQuery({ queryKey: key, queryFn: () => api.get<Category>(`/service-categories/${id}`) });
  // its number of services: the list has it, the one category does not
  const rows = useCategories();
  const serviceCount = rows.data?.find((r) => r.id === id)?.serviceCount;

  // unsaved changes in the open tab: ask before switching tabs or leaving the page
  const dirty = useRef(false);
  const onDirty = useCallback((d: boolean) => {
    dirty.current = d;
  }, []);
  useLeaveGuard(() => dirty.current, LEAVE);
  const openTab = (k: string) => {
    if (k === tab.key || (dirty.current && !window.confirm(LEAVE))) return;
    dirty.current = false;
    update({ tab: k === TABS[0]!.key ? undefined : k });
  };

  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: key }),
      qc.invalidateQueries({ queryKey: CATEGORIES_KEY }),
      qc.invalidateQueries({ queryKey: ['list', '/services'] }),
      qc.invalidateQueries({ queryKey: ['mappings'] }),
    ]);

  const remove = useMutation({
    mutationFn: () => api.del(`/service-categories/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CATEGORIES_KEY });
      qc.removeQueries({ queryKey: key });
      toast({ tone: 'green', message: `${category.data?.name ?? 'The category'} was deleted` });
      router.push('/services/categories');
    },
    onError: (err) => showApiError(err),
  });

  if (category.isPending)
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  if (category.isError)
    return (
      <LoadError
        error={category.error}
        noun="service category"
        backHref="/services/categories"
        backLabel="Service categories"
        retrying={category.isFetching}
        onRetry={() => category.refetch()}
      />
    );

  const c = category.data;
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link
          href="/services/categories"
          className="inline-flex text-sm font-medium text-ink-soft transition-colors hover:text-accent"
        >
          ← Service categories
        </Link>
        <div className="min-w-0 space-y-2">
          <h1 className="flex items-center gap-3 text-2xl font-bold tracking-tight break-words text-ink sm:text-3xl">
            <span
              aria-hidden
              title={c.color}
              className="size-4 shrink-0 rounded-full ring-1 ring-ink/10"
              style={{ backgroundColor: c.color }}
            />
            {c.name}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
            <Badge tone={c.status === 'published' ? 'green' : 'gray'}>{STATUS_LABEL[c.status]}</Badge>
            <Badge tone={c.overview.title ? 'green' : 'gray'}>
              Overview: {c.overview.title ? 'shown' : 'none yet'}
            </Badge>
            <span className="font-mono text-xs break-all">/services/category/{c.slug}</span>
            {serviceCount !== undefined && (
              <Link href={`/services?categoryId=${c.id}`} className="text-accent hover:underline">
                · {serviceCount} {serviceCount === 1 ? 'service' : 'services'}
              </Link>
            )}
            <span>· Last changed {fmtDate(c.updatedAt)}</span>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
        {/* phones: a dropdown, no sideways scrolling */}
        <label className="block lg:hidden">
          <span className="mb-1.5 block text-sm font-semibold text-ink">Part of the category</span>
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
        <nav aria-label="Parts of the category" className="hidden lg:block">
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
          {/* key: a new tab gets a fresh form */}
          {tab.save === 'websites' ? (
            <CategoryWebsitesPanel
              key={tab.key}
              categoryId={c.id}
              saved={c.siteIds}
              onSaved={refresh}
              onDirty={onDirty}
            />
          ) : (
            <CategoryTabPanel
              key={tab.key}
              tab={tab}
              category={c}
              onSaved={async (fresh) => {
                qc.setQueryData<Category>(key, (old) => (old ? { ...old, ...fresh } : fresh));
                await refresh();
              }}
              onDirty={onDirty}
            />
          )}
          {tab.key === TABS[0]!.key && (
            <DeleteCard
              title="Delete this service category"
              text="Only a category with no services can be deleted: move or delete its services first. This cannot be undone."
              label="Delete category"
              confirm={`Delete ${c.name}? Its page and its place on every website are removed. This cannot be undone.`}
              deleting={remove.isPending}
              onDelete={() => remove.mutate()}
            />
          )}
        </div>
      </div>
    </div>
  );
}
