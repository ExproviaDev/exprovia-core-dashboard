import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { toast } from '@/components/ui/toast';
import { ApiError } from './api';

/** PATCH body: keep only the fields the user changed. */
export function pickDirty<T extends Record<string, unknown>>(
  values: T,
  dirty: Partial<Record<keyof T, unknown>>,
) {
  return Object.fromEntries(Object.entries(values).filter(([k]) => dirty[k as keyof T])) as Partial<T>;
}

/** 400/409 goes under the right field; everything else becomes a toast with the requestId. */
export function showApiError<T extends FieldValues>(
  err: unknown,
  setError?: UseFormSetError<T>,
  conflictField?: Path<T>, // e.g. 'slug' or 'email'
) {
  if (err instanceof ApiError && setError) {
    if (err.code === 'VALIDATION_ERROR' && err.details.length) {
      for (const d of err.details) setError(d.path as Path<T>, { message: d.message });
      return;
    }
    if (err.code === 'CONFLICT' && conflictField) {
      setError(conflictField, { message: 'Already used. Please pick another one.' });
      return;
    }
  }
  const e = err instanceof ApiError ? err : new ApiError(0, 'UNKNOWN', String(err));
  if (e.status === 403) {
    toast({
      tone: 'red',
      title: 'Not allowed',
      message: 'Your account does not have permission to do this.',
    });
    return;
  }
  if (e.code === 'RATE_LIMITED') {
    toast({ tone: 'red', title: 'Too many tries', message: 'Please wait a few minutes and try again.' });
    return;
  }
  toast({
    tone: 'red',
    title: 'Something went wrong',
    // requestId lets a developer find this error in the server logs
    message: e.requestId ? `${e.message} (ref: ${e.requestId.slice(0, 8)})` : e.message,
  });
}
