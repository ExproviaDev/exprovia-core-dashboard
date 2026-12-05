'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { ApiError } from '@/lib/api';
import { Button, ConfirmButton } from './ui';

// The pieces every content form shares (services, locations, case studies),
// so all edit pages look and behave the same.

const box = 'rounded-3xl border border-line bg-surface shadow-sm';

/** A titled white card that groups related fields */
export function FormCard({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <section className={`${box} space-y-5 p-5 sm:p-6`}>
      <div className="space-y-1">
        <h2 className="text-lg font-bold text-ink">{title}</h2>
        {text && <p className="text-sm text-ink-soft">{text}</p>}
      </div>
      {children}
    </section>
  );
}

function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center px-4 text-sm font-semibold text-accent hover:underline"
    >
      ← {label}
    </Link>
  );
}

/** The page failed to load: "not found" for a bad or deleted id, otherwise the error and Try again */
export function LoadError({
  error,
  noun,
  backHref,
  backLabel,
  retrying,
  onRetry,
}: {
  error: Error;
  noun: string; // 'service' → "Service not found"
  backHref: string;
  backLabel: string;
  retrying: boolean;
  onRetry: () => void;
}) {
  const missing = error instanceof ApiError && [400, 404].includes(error.status);
  const Noun = noun[0]!.toUpperCase() + noun.slice(1);
  return (
    <div role="alert" className={`${box} mx-auto max-w-md space-y-3 p-8 text-center`}>
      <p className="font-semibold text-ink">
        {missing ? `${Noun} not found` : `Could not load this ${noun}`}
      </p>
      <p className="text-sm text-ink-soft">
        {missing ? 'It may have been deleted, or the link is wrong.' : error.message}
      </p>
      <div className="flex justify-center gap-2">
        {!missing && (
          <Button loading={retrying} onClick={onRetry}>
            Try again
          </Button>
        )}
        <BackLink href={backHref} label={backLabel} />
      </div>
    </div>
  );
}

/** /x/edit without ?id= */
export function MissingId({
  noun,
  backHref,
  backLabel,
}: {
  noun: string;
  backHref: string;
  backLabel: string;
}) {
  return (
    <div className={`${box} mx-auto max-w-md space-y-3 p-8 text-center`}>
      <p className="font-semibold text-ink">Which {noun}?</p>
      <p className="text-sm text-ink-soft">This link is missing the {noun}. Pick one from the list.</p>
      <BackLink href={backHref} label={backLabel} />
    </div>
  );
}

/** Save / Cancel bar that stays at the bottom of the screen while scrolling */
export function FormActions({
  editing,
  dirty,
  saving,
  saveLabel,
  onCancel,
}: {
  editing: boolean;
  dirty: boolean;
  saving: boolean;
  saveLabel: string; // 'Add service'
  onCancel: () => void;
}) {
  return (
    <div className="sticky bottom-0 z-10 -mx-1 flex flex-col-reverse gap-2 rounded-2xl border border-line bg-surface/90 p-3 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
      <p className="hidden text-sm text-ink-soft sm:block">
        {editing ? (dirty ? 'You have unsaved changes.' : 'No changes yet.') : 'Fill in the form, then save.'}
      </p>
      <div className="flex flex-col-reverse gap-2 sm:flex-row">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" loading={saving} disabled={editing && !dirty}>
          {editing ? 'Save changes' : saveLabel}
        </Button>
      </div>
    </div>
  );
}

/** Red card at the end of an edit page */
export function DeleteCard({
  title,
  text,
  label,
  confirm,
  deleting,
  onDelete,
}: {
  title: string;
  text: string;
  label: string;
  confirm: string;
  deleting: boolean;
  onDelete: () => void;
}) {
  return (
    <section className="flex flex-col gap-3 rounded-3xl border border-danger/30 bg-danger-soft/40 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div className="space-y-1">
        <h2 className="text-lg font-bold text-ink">{title}</h2>
        <p className="text-sm text-ink-soft">{text}</p>
      </div>
      <ConfirmButton label={label} message={confirm} loading={deleting} onConfirm={onDelete} />
    </section>
  );
}
