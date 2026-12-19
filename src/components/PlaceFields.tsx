'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { SearchPicker, type Choice } from './SearchPicker';
import { Field } from './ui';

/* The location boxes of a job: one city (office jobs), or countries (remote jobs). Both are picked, not typed. */

export type Place = { city: string; region: string | null; country: string };
type Found = Place & { label: string };
type Country = { code: string; name: string };

const useCountries = () =>
  useQuery({
    queryKey: ['career-countries'],
    queryFn: () => api.get<Country[]>('/careers/places/countries'),
    staleTime: Infinity,
  });

const keyOf = (p: Place) => `${p.city}|${p.region ?? ''}|${p.country}`;

type Props<T> = {
  label: string;
  hint?: string;
  error?: string;
  placeholder?: string;
  value: T;
  onChange: (v: T) => void;
  onBlur?: () => void;
};

/** One city: type a few letters, pick it from the list */
export function PlaceField({
  label,
  hint,
  error,
  placeholder,
  value,
  onChange,
  onBlur,
}: Props<Place | null>) {
  const countries = useCountries();
  const saved = value
    ? [
        value.city,
        value.region === value.city ? null : value.region,
        countries.data?.find((c) => c.code === value.country)?.name ?? value.country,
      ]
        .filter(Boolean)
        .join(', ')
    : '';
  const [typed, setTyped] = useState<string | null>(null); // null: show the picked city
  const text = typed ?? saved;
  const [q, setQ] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setQ((typed ?? '').trim()), 200);
    return () => clearTimeout(t);
  }, [typed]);
  const found = useQuery({
    queryKey: ['career-places', q],
    queryFn: () => api.get<Found[]>(`/careers/places?q=${encodeURIComponent(q)}`),
    enabled: q.length >= 2,
    placeholderData: keepPreviousData,
    staleTime: Infinity,
  });
  const cities = (typed ?? '').trim().length >= 2 ? (found.data ?? []) : [];
  const waiting = found.isFetching || (typed ?? '').trim() !== q;
  return (
    <Field label={label} error={error} hint={hint}>
      {(id, describedBy) => (
        <SearchPicker
          id={id}
          describedBy={describedBy}
          invalid={!!error}
          placeholder={placeholder}
          text={text}
          onSearch={(t) => {
            setTyped(t);
            if (!t.trim() && value) onChange(null); // emptied: no city
          }}
          choices={cities.map((c) => ({ key: keyOf(c), label: c.label }))}
          empty={
            (typed ?? '').trim().length < 2
              ? 'Type the first letters of a city.'
              : waiting
                ? 'Searching…'
                : found.isError
                  ? 'The search did not work. Type again to retry.'
                  : 'No city found. Check the spelling, or pick the nearest bigger city.'
          }
          onPick={(c: Choice) => {
            const hit = cities.find((x) => keyOf(x) === c.key)!;
            onChange({ city: hit.city, region: hit.region, country: hit.country });
            setTyped(null);
          }}
          onBlur={() => {
            setTyped(null); // what was typed but not picked does not stay
            onBlur?.();
          }}
        />
      )}
    </Field>
  );
}

const ANYWHERE = '';
const ANYWHERE_WORDS = ['anywhere', 'everywhere', 'worldwide', 'all countries'];

/** Some countries: each picked from the list, shown as a chip. None: anywhere. */
export function CountriesField({
  label,
  hint,
  error,
  placeholder,
  value,
  onChange,
  onBlur,
}: Props<string[]>) {
  const countries = useCountries();
  const [text, setText] = useState('');
  const all = countries.data ?? [];
  const name = (code: string) => all.find((c) => c.code === code)?.name ?? code;
  const q = text.trim().toLowerCase();
  const left = all.filter((c) => !value.includes(c.code));
  const starts = left.filter((c) => c.name.toLowerCase().startsWith(q) || c.code.toLowerCase() === q);
  // with countries picked it takes typing the word: a stray Enter must not clear them
  const anywhere = q.length >= 3 ? ANYWHERE_WORDS.some((w) => w.startsWith(q)) : !q && !value.length;
  const inside = left.filter((c) => !starts.includes(c) && c.name.toLowerCase().includes(q));
  return (
    <Field label={label} error={error} hint={hint}>
      {(id, describedBy) => (
        <div className="space-y-2">
          <SearchPicker
            id={id}
            describedBy={describedBy}
            invalid={!!error}
            placeholder={placeholder}
            text={text}
            onSearch={setText}
            choices={[
              ...(anywhere ? [{ key: ANYWHERE, label: 'Anywhere' }] : []),
              ...[...starts, ...inside].map((c) => ({ key: c.code, label: c.name })),
            ]}
            empty={
              countries.isPending
                ? 'Loading…'
                : countries.isError
                  ? 'The countries did not load. Reload the page.'
                  : 'No country found.'
            }
            onPick={(c) => {
              onChange(c.key === ANYWHERE ? [] : [...value, c.key]);
              setText('');
            }}
            onBlur={() => {
              setText('');
              onBlur?.();
            }}
          />
          <ul className="flex flex-wrap gap-1.5">
            {value.length === 0 && (
              <li className="rounded-md bg-accent-soft px-3 py-1 text-xs font-medium text-accent">
                Anywhere
              </li>
            )}
            {value.map((code) => (
              <li
                key={code}
                className="inline-flex items-center gap-1 rounded-md bg-accent-soft py-1 pr-1 pl-3 text-xs font-medium text-accent"
              >
                {name(code)}
                <button
                  type="button"
                  aria-label={`Remove ${name(code)}`}
                  onClick={() => onChange(value.filter((c) => c !== code))}
                  className="rounded px-1.5 py-0.5 hover:bg-ink/10 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Field>
  );
}
