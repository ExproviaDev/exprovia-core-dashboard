'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Badge, Button, inputClass, Modal, Spinner, Switch } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { showApiError } from '@/lib/formErrors';
import { useUrlState } from '@/lib/useUrlState';
import { isMegaMenu } from '@/schemas/section';
import { MegaMenuEditor } from './MegaMenuEditor';
import { SectionEditor, TYPE_LABEL } from './SectionEditor';
import type { Section, SiteOption } from './types';

const box = 'rounded-3xl border border-line bg-surface shadow-sm';

export default function SectionsPage() {
  const qc = useQueryClient();
  const { sp, update } = useUrlState();
  // "new" = the add form; a Section = editing it
  const [editing, setEditing] = useState<Section | 'new' | null>(null);

  const sites = useQuery({
    queryKey: ['section-sites'],
    queryFn: () => api.get<SiteOption[]>('/sections/sites'),
  });
  // ?siteId= keeps the choice on reload and Back; no (or an unknown) id = the first website
  const siteId = sites.data?.find((s) => s.id === sp.get('siteId'))?.id ?? sites.data?.[0]?.id;

  const sections = useQuery({
    queryKey: ['sections', siteId],
    queryFn: () => api.get<Section[]>(`/sections/site/${siteId}`),
    enabled: !!siteId,
  });

  const toggle = useMutation({
    mutationFn: (s: Section) => api.patch<Section>(`/sections/${s.id}`, { isActive: !s.isActive }),
    onSuccess: (s) => {
      qc.invalidateQueries({ queryKey: ['sections', siteId] });
      toast({ tone: 'green', message: `${s.sectionKey} is now ${s.isActive ? 'shown' : 'hidden'}` });
    },
    onError: (err) => showApiError(err),
  });

  const saved = (msg: string) => {
    qc.invalidateQueries({ queryKey: ['sections', siteId] });
    setEditing(null);
    toast({ tone: 'green', message: msg });
  };

  const rows = sections.data ?? [];
  const current = editing && editing !== 'new' ? editing : undefined;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Sections</h1>
        <p className="text-ink-soft">
          Parts of a website that are not pages: the home page blocks and the header menu.
        </p>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <select
          aria-label="Website"
          value={siteId ?? ''}
          disabled={!sites.data?.length}
          onChange={(e) => update({ siteId: e.target.value })}
          className={`${inputClass} w-full sm:max-w-xs`}
        >
          {sites.isPending && <option value="">Loading websites…</option>}
          {sites.data?.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
              {s.isActive ? '' : ' (turned off)'}
            </option>
          ))}
        </select>
        <Button variant="primary" disabled={!siteId || !sections.data} onClick={() => setEditing('new')}>
          <span aria-hidden className="text-lg leading-none">
            +
          </span>
          New section
        </Button>
      </div>

      {sites.isError || sections.isError ? (
        <div role="alert" className={`${box} space-y-3 p-8 text-center`}>
          <p className="font-semibold text-ink">Could not load the sections</p>
          <p className="text-sm text-ink-soft">{(sites.error ?? sections.error)?.message}</p>
          <Button
            loading={sites.isFetching || sections.isFetching}
            onClick={() => (sites.isError ? sites.refetch() : sections.refetch())}
          >
            Try again
          </Button>
        </div>
      ) : sites.isPending || (siteId && sections.isPending) ? (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      ) : !siteId ? (
        <p className={`${box} p-8 text-center text-sm text-ink-soft`}>There are no websites yet.</p>
      ) : rows.length === 0 ? (
        <p className={`${box} p-8 text-center text-sm text-ink-soft`}>
          This website has no sections yet. Press “New section” to add one.
        </p>
      ) : (
        <div className={`${box} overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-canvas/60 text-xs tracking-wide text-ink-soft uppercase">
                <tr>
                  <th className="px-4 py-3 font-semibold">Section</th>
                  <th className="hidden px-4 py-3 font-semibold sm:table-cell">Order</th>
                  <th className="hidden px-4 py-3 font-semibold md:table-cell">Last changed</th>
                  <th className="px-4 py-3 font-semibold">Shown</th>
                  <th className="px-4 py-3">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-4">
                      <span className="flex flex-wrap items-center gap-2">
                        <Badge tone={s.sectionType === 'NAVIGATION' ? 'blue' : 'gray'}>
                          {TYPE_LABEL[s.sectionType]}
                        </Badge>
                        <span className="font-mono text-xs text-ink">{s.sectionKey}</span>
                      </span>
                    </td>
                    <td className="hidden px-4 py-4 text-ink-soft tabular-nums sm:table-cell">
                      {s.displayOrder}
                    </td>
                    <td className="hidden px-4 py-4 whitespace-nowrap text-ink-soft md:table-cell">
                      {fmtDate(s.updatedAt)}
                    </td>
                    <td className="px-4 py-4">
                      <Switch
                        label=""
                        aria-label={`Show ${s.sectionKey} on the website`}
                        checked={s.isActive}
                        disabled={toggle.isPending && toggle.variables?.id === s.id}
                        onChange={() => toggle.mutate(s)}
                      />
                    </td>
                    <td className="px-4 py-4 text-right">
                      <Button
                        className="px-3.5 py-1.5"
                        aria-label={`Edit ${s.sectionKey}`}
                        onClick={() => setEditing(s)}
                      >
                        Edit
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={!!editing && !!siteId}
        onClose={() => setEditing(null)}
        title={current ? (isMegaMenu(current) ? 'Header menu' : `Edit ${current.sectionKey}`) : 'New section'}
        wide={!!current && isMegaMenu(current)}
      >
        {siteId &&
          editing &&
          (current && isMegaMenu(current) ? (
            <MegaMenuEditor
              key={current.id}
              siteId={siteId}
              section={current}
              onSaved={saved}
              onCancel={() => setEditing(null)}
            />
          ) : (
            <SectionEditor
              key={current?.id ?? 'new'}
              siteId={siteId}
              section={current}
              existing={rows}
              onSaved={saved}
              onCancel={() => setEditing(null)}
            />
          ))}
      </Modal>
    </div>
  );
}
