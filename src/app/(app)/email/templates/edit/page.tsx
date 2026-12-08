'use client';

import { useSearchParams } from 'next/navigation';
import { MissingId } from '@/components/FormPage';
import { TemplateForm } from '../TemplateForm';

// /email/templates/edit?id=… — the Suspense in (app)/layout.tsx covers this useSearchParams
export default function EditTemplatePage() {
  const id = useSearchParams().get('id');
  return id ? (
    <TemplateForm key={id} id={id} />
  ) : (
    <MissingId noun="template" backHref="/email/templates" backLabel="All templates" />
  );
}
