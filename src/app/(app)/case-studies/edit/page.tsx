'use client';

import { useSearchParams } from 'next/navigation';
import { MissingId } from '@/components/FormPage';
import { CaseStudyForm } from '../CaseStudyForm';

// /case-studies/edit?id=… — the Suspense in (app)/layout.tsx covers this useSearchParams
export default function EditCaseStudyPage() {
  const id = useSearchParams().get('id');
  return id ? (
    <CaseStudyForm key={id} id={id} />
  ) : (
    <MissingId noun="case study" backHref="/case-studies" backLabel="All case studies" />
  );
}
