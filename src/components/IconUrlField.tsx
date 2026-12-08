'use client';

import { useState, type InputHTMLAttributes, type Ref } from 'react';
import { CLOUDINARY_SVG_RE } from '@/schemas/solution';
import { Field, inputClass } from './ui';

/**
 * An icon as a Cloudinary SVG link, with the icon beside the box.
 * The website paints it in the page colour, so the preview shows its shape only.
 * Controlled: use it with react-hook-form's Controller (value, onChange, onBlur, ref).
 */
export function IconUrlField({
  label,
  error,
  hint,
  value,
  ref,
  ...input
}: {
  label: string;
  error?: string;
  hint?: string;
  value: string;
  ref?: Ref<HTMLInputElement>;
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'value'>) {
  return (
    <Field
      label={label}
      error={error}
      hint={
        hint ?? 'Upload the SVG to Cloudinary and paste its link. Empty: the website shows a default icon.'
      }
    >
      {(id, describedBy) => (
        <div className="flex items-start gap-2">
          <input
            ref={ref}
            id={id}
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            placeholder="https://res.cloudinary.com/…/icon.svg"
            aria-invalid={!!error || undefined}
            aria-describedby={describedBy}
            className={`${inputClass} min-w-0 flex-1 font-mono`}
            value={value}
            {...input}
          />
          <IconPreview url={value} />
        </div>
      )}
    </Field>
  );
}

/** The icon from the link, or a dashed box (empty) or a warning (not a Cloudinary SVG / broken) */
export function IconPreview({ url }: { url: string }) {
  const link = (url ?? '').trim();
  const ok = CLOUDINARY_SVG_RE.test(link);
  // key: a new link starts fresh, without the last one's error
  return ok ? (
    <IconBox key={link} src={link} />
  ) : (
    <span
      aria-hidden
      title={link ? 'Not a Cloudinary SVG link' : 'No icon'}
      className={`flex size-11 shrink-0 items-center justify-center rounded-xl border border-dashed text-xs ${
        link ? 'border-danger/50 text-danger' : 'border-line text-ink-faint'
      }`}
    >
      {link ? '!' : '—'}
    </span>
  );
}

function IconBox({ src }: { src: string }) {
  const [broken, setBroken] = useState(false);
  return broken ? (
    <span
      role="img"
      aria-label="This link does not open as a picture"
      title="This link does not open as a picture"
      className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-dashed border-danger/50 text-xs text-danger"
    >
      !
    </span>
  ) : (
    // any Cloudinary account, so a plain img rather than next/image
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt="Icon preview"
      className="size-11 shrink-0 rounded-xl border border-line bg-canvas object-contain p-2"
      onError={() => setBroken(true)}
    />
  );
}
