'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button, Field, inputClass, Spinner } from '@/components/ui';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { useSiteOptions } from '../services/websites';
import type { WorkCategory, WorkRow } from './types';

type WorkResult = { value: string; label: string; detail?: string | null };
type WorkFact = { label: string; value: string };
type WorkHighlight = { icon: string; title: string; description: string };
type WorkGalleryItem = { src: string; alt: string; caption?: string | null };
type WorkProcessStep = { title: string; description: string; duration?: string | null };
type FormData = {
  id?: string;
  siteIds?: string[];
  categories?: WorkCategory[];
  categoryIds: string[];
  tags: string[];
  results: WorkResult[];
  stack: string[];
  facts: WorkFact[];
  services: string[];
  highlights: WorkHighlight[];
  gallery: WorkGalleryItem[];
  process: WorkProcessStep[];
  [key: string]: unknown;
  techStack?: { group: string; items: string[] }[];
  related?: { id: string; slug: string }[];
  sections?: { sectionKey: string; eyebrow: string | null; heading: string | null; intro: string | null }[];
};
const empty: FormData = {
  slug: '',
  client: '',
  sector: '',
  headline: '',
  summary: '',
  visualKind: 'image',
  visualSrc: '',
  visualAlt: '',
  overlayTitle: '',
  overlayText: '',
  featured: false,
  hasPage: true,
  categoryIds: [],
  tags: [],
  results: [],
  stack: [],
  facts: [],
  services: [],
  highlights: [],
  gallery: [],
  process: [],
  techStack: [],
  relatedIds: [],
  sectionHeadings: [],
  siteIds: [],
};
const lines = (items: string[] = []) => items.join('\n');
const splitLines = (value: string) =>
  value
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);

export function WorkForm({ id }: { id?: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const sites = useSiteOptions();
  const cats = useQuery({
    queryKey: ['work-categories'],
    queryFn: () => api.get<WorkCategory[]>('/work-categories'),
  });
  const allWorks = useQuery({
    queryKey: ['work-options'],
    queryFn: () => api.list<WorkRow>('/work?limit=100').then((result) => result.data),
  });
  const one = useQuery({
    queryKey: ['work', id],
    queryFn: () => api.get<FormData>(`/work/${id}`),
    enabled: !!id,
  });
  const [form, setForm] = useState<FormData>(empty);
  const [tagLines, setTagLines] = useState('');
  const [listDraft, setListDraft] = useState<Record<string, string>>({});
  // Hydrate the editable fields from the async API response when opening an existing item.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (one.data) {
      setForm({ ...empty, ...one.data, categoryIds: one.data.categories?.map((x) => x.id) ?? [] });
      setTagLines((one.data.tags ?? []).join('\n'));
      setListDraft({
        stack: lines(one.data.stack),
        services: lines(one.data.services),
        results: (one.data.results ?? [])
          .map((x) => [x.value, x.label, x.detail ?? ''].join(' | '))
          .join('\n'),
        facts: (one.data.facts ?? []).map((x) => [x.label, x.value].join(' | ')).join('\n'),
        highlights: (one.data.highlights ?? [])
          .map((x) => [x.icon, x.title, x.description].join(' | '))
          .join('\n'),
        gallery: (one.data.gallery ?? []).map((x) => [x.src, x.alt, x.caption ?? ''].join(' | ')).join('\n'),
        process: (one.data.process ?? [])
          .map((x) => [x.title, x.description, x.duration ?? ''].join(' | '))
          .join('\n'),
        techStack: (one.data.techStack ?? []).map((x) => `${x.group} | ${x.items.join(', ')}`).join('\n'),
        sectionHeadings: (one.data.sections ?? [])
          .map((x) => [x.sectionKey, x.eyebrow ?? '', x.heading ?? '', x.intro ?? ''].join(' | '))
          .join('\n'),
      });
      setForm((s) => ({ ...s, relatedIds: (one.data.related ?? []).map((x) => x.id) }));
    }
  }, [one.data]);
  /* eslint-enable react-hooks/set-state-in-effect */
  const save = useMutation({
    mutationFn: async () => {
      const rows = (key: string, count: number) =>
        splitLines(listDraft[key] ?? '').map((line) => {
          const p = line.split('|').map((x) => x.trim());
          return Array.from({ length: count }, (_, i) => p[i] ?? '');
        });
      const techStack = splitLines(listDraft.techStack ?? '').map((line) => {
        const [group, items = ''] = line.split('|');
        return {
          group: group.trim(),
          items: items
            .split(',')
            .map((x) => x.trim())
            .filter(Boolean),
        };
      });
      const sectionHeadings = rows('sectionHeadings', 4).map(([key, eyebrow, heading, intro]) => ({
        key,
        eyebrow: eyebrow || null,
        heading: heading || null,
        intro: intro || null,
      }));
      const body = {
        ...form,
        tags: splitLines(tagLines),
        stack: splitLines(listDraft.stack),
        services: splitLines(listDraft.services),
        results: rows('results', 3).map(([value, label, detail]) => ({
          value,
          label,
          detail: detail || null,
        })),
        facts: rows('facts', 2).map(([label, value]) => ({ label, value })),
        highlights: rows('highlights', 3).map(([icon, title, description]) => ({ icon, title, description })),
        gallery: rows('gallery', 3).map(([src, alt, caption]) => ({ src, alt, caption: caption || null })),
        process: rows('process', 3).map(([title, description, duration]) => ({
          title,
          description,
          duration: duration || null,
        })),
        techStack,
        sectionHeadings,
      };
      let row: { id: string };
      if (id) {
        row = await api.patch(`/work/${id}`, body);
        await api.put(`/work/${id}/sites`, { siteIds: form.siteIds ?? [] });
      } else {
        row = await api.post('/work', body);
        await api.put(`/work/${row.id}/sites`, { siteIds: form.siteIds ?? [] });
      }
      return row;
    },
    onSuccess: async (row) => {
      await qc.invalidateQueries({ queryKey: ['/work'] });
      router.push(`/work/edit?id=${row.id}`);
    },
    onError: (err) => showApiError(err),
  });
  const publish = useMutation({
    mutationFn: () => api.post(`/work/${id}/publish`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['work', id] }),
    onError: (err) => showApiError(err),
  });
  const unpublish = useMutation({
    mutationFn: () => api.post(`/work/${id}/unpublish`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['work', id] }),
    onError: (err) => showApiError(err),
  });
  const archive = useMutation({
    mutationFn: () => api.post(`/work/${id}/archive`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['work', id] }),
    onError: (err) => showApiError(err),
  });
  const field = (key: string, label: string, multiline = false) => (
    <Field label={label}>
      {(fid) =>
        multiline ? (
          <textarea
            id={fid}
            className={`${inputClass} min-h-24`}
            value={String(form[key] ?? '')}
            onChange={(e) => setForm((s) => ({ ...s, [key]: e.target.value }))}
          />
        ) : (
          <input
            id={fid}
            className={inputClass}
            value={String(form[key] ?? '')}
            onChange={(e) => setForm((s) => ({ ...s, [key]: e.target.value }))}
          />
        )
      }
    </Field>
  );
  const listField = (key: string, label: string, hint: string) => (
    <Field label={label} hint={hint}>
      {(fid) => (
        <textarea
          id={fid}
          className={`${inputClass} min-h-24 font-mono text-sm`}
          value={listDraft[key] ?? ''}
          onChange={(e) => setListDraft((s) => ({ ...s, [key]: e.target.value }))}
        />
      )}
    </Field>
  );
  if (id && one.isPending)
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  if (one.isError) return <p role="alert">Could not load this Work item.</p>;
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
      className="space-y-6"
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <button type="button" className="text-sm text-accent" onClick={() => router.push('/work')}>
            ← All Work
          </button>
          <h1 className="text-2xl font-bold text-ink">{id ? 'Edit Work' : 'Add Work'}</h1>
        </div>
        <div className="flex gap-2">
          {id && (
            <>
              <Button type="button" onClick={() => publish.mutate()} loading={publish.isPending}>
                Publish
              </Button>
              <Button type="button" onClick={() => unpublish.mutate()} loading={unpublish.isPending}>
                Unpublish
              </Button>
              <Button type="button" onClick={() => archive.mutate()} loading={archive.isPending}>
                Archive
              </Button>
            </>
          )}
          <Button type="submit" variant="primary" loading={save.isPending}>
            Save Work
          </Button>
        </div>
      </header>
      <section className="grid gap-4 rounded-2xl border border-line bg-surface p-5 md:grid-cols-2">
        {field('slug', 'URL slug')}
        {field('client', 'Client')}
        {field('sector', 'Sector')}
        {field('tone', 'Card accent (p, s or t)')}
        <Field label="Card visual type">
          {(fid) => (
            <select
              id={fid}
              className={inputClass}
              value={String(form.visualKind ?? 'image')}
              onChange={(e) => setForm((s) => ({ ...s, visualKind: e.target.value }))}
            >
              <option value="image">Image</option>
              <option value="mockup">Mockup</option>
              <option value="video">Video</option>
            </select>
          )}
        </Field>
        {field('headline', 'Headline')}
        {field('summary', 'Summary', true)}
        {field('visualSrc', 'Card image URL')}
        {field('visualAlt', 'Image alt text')}
        {field('mockup', 'Built-in mockup name')}
        {field('overlayTitle', 'Visual overlay title')}
        {field('overlayText', 'Visual overlay text', true)}
        {field('heroEyebrow', 'Hero eyebrow')}
        {field('heroIntro', 'Page intro', true)}
        {field('heroCoverSrc', 'Page cover URL')}
        {field('heroCoverAlt', 'Page cover alt text')}
        {field('liveUrl', 'Live URL')}
        {field('storyLabel', 'Alternate story link label')}
        {field('storyHref', 'Alternate story link URL')}
        {field('updatedOn', 'Last updated date (YYYY-MM-DD)')}
        {field('challenge', 'Challenge', true)}
        {field('solution', 'Solution', true)}
        {field('outcome', 'Outcome', true)}
        {field('seoTitle', 'SEO title')}
        {field('seoDescription', 'SEO description', true)}
        {field('resultsNote', 'Results note', true)}
        {field('testimonialQuote', 'Testimonial quote', true)}
        {field('testimonialName', 'Testimonial name')}
        {field('testimonialRole', 'Testimonial role')}
        {field('testimonialAvatarSrc', 'Testimonial avatar URL')}
        {field('testimonialAvatarAlt', 'Testimonial avatar alt text')}
        {field('ctaLabel', 'CTA label')}
        {field('ctaHref', 'CTA link')}
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={!!form.featured}
            onChange={(e) => setForm((s) => ({ ...s, featured: e.target.checked }))}
          />
          Featured on homepage
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={!!form.hasPage}
            onChange={(e) => setForm((s) => ({ ...s, hasPage: e.target.checked }))}
          />
          Has detail page
        </label>
        <Field label="Work tags (one per line; order is preserved)">
          {(fid) => (
            <textarea
              id={fid}
              className={`${inputClass} min-h-24`}
              value={tagLines}
              onChange={(e) => setTagLines(e.target.value)}
              placeholder={'AI assistant\nOrder lookup'}
            />
          )}
        </Field>
        {listField('results', 'Results', 'One per line: value | label | detail')}
        {listField('stack', 'Technology tags', 'One item per line; order is preserved.')}
        {listField('facts', 'Page facts', 'One per line: label | value')}
        {listField('services', 'Services delivered', 'One item per line.')}
        {listField('highlights', 'Highlights', 'One per line: icon | title | description')}
        {listField('gallery', 'Gallery', 'One per line: image URL | alt text | caption')}
        {listField('process', 'Process steps', 'One per line: title | description | duration')}
        {listField(
          'techStack',
          'Technology groups',
          'One per line: group name | comma-separated technologies',
        )}
        {listField(
          'sectionHeadings',
          'Section heading overrides',
          'One per line: overview/highlights/gallery/process | eyebrow | heading | intro',
        )}
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">Categories</legend>
          {cats.data?.map((c) => (
            <label key={c.id} className="flex gap-2">
              <input
                type="checkbox"
                checked={(form.categoryIds ?? []).includes(c.id)}
                onChange={(e) =>
                  setForm((s) => ({
                    ...s,
                    categoryIds: e.target.checked
                      ? [...(s.categoryIds ?? []), c.id]
                      : (s.categoryIds ?? []).filter((x: string) => x !== c.id),
                  }))
                }
              />
              {c.name}
            </label>
          ))}
          {!cats.data?.length && <p className="text-sm text-ink-faint">Add categories first.</p>}
        </fieldset>
        {id && (
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">Related Work</legend>
            {allWorks.data
              ?.filter((item) => item.id !== id)
              .map((item) => (
                <label key={item.id} className="flex gap-2">
                  <input
                    type="checkbox"
                    checked={(form.relatedIds as string[]).includes(item.id)}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        relatedIds: e.target.checked
                          ? [...(s.relatedIds as string[]), item.id]
                          : (s.relatedIds as string[]).filter((x) => x !== item.id),
                      }))
                    }
                  />
                  {item.slug}
                </label>
              ))}
          </fieldset>
        )}
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">Websites</legend>
          {sites.data?.map((site) => (
            <label key={site.id} className="flex gap-2">
              <input
                type="checkbox"
                checked={(form.siteIds ?? []).includes(site.id)}
                onChange={(e) =>
                  setForm((s) => ({
                    ...s,
                    siteIds: e.target.checked
                      ? [...(s.siteIds ?? []), site.id]
                      : (s.siteIds ?? []).filter((x: string) => x !== site.id),
                  }))
                }
              />
              {site.name}
            </label>
          ))}
        </fieldset>
      </section>
    </form>
  );
}
