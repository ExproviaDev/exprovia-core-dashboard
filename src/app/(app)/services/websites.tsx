'use client';

import { useQuery } from '@tanstack/react-query';
import { useId } from 'react';
import { api } from '@/lib/api';
import type { SiteOption } from '../sections/types';

// Which websites show a main service or a service. Backend: src/services/siteAccess.service.ts

/** Every website (name and slug). Writers may read it, unlike /sites. Same cache as the Mappings page. */
export function useSiteOptions() {
  return useQuery({ queryKey: ['section-sites'], queryFn: () => api.get<SiteOption[]>('/sections/sites') });
}

/** The website names of these ids, in the list's order */
export const siteNames = (sites: SiteOption[] | undefined, ids: string[]) =>
  (sites ?? []).filter((s) => ids.includes(s.id)).map((s) => s.name);

/** The two cards above the checkboxes: Every website, or Only the websites I tick */
export function SiteModeChoice({
  all,
  onChange,
  everyText,
  onlyText,
}: {
  all: boolean;
  onChange: (all: boolean) => void;
  everyText: string;
  onlyText: string;
}) {
  const name = useId();
  return (
    <div role="radiogroup" aria-label="Which websites" className="grid gap-2 sm:grid-cols-2">
      {[
        { v: true, label: 'Every website', text: everyText },
        { v: false, label: 'Only the websites I tick', text: onlyText },
      ].map((o) => (
        <label
          key={String(o.v)}
          className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-2xl border p-3 transition-colors ${
            all === o.v ? 'border-accent bg-accent-soft/50' : 'border-line hover:bg-canvas'
          }`}
        >
          <input
            type="radio"
            name={name}
            className="mt-0.5 size-4 shrink-0 accent-accent"
            checked={all === o.v}
            onChange={() => onChange(o.v)}
          />
          <span className="space-y-0.5">
            <span className="block font-semibold text-ink">{o.label}</span>
            <span className="block text-xs text-ink-faint">{o.text}</span>
          </span>
        </label>
      ))}
    </div>
  );
}

/** One checkbox per website. `warn` puts a short note beside a website (for example why it stays hidden). */
export function SiteChecks({
  sites,
  value,
  onChange,
  legend,
  error,
  warn,
}: {
  sites: SiteOption[];
  value: string[];
  onChange: (ids: string[]) => void;
  legend: string;
  error?: string;
  warn?: (site: SiteOption, checked: boolean) => string | undefined;
}) {
  const msgId = useId();
  const toggle = (id: string, on: boolean) =>
    onChange(
      on
        ? sites.filter((s) => s.id === id || value.includes(s.id)).map((s) => s.id)
        : value.filter((v) => v !== id),
    );
  return (
    <fieldset className="space-y-2" aria-describedby={error ? msgId : undefined}>
      <legend className="sr-only">{legend}</legend>
      {sites.length === 0 && (
        <p className="text-sm text-ink-faint">No websites yet. Add one under Websites.</p>
      )}
      <ul className="grid gap-2 sm:grid-cols-2">
        {sites.map((s) => {
          const checked = value.includes(s.id);
          const note = warn?.(s, checked);
          return (
            <li key={s.id}>
              <label
                className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-2xl border p-3 transition-colors ${
                  checked ? 'border-accent bg-accent-soft/50' : 'border-line hover:bg-canvas'
                }`}
              >
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 shrink-0 accent-accent"
                  checked={checked}
                  onChange={(e) => toggle(s.id, e.target.checked)}
                />
                <span className="min-w-0 space-y-0.5">
                  <span className="block font-semibold break-words text-ink">{s.name}</span>
                  <span className="block font-mono text-xs break-all text-ink-faint">
                    {s.slug}
                    {!s.isActive && ' · turned off'}
                  </span>
                  {note && <span className="block text-xs font-medium text-warning">{note}</span>}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {error && (
        <p id={msgId} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}
