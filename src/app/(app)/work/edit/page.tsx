'use client';
import { useSearchParams } from 'next/navigation';
import { MissingId } from '@/components/FormPage';
import { WorkEditor } from '../editor/WorkEditor';
export default function EditWorkPage() {
  const id = useSearchParams().get('id');
  return id ? (
    <WorkEditor key={id} id={id} />
  ) : (
    <MissingId noun="Work item" backHref="/work" backLabel="All Work" />
  );
}
