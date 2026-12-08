'use client';

import Link from 'next/link';
import { LoadError } from '@/components/FormPage';
import { Spinner } from '@/components/ui';
import { fmtDate } from '@/lib/format';
import { SendingOffBanner, useTemplates } from '../types';

const linkButton =
  'inline-flex w-full min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:outline-none sm:w-auto';

export default function TemplatesPage() {
  const templates = useTemplates();
  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <Link
            href="/email"
            className="inline-flex text-sm font-medium text-ink-soft transition-colors hover:text-accent"
          >
            ← Sent emails
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Email templates</h1>
          <p className="text-ink-soft">Write an email once, then send it to leads from the Leads page.</p>
        </div>
        <Link
          href="/email/templates/new"
          className={`${linkButton} bg-primary text-on-primary shadow-md shadow-primary-strong/30 hover:bg-primary-hover`}
        >
          <span aria-hidden className="text-lg leading-none">
            +
          </span>
          New template
        </Link>
      </header>

      <SendingOffBanner />

      {templates.isPending ? (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      ) : templates.isError ? (
        <LoadError
          error={templates.error}
          noun="templates"
          backHref="/email"
          backLabel="Sent emails"
          retrying={templates.isFetching}
          onRetry={() => templates.refetch()}
        />
      ) : templates.data.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-line p-10 text-center text-ink-soft">
          No templates yet. Press “New template” to write the first one.
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {templates.data.map((t) => (
            <li key={t.id}>
              <Link
                href={`/email/templates/edit?id=${t.id}`}
                className="block h-full space-y-1 rounded-3xl border border-line bg-surface p-5 shadow-sm transition hover:border-accent/40 hover:shadow-md focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
              >
                <p className="font-semibold break-words text-ink">{t.name}</p>
                <p className="line-clamp-2 text-sm break-words text-ink-soft">{t.subject}</p>
                <p className="pt-2 text-xs text-ink-faint">Changed {fmtDate(t.updatedAt)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
