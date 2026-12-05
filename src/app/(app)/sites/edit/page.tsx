'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { SiteForm } from '../SiteForm';

// /sites/edit?id=… (same pattern every later edit page uses)
// The Suspense in (app)/layout.tsx covers this useSearchParams
export default function EditSitePage() {
  const id = useSearchParams().get('id');
  // key: another id → a fresh form, nothing left over from the last site
  return id ? <SiteForm key={id} id={id} /> : <NotFoundNote />;
}

function NotFoundNote() {
  return (
    <div className="mx-auto max-w-md space-y-3 rounded-3xl border border-line bg-surface p-8 text-center shadow-sm">
      <p className="font-semibold text-ink">Which website?</p>
      <p className="text-sm text-ink-soft">This link is missing the website. Pick one from the list.</p>
      <Link href="/sites" className="inline-block text-sm font-semibold text-accent hover:underline">
        ← All websites
      </Link>
    </div>
  );
}
