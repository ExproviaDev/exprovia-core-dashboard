'use client';

import { useState } from 'react';
import { CLOUDINARY_SVG_RE } from '@/schemas/solution';
import { LucideIconPreview } from './LucideIconField';

/** A Lucide icon, or (while none is picked) the old Cloudinary SVG, as the website draws it */
export function SolutionIconPreview({ icon, iconUrl }: { icon: string | null; iconUrl: string | null }) {
  return icon || !iconUrl ? <LucideIconPreview name={icon} /> : <IconPreview url={iconUrl} />;
}

/** The old icon from a Cloudinary link, or a dashed box (empty) or a warning (not a Cloudinary SVG / broken) */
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
