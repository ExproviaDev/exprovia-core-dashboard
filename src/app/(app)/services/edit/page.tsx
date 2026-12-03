'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ServiceForm } from '../ServiceForm';

// /services/edit?id=… — the Suspense in (app)/layout.tsx covers this useSearchParams
export default function EditServicePage() {
  const id = useSearchParams().get('id');
  // key: another id → a fresh form, nothing left over from the last service
  return id ? (
    <ServiceForm key={id} id={id} />
  ) : (
    <div className="mx-auto max-w-md space-y-3 rounded-3xl border border-line bg-surface p-8 text-center shadow-sm">
      <p className="font-semibold text-ink">Which service?</p>
      <p className="text-sm text-ink-soft">This link is missing the service. Pick one from the list.</p>
      <Link href="/services" className="inline-block text-sm font-semibold text-accent hover:underline">
        ← All services
      </Link>
    </div>
  );
}
