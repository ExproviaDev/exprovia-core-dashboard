'use client';

import { useSearchParams } from 'next/navigation';
import { MissingId } from '@/components/FormPage';
import { CategoryEditor } from '../editor/CategoryEditor';

// /services/categories/edit?id=…&tab=… — the Suspense in (app)/layout.tsx covers this useSearchParams
export default function EditCategoryPage() {
  const id = useSearchParams().get('id');
  // key: another id → a fresh editor, nothing left over from the last category
  return id ? (
    <CategoryEditor key={id} id={id} />
  ) : (
    <MissingId noun="service category" backHref="/services/categories" backLabel="Service categories" />
  );
}
