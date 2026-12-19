'use client';

import { useState } from 'react';
import { findOptions, type SearchOption } from '@/lib/searchOptions';
import { SearchPicker } from './SearchPicker';
import { Field } from './ui';

/** A dropdown with a search box, for a long list. '' = nothing picked (shown as `none`). */
export function SearchSelect({
  label,
  hint,
  error,
  options,
  none,
  value,
  onChange,
  onBlur,
}: {
  label: string;
  hint?: string;
  error?: string;
  options: readonly SearchOption[];
  none: string;
  value: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
}) {
  const [typed, setTyped] = useState<string | null>(null); // null: show what is picked
  const picked = options.find((o) => o.value === value);
  const all = { value: '', label: none };
  // what is picked comes first, so a stray Enter keeps it
  const choices = typed?.trim()
    ? findOptions([all, ...options], typed)
    : picked
      ? [picked, all, ...options.filter((o) => o !== picked)]
      : [all, ...options];
  return (
    <Field label={label} error={error} hint={hint}>
      {(id, describedBy) => (
        <SearchPicker
          id={id}
          describedBy={describedBy}
          invalid={!!error}
          placeholder={`${none}, or search…`}
          text={typed ?? picked?.label ?? ''}
          onSearch={(t) => {
            setTyped(t);
            if (!t.trim() && value) onChange(''); // emptied: none
          }}
          choices={choices.map((o) => ({ key: o.value, label: o.label }))}
          empty="Nothing found. Try a country, a city or UTC+6."
          onPick={(c) => {
            onChange(c.key);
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
