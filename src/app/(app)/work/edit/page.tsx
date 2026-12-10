'use client';
import { useSearchParams } from 'next/navigation';
import { WorkForm } from '../WorkForm';
export default function EditWorkPage() {
  const id = useSearchParams().get('id');
  return id ? <WorkForm id={id} /> : <p>Select a Work item to edit.</p>;
}
