'use client';

import { useSearchParams } from 'next/navigation';
import { MissingId } from '@/components/FormPage';
import { ServiceEditor } from '../editor/ServiceEditor';

// /services/edit?id=…&tab=hero — the Suspense in (app)/layout.tsx covers this useSearchParams
export default function EditServicePage() {
  const id = useSearchParams().get('id');
  // key: another id → a fresh editor, nothing left over from the last service
  return id ? (
    <ServiceEditor key={id} id={id} />
  ) : (
    <MissingId noun="service" backHref="/services" backLabel="All services" />
  );
}
