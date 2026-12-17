'use client';

import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { FormCard } from '@/components/FormPage';
import { Button, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { slugify } from '@/schemas/common';
import { fromApi, toApi } from '@/schemas/serviceFields';
import { FieldsEditor } from '../../services/editor/FieldsEditor';
import type { CaseStudyRow } from '../../case-studies/types';
import type { Picked, PluginCardForm, WorkEditor, WorkSizeRow } from '../types';
import { CatalogPicker } from './CatalogPicker';
import { PluginCards } from './PluginCards';
import { mainFields, STACK_FIELDS, type PickerKey, type WorkTab } from './tabs';

type Values = {
  main: Record<string, unknown>;
  lists: Record<string, unknown>;
  pick: Partial<Record<PickerKey, Picked[]>>;
  cards: PluginCardForm[];
};

type Row = {
  id: string;
  slug: string;
  name?: string;
  title?: string;
  icon?: string | null;
  logoSrc?: string | null;
  // a technology: the text a project starts with
  layer?: string | null;
  summary?: string | null;
  whyUsed?: string | null;
  compareNote?: string | null;
  alternatives?: string[];
};

/** Each picker: where its choices come from, the field it saves, and where new ones are added */
const PICKERS: Record<
  PickerKey,
  {
    title: string;
    text: string;
    noun: string;
    list: string;
    field: string;
    max: number;
    from: (w: WorkEditor) => Picked[];
    create?: (name: string) => object;
    catalogHref: string;
    kind: 'icon' | 'logo' | 'plain';
    /** each one has its own text on this project (the stack) */
    details?: boolean;
  }
> = {
  industries: {
    title: 'Industries',
    text: 'The filters on /work. Needed to publish.',
    noun: 'industry',
    list: '/work-categories',
    field: 'categoryIds',
    max: 10,
    from: (w) => w.categories,
    create: (name) => ({ name, slug: slugify(name, 100), status: 'published' }),
    catalogHref: '/work/categories',
    kind: 'plain',
  },
  platforms: {
    title: 'Platforms',
    text: 'What it runs on: hosting, CMS, framework. The stack starts with these. A new one starts with the text from the list: change it here for this project.',
    noun: 'platform',
    list: '/work-technologies',
    field: 'platforms',
    details: true,
    max: 20,
    from: (w) => w.platforms,
    create: (name) => ({ name, slug: slugify(name, 100), layer: 'Platform' }),
    catalogHref: '/work/catalog?tab=technologies',
    kind: 'logo',
  },
  builtWith: {
    title: 'Built with',
    text: 'Libraries, frameworks and tools, after the platforms. A technology is either a platform or here, not both.',
    noun: 'technology',
    list: '/work-technologies',
    field: 'builtWith',
    details: true,
    max: 40,
    from: (w) => w.builtWith,
    create: (name) => ({ name, slug: slugify(name, 100) }),
    catalogHref: '/work/catalog?tab=technologies',
    kind: 'logo',
  },
  related: {
    title: 'Similar projects',
    text: 'Only live projects on the same website show.',
    noun: 'project',
    list: '/work/options',
    field: 'relatedIds',
    max: 12,
    from: (w) => w.related.map((r) => ({ id: r.id, slug: r.slug, name: r.title })),
    catalogHref: '/work',
    kind: 'plain',
  },
};

/**
 * API row → picker item: features keep their icon, technologies and plugins their logo. With
 * details, a technology brings its text (the project's, or the list's for a new pick).
 */
const toPicked = (row: Row, kind: 'icon' | 'logo' | 'plain', details?: boolean): Picked => ({
  id: row.id,
  slug: row.slug,
  name: row.name ?? row.title ?? row.slug,
  ...(kind === 'icon' ? { icon: row.icon ?? null } : kind === 'logo' ? { logoSrc: row.logoSrc ?? null } : {}),
  ...(details && {
    layer: row.layer ?? '',
    summary: row.summary ?? '',
    whyUsed: row.whyUsed ?? '',
    compareNote: row.compareNote ?? '',
    alternatives: row.alternatives ?? [],
  }),
});

const catalogKey = (list: string) => ['work-catalog', list];

function toForm(tab: WorkTab, work: WorkEditor): Values {
  const pick: Values['pick'] = {};
  for (const key of tab.pickers ?? [])
    pick[key] = PICKERS[key].from(work).map((x) => toPicked(x, PICKERS[key].kind, PICKERS[key].details));
  const cards: PluginCardForm[] = tab.pluginCards
    ? work.integrationGroups.map((g) => ({
        icon: g.icon ?? '',
        stage: g.stage ?? '',
        name: g.name,
        description: g.description ?? '',
        items: g.items.map((x) => ({
          id: x.id,
          slug: x.slug,
          name: x.name,
          logoSrc: x.logoSrc ?? null,
          title: x.title,
          note: x.note ?? '',
        })),
      }))
    : [];
  return { main: fromApi(mainFields(tab), work), lists: fromApi(tab.lists ?? [], work), pick, cards };
}

/** The server's field (e.g. "builtWithIds" or "builtWithIds.2") → the picker that shows it */
const pickerOf = (path: string) =>
  (Object.keys(PICKERS) as PickerKey[]).find(
    (k) => path === PICKERS[k].field || path.startsWith(`${PICKERS[k].field}.`),
  );

export function WorkTabPanel({
  tab,
  work,
  onSaved,
  onDirty,
}: {
  tab: WorkTab;
  work: WorkEditor;
  onSaved: () => Promise<unknown>;
  onDirty: (dirty: boolean) => void;
}) {
  const qc = useQueryClient();
  const values = useMemo(() => toForm(tab, work), [tab, work]);
  const form = useForm<Values>({ values });
  const { isDirty, errors } = form.formState;
  useEffect(() => onDirty(isDirty), [isDirty, onDirty]);
  const pickers = tab.pickers ?? [];
  // the overview button's case study: every case study (this project's first; a draft is marked)
  const wantsCaseStudies = mainFields(tab).some((f) => f.name === 'overviewCaseStudyId');
  const caseStudies = useQuery({
    queryKey: ['case-study-options'],
    queryFn: () => api.list<CaseStudyRow>('/case-studies?limit=100'),
    staleTime: 30_000,
    enabled: wantsCaseStudies,
  });
  // the size selects: the catalog's sizes, smallest first
  const wantsSizes = mainFields(tab).some((f) => f.name === 'sizeFromId');
  const sizes = useQuery({
    queryKey: catalogKey('/work-sizes'),
    queryFn: () => api.get<WorkSizeRow[]>('/work-sizes'),
    staleTime: 30_000,
    enabled: wantsSizes,
  });
  const sizeOptions = (sizes.data ?? []).map((s) => ({ value: s.id, label: s.name }));
  const own = new Set((work.caseStudies ?? []).map((c) => c.id));
  const options = {
    sizeFromId: sizeOptions,
    sizeToId: sizeOptions,
    overviewCaseStudyId: [...(caseStudies.data?.data ?? [])]
      .sort((a, b) => Number(own.has(b.id)) - Number(own.has(a.id)) || a.client.localeCompare(b.client))
      .map((c) => ({
        value: c.id,
        label: `${c.client}: ${c.headline}${own.has(c.id) ? ' (this project)' : ''}${c.status === 'published' ? '' : ' (draft, no button)'}`,
      })),
  };
  const picked = useWatch({ control: form.control, name: 'pick' }) as Values['pick'];

  // the choices of every picker on this tab (platforms and built with share one list)
  const lists = [...new Set(pickers.map((k) => PICKERS[k].list))];
  const results = useQueries({
    queries: lists.map((list) => ({
      queryKey: catalogKey(list),
      queryFn: () => api.get<Row[]>(list),
      staleTime: 30_000,
    })),
  });
  const choices = (key: PickerKey) => {
    const r = results[lists.indexOf(PICKERS[key].list)];
    let rows = (r?.data ?? []).map((x) => toPicked(x, PICKERS[key].kind, PICKERS[key].details));
    if (key === 'related') rows = rows.filter((x) => x.id !== work.id);
    // a technology is a platform or built with: hide the ones in the other list
    const other = key === 'platforms' ? picked.builtWith : key === 'builtWith' ? picked.platforms : undefined;
    if (other) rows = rows.filter((x) => !other.some((o) => o.id === x.id));
    const known = (r?.data ?? []).map((x) => x.name ?? x.title ?? x.slug);
    return { rows, known, loading: !!r?.isPending, failed: !!r?.isError };
  };

  const create = async (key: PickerKey, name: string) => {
    const p = PICKERS[key];
    try {
      const row = await api.post<Row>(p.list, p.create!(name));
      await qc.invalidateQueries({ queryKey: catalogKey(p.list) });
      toast({ tone: 'green', message: `${row.name ?? name} was added to the list` });
      return toPicked(row, p.kind, p.details);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409)
        toast({
          tone: 'red',
          title: 'Not added',
          message: `A ${p.noun} with this name is already in the list.`,
        });
      else showApiError(err);
      throw err;
    }
  };

  const save = useMutation({
    mutationFn: async (v: Values) => {
      const body: Record<string, unknown> = {
        ...toApi(mainFields(tab), v.main),
        ...toApi(tab.lists ?? [], v.lists),
      };
      for (const key of pickers)
        body[PICKERS[key].field] = (v.pick[key] ?? []).map((x) =>
          PICKERS[key].details
            ? {
                technologyId: x.id,
                layer: x.layer ?? '',
                summary: x.summary ?? '',
                whyUsed: x.whyUsed ?? '',
                compareNote: x.compareNote ?? '',
                alternatives: x.alternatives ?? [],
              }
            : x.id,
        );
      if (tab.pluginCards)
        body.integrationGroups = v.cards.map((c) => ({
          icon: c.icon,
          stage: c.stage,
          name: c.name,
          description: c.description,
          items: c.items.map((x) => ({ integrationId: x.id, title: x.title, note: x.note })),
        }));
      return api.patch(`/work/${work.id}`, body);
    },
    onSuccess: async () => {
      await onSaved();
      toast({ tone: 'green', message: `${tab.label} was saved` });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 409) {
        form.setError('main.slug', { message: 'Another project already uses this slug' });
        toast({ tone: 'red', title: 'Not saved', message: 'The URL slug is already used.' });
        return;
      }
      if (err instanceof ApiError && err.status === 400 && err.details.length) {
        for (const d of err.details) {
          // a card ("integrationGroups.1.name"); a plugin twice goes on its card's list
          if (d.path === 'integrationGroups' || d.path.startsWith('integrationGroups.')) {
            const at = d.path
              .replace(/^integrationGroups/, 'cards')
              .replace(/\.items\.\d+\.integrationId$/, '.items');
            form.setError(at as never, { message: d.message });
            continue;
          }
          const key = pickerOf(d.path);
          if (key) {
            // a technology's own text ("platforms.2.whyUsed") goes under its box
            const own = PICKERS[key].details && /^\d+\.\w/.test(d.path.slice(PICKERS[key].field.length + 1));
            const at = own ? `pick.${key}.${d.path.slice(PICKERS[key].field.length + 1)}` : `pick.${key}`;
            form.setError(at as never, { message: d.message });
            continue;
          }
          const root = tab.lists?.some((f) => d.path === f.name || d.path.startsWith(`${f.name}.`))
            ? 'lists'
            : 'main';
          form.setError(`${root}.${d.path}` as never, { message: d.message });
        }
        toast({
          tone: 'red',
          title: 'Not saved',
          message: 'Some fields need attention. They are marked in red.',
        });
        return;
      }
      showApiError(err);
    },
  });

  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={(e) => {
          // a server error with no input under it would block every later submit
          form.clearErrors();
          form.handleSubmit((v) => save.mutate(v))(e);
        }}
        className="space-y-6"
      >
        {tab.main && (
          <FormCard title={tab.label} text={tab.text}>
            <FieldsEditor fields={tab.main} base="main" />
          </FormCard>
        )}
        {!tab.main && <p className="text-sm text-ink-soft">{tab.text}</p>}
        {/* a select picks its saved value only when its options are there: wait for the case studies */}
        {(wantsCaseStudies && caseStudies.isPending) || (wantsSizes && sizes.isPending) ? (
          <div className="flex justify-center p-6">
            <Spinner />
          </div>
        ) : (
          tab.cards?.map((card) => (
            <FormCard key={card.title} title={card.title} text={card.text}>
              <FieldsEditor fields={card.fields} base="main" options={options} />
            </FormCard>
          ))
        )}
        {tab.pluginCards && <PluginCards />}
        {pickers.map((key) => {
          const p = PICKERS[key];
          const { rows, known, loading, failed } = choices(key);
          const error = (errors.pick?.[key] as { message?: string } | undefined)?.message;
          return (
            <CatalogPicker
              key={key}
              title={p.title}
              text={p.text}
              noun={p.noun}
              max={p.max}
              value={picked[key] ?? []}
              options={rows}
              known={known}
              renderDetails={
                p.details
                  ? (_item, i) => <FieldsEditor fields={STACK_FIELDS} base={`pick.${key}.${i}`} />
                  : undefined
              }
              loading={loading}
              error={
                error ?? (failed ? 'The list could not be loaded. Reload the page to try again.' : undefined)
              }
              catalogHref={p.catalogHref}
              onCreate={p.create ? (name) => create(key, name) : undefined}
              onChange={(next) => {
                form.clearErrors(`pick.${key}` as never);
                form.setValue(`pick.${key}`, next, { shouldDirty: true });
              }}
            />
          );
        })}
        {!((wantsCaseStudies && caseStudies.isPending) || (wantsSizes && sizes.isPending)) &&
          tab.cardsAfter?.map((card) => (
            <FormCard key={card.title} title={card.title} text={card.text}>
              <FieldsEditor fields={card.fields} base="main" options={options} />
            </FormCard>
          ))}
        {tab.lists?.map((field) => (
          <FormCard
            key={field.name}
            title={field.label}
            text="Add, remove and reorder items. This order is used on the website."
          >
            <FieldsEditor fields={[field]} base="lists" />
          </FormCard>
        ))}
        <div className="sticky bottom-0 z-10 -mx-1 flex flex-col-reverse gap-2 rounded-2xl border border-line bg-surface/90 p-3 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
          <p className="hidden text-sm text-ink-soft sm:block">
            {isDirty ? 'You have unsaved changes in this tab.' : 'No changes in this tab.'}
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button disabled={!isDirty || save.isPending} onClick={() => form.reset(values)}>
              Undo changes
            </Button>
            <Button type="submit" variant="primary" loading={save.isPending} disabled={!isDirty}>
              Save {tab.label.toLowerCase()}
            </Button>
          </div>
        </div>
      </form>
    </FormProvider>
  );
}
