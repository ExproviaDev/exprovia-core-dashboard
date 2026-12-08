'use client';

import { useSearchParams } from 'next/navigation';
import { MissingId } from '@/components/FormPage';
import { InsightEditor } from '../editor/InsightEditor';

// /insights/edit?id=…&tab=body — the Suspense in (app)/layout.tsx covers this useSearchParams
export default function EditInsightPage() {
  const id = useSearchParams().get('id');
  // key: another id → a fresh editor, nothing left over from the last article
  return id ? (
    <InsightEditor key={id} id={id} />
  ) : (
    <MissingId noun="article" backHref="/insights" backLabel="All articles" />
  );
}
