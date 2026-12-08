'use client';

import { useSearchParams } from 'next/navigation';
import { MissingId } from '@/components/FormPage';
import { CaseStudyEditor } from '../editor/CaseStudyEditor';

// /case-studies/edit?id=…&tab=roadmap — the Suspense in (app)/layout.tsx covers this useSearchParams
export default function EditCaseStudyPage() {
  const id = useSearchParams().get('id');
  // key: another id → a fresh editor, nothing left over from the last case study
  return id ? (
    <CaseStudyEditor key={id} id={id} />
  ) : (
    <MissingId noun="case study" backHref="/case-studies" backLabel="All case studies" />
  );
}
