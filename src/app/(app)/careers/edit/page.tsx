'use client';

import { useSearchParams } from 'next/navigation';
import { MissingId } from '@/components/FormPage';
import { JobEditor } from '../editor/JobEditor';

// /careers/edit?id=…&tab=… — the Suspense in (app)/layout.tsx covers this useSearchParams
export default function EditJobPage() {
  const id = useSearchParams().get('id');
  return id ? (
    <JobEditor key={id} id={id} />
  ) : (
    <MissingId noun="job" backHref="/careers" backLabel="All jobs" />
  );
}
