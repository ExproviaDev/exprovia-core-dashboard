'use client';

import { useSearchParams } from 'next/navigation';
import { MissingId } from '@/components/FormPage';
import { LocationForm } from '../LocationForm';

// /locations/edit?id=… — the Suspense in (app)/layout.tsx covers this useSearchParams
export default function EditLocationPage() {
  const id = useSearchParams().get('id');
  return id ? (
    <LocationForm key={id} id={id} />
  ) : (
    <MissingId noun="city page" backHref="/locations" backLabel="All city pages" />
  );
}
