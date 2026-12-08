'use client';

import { useSearchParams } from 'next/navigation';
import { MissingId } from '@/components/FormPage';
import { SolutionEditor } from '../editor/SolutionEditor';

// /solutions/edit?id=…&tab=hero — the Suspense in (app)/layout.tsx covers this useSearchParams
export default function EditSolutionPage() {
  const id = useSearchParams().get('id');
  // key: another id → a fresh editor, nothing left over from the last solution
  return id ? (
    <SolutionEditor key={id} id={id} />
  ) : (
    <MissingId noun="solution" backHref="/solutions" backLabel="All solutions" />
  );
}
