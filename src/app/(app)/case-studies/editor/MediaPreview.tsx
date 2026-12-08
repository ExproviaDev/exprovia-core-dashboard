'use client';

import { MEDIA_RE } from '@/schemas/caseStudy';

/**
 * A picture link as the website will show it. An https:// link shows here; a site path
 * (/images/x.webp) lives on the website, so the dashboard cannot show it.
 */
export function MediaPreview({
  url,
  alt,
  empty,
  small,
}: {
  url: string;
  alt?: string;
  empty?: string;
  small?: boolean;
}) {
  const box = `${small ? 'aspect-[16/10] p-2 text-xs' : 'p-6 text-sm'} rounded-2xl border text-center text-ink-soft`;
  if (!url)
    return empty || small ? (
      <p className={`${box} border-dashed border-line`}>{empty ?? 'No picture yet'}</p>
    ) : null;
  if (!MEDIA_RE.test(url))
    return (
      <p className={`${box} border-warning/40 bg-warning/5`}>
        Not a picture link the website can use. Use an https:// link (Cloudinary) or a site path like
        /images/x.webp.
      </p>
    );
  if (url.startsWith('/'))
    return (
      <p className={`${box} border-line bg-canvas/60`}>
        A picture on the website itself ({url}): no preview here.
      </p>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a preview of any https picture, no optimisation needed
    <img
      src={url}
      alt={alt ?? ''}
      className={`w-full rounded-2xl border border-line object-cover ${small ? 'aspect-[16/10]' : 'aspect-[16/9]'}`}
    />
  );
}
