'use client';

import { useSearchParams } from 'next/navigation';
import { MissingId } from '@/components/FormPage';
import { ServiceForm } from '../ServiceForm';

// /services/edit?id=… — the Suspense in (app)/layout.tsx covers this useSearchParams
export default function EditServicePage() {
  const id = useSearchParams().get('id');
  // key: another id → a fresh form, nothing left over from the last service
  return id ? (
    <ServiceForm key={id} id={id} />
  ) : (
    <MissingId noun="service" backHref="/services" backLabel="All services" />
  );
}
