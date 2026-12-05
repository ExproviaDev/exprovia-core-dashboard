'use client';

import { useState } from 'react';

/**
 * Type a value, press Enter (or comma) to add it as a chip; ✕ removes it.
 * errors[i] marks chip i red and explains why under the box.
 */
export function TagsInput({
  id,
  value,
  onChange,
  max,
  placeholder,
  errors = [],
  describedBy,
  invalid,
}: {
  id?: string;
  value: string[];
  onChange: (v: string[]) => void;
  max?: number;
  placeholder?: string;
  errors?: (string | undefined)[];
  describedBy?: string;
  invalid?: boolean;
}) {
  const [text, setText] = useState('');
  const full = max !== undefined && value.length >= max;

  function add() {
    const t = text.trim().replace(/,+$/, '');
    if (t && !value.includes(t) && !full) onChange([...value, t]);
    setText('');
  }

  const bad = invalid || errors.some(Boolean);

  return (
    <div className="space-y-2">
      <div
        className={`flex min-h-11 flex-wrap items-center gap-1.5 rounded-xl border bg-surface p-1.5 shadow-sm transition focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15 ${bad ? 'border-danger' : 'border-line hover:border-ink/25'}`}
      >
        {value.map((tag, i) => (
          <span
            key={tag}
            title={errors[i]}
            className={`inline-flex max-w-full items-center gap-1 rounded-full py-1 pr-1 pl-3 text-xs font-medium ${errors[i] ? 'bg-danger-soft text-danger' : 'bg-accent-soft text-accent'}`}
          >
            <span className="break-all">{tag}</span>
            <button
              type="button"
              aria-label={`Remove ${tag}`}
              onClick={() => onChange(value.filter((_, j) => j !== i))}
              className="rounded-full p-0.5 transition-colors hover:bg-ink/10 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
                strokeLinecap="round"
                className="size-3.5"
                aria-hidden
              >
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </span>
        ))}
        <input
          id={id}
          value={text}
          disabled={full}
          aria-describedby={describedBy}
          aria-invalid={bad || undefined}
          placeholder={full ? `Limit reached (${max})` : placeholder}
          onChange={(e) => setText(e.target.value)}
          onBlur={add}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault(); // Enter must not submit the form
              add();
            } else if (e.key === 'Backspace' && !text && value.length) {
              onChange(value.slice(0, -1)); // empty box + Backspace removes the last chip
            }
          }}
          className="min-w-48 flex-1 bg-transparent px-2 py-1 text-sm text-ink placeholder:text-ink-faint focus:outline-none disabled:cursor-not-allowed"
        />
      </div>
      {errors.map(
        (m, i) =>
          m && (
            <p key={i} role="alert" className="text-xs font-medium break-all text-danger">
              {value[i]}: {m}
            </p>
          ),
      )}
    </div>
  );
}
