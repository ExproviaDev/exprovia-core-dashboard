'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { Button } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { slugify } from '@/schemas/common';
import type { FieldDef } from '@/schemas/serviceFields';
import { FieldsEditor } from '../../services/editor/FieldsEditor';
import type { Picked, PluginCardForm, PluginForm } from '../types';
import { CatalogPicker } from './CatalogPicker';

/** A plugin in the list */
type PluginRow = { id: string; slug: string; name: string; logoSrc: string | null; note: string | null };

const PLUGINS = '/work-integrations';
const MAX_CARDS = 12;

/** One card, top to bottom as the page shows it */
const CARD_FIELDS: FieldDef[] = [
  { kind: 'icon', name: 'icon', label: 'Icon', optional: true },
  {
    kind: 'text',
    name: 'stage',
    label: 'Small label above the title (optional)',
    hint: 'e.g. "Capture enquiries". The page numbers the cards itself.',
  },
  { kind: 'text', name: 'name', label: 'Title', hint: 'e.g. "Forms & lead capture".' },
  { kind: 'textarea', name: 'description', label: 'Description (optional)', wide: true, rows: 2 },
];

/** What one plugin did on this project, under its name in the card */
const PLUGIN_FIELDS: FieldDef[] = [
  { kind: 'text', name: 'title', label: 'Title', hint: 'Usually the plugin’s name, e.g. "FormAssembly".' },
  {
    kind: 'textarea',
    name: 'note',
    label: 'What it did here (optional)',
    hint: 'e.g. "Enterprise forms connected to Salesforce."',
    wide: true,
    rows: 2,
  },
];

/** A plugin from the list as it starts in a card: its name and note, to change for this project */
export const toPlugin = (row: PluginRow): PluginForm => ({
  id: row.id,
  slug: row.slug,
  name: row.name,
  logoSrc: row.logoSrc,
  title: row.name,
  note: row.note ?? '',
});

/**
 * The cards of the "Plugins & integrations" section: each one a job on the site (its icon, label,
 * title and description), then the plugins that did it, each with its own title and line.
 */
export function PluginCards() {
  const qc = useQueryClient();
  const { control, setValue, clearErrors, formState } = useFormContext<{ cards: PluginCardForm[] }>();
  const { fields, append, remove, move } = useFieldArray({ control, name: 'cards' });
  const cards = (useWatch({ control, name: 'cards' }) ?? []) as PluginCardForm[];

  const plugins = useQuery({
    queryKey: ['work-catalog', PLUGINS],
    queryFn: () => api.get<PluginRow[]>(PLUGINS),
    staleTime: 30_000,
  });

  // a plugin goes in one card only
  const used = new Set(cards.flatMap((c) => (c.items ?? []).map((x) => x.id)));
  const known = (plugins.data ?? []).map((x) => x.name);

  const create = async (name: string): Promise<Picked> => {
    try {
      const row = await api.post<PluginRow>(PLUGINS, { name, slug: slugify(name, 100) });
      await qc.invalidateQueries({ queryKey: ['work-catalog', PLUGINS] });
      toast({ tone: 'green', message: `${row.name} was added to the list` });
      return toPlugin(row);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409)
        toast({
          tone: 'red',
          title: 'Not added',
          message: 'A plugin with this name is already in the list.',
        });
      else showApiError(err);
      throw err;
    }
  };

  const addCard = () => {
    if (fields.length >= MAX_CARDS) {
      toast({ tone: 'red', title: 'Not added', message: `The most is ${MAX_CARDS} cards.` });
      return;
    }
    // a new card goes last, and its title is ready to type in
    append(
      { icon: '', stage: '', name: '', description: '', items: [] },
      { focusName: `cards.${fields.length}.name` },
    );
  };

  const rootError = (formState.errors.cards as { message?: string } | undefined)?.message;

  return (
    <section className="space-y-4 rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
      <div className="space-y-1">
        <h2 className="text-lg font-bold text-ink">Cards</h2>
        <p className="text-sm text-ink-soft">
          One card for each job on the site, in the order a visitor meets them: what it is for, then the
          plugins that do it and what each one did here. A card with no plugins is not shown.
        </p>
      </div>

      {fields.length ? (
        <ol className="space-y-4">
          {fields.map((field, i) => {
            const items = cards[i]?.items ?? [];
            const itemsError = (formState.errors.cards?.[i]?.items as { message?: string } | undefined)
              ?.message;
            return (
              <li key={field.id} className="rounded-2xl border border-line bg-canvas/40 p-4 sm:p-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="font-bold text-ink">
                    Card {i + 1}
                    {cards[i]?.name ? `: ${cards[i]!.name}` : ''}
                  </h3>
                  <span className="flex shrink-0 gap-1">
                    <Button
                      className="px-3"
                      aria-label={`Move card ${i + 1} up`}
                      disabled={i === 0}
                      onClick={() => move(i, i - 1)}
                    >
                      ↑
                    </Button>
                    <Button
                      className="px-3"
                      aria-label={`Move card ${i + 1} down`}
                      disabled={i === fields.length - 1}
                      onClick={() => move(i, i + 1)}
                    >
                      ↓
                    </Button>
                    <Button className="px-3" aria-label={`Remove card ${i + 1}`} onClick={() => remove(i)}>
                      ×
                    </Button>
                  </span>
                </div>
                <FieldsEditor fields={CARD_FIELDS} base={`cards.${i}`} />
                <div className="mt-4">
                  <CatalogPicker
                    bare
                    title="Plugins in this card"
                    text="Pick the plugins that did this job. Each starts with its name and the line from the list: change them for this project."
                    noun="plugin"
                    max={30}
                    value={items}
                    options={(plugins.data ?? []).filter((p) => !used.has(p.id)).map(toPlugin)}
                    known={known}
                    loading={plugins.isPending}
                    error={
                      itemsError ??
                      (plugins.isError
                        ? 'The list could not be loaded. Reload the page to try again.'
                        : undefined)
                    }
                    catalogHref="/work/catalog?tab=plugins"
                    onCreate={create}
                    onChange={(next) => {
                      clearErrors(`cards.${i}.items`);
                      setValue(`cards.${i}.items`, next as PluginForm[], { shouldDirty: true });
                    }}
                    renderDetails={(_item, j) => (
                      <FieldsEditor fields={PLUGIN_FIELDS} base={`cards.${i}.items.${j}`} />
                    )}
                  />
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="rounded-2xl border border-dashed border-line p-4 text-sm text-ink-faint">
          No cards yet. Add one below, then pick its plugins: the section shows on the page once a card has a
          plugin.
        </p>
      )}

      <button
        type="button"
        onClick={addCard}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-accent/50 p-4 text-sm font-semibold text-accent hover:bg-accent/5 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
      >
        <span aria-hidden>+</span> Add a card
      </button>
      {rootError && (
        <p role="alert" className="text-sm text-danger">
          {rootError}
        </p>
      )}
    </section>
  );
}
