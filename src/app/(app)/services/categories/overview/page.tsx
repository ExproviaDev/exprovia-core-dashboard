'use client';

import { useSearchParams } from 'next/navigation';
import { MissingId } from '@/components/FormPage';
import { OverviewEditor } from './OverviewEditor';

// /services/categories/overview?id=… — the Suspense in (app)/layout.tsx covers this useSearchParams
export default function CategoryOverviewPage() {
  const id = useSearchParams().get('id');
  // key: another id → a fresh form, nothing left over from the last category
  return id ? (
    <OverviewEditor key={id} id={id} />
  ) : (
    <MissingId noun="service category" backHref="/services/categories" backLabel="Service categories" />
  );
}
