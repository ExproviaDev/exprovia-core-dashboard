'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { DataTable } from '@/components/DataTable';
import { LoadError, MissingId } from '@/components/FormPage';
import { Button, inputClass, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api, ApiError } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { showApiError } from '@/lib/formErrors';
import { useUrlState } from '@/lib/useUrlState';
import { RECIPIENT_HELP, RECIPIENT_LABEL, RECIPIENT_STATUS, type RecipientStatus } from '@/schemas/email';
import { RecipientBadge, SendingOffBanner, useEmailStatus, type Campaign, type Recipient } from '../types';

export default function CampaignPage() {
  const id = useSearchParams().get('id');
  return id ? (
    <CampaignView key={id} id={id} />
  ) : (
    <MissingId noun="email" backHref="/email" backLabel="Sent emails" />
  );
}

function CampaignView({ id }: { id: string }) {
  const qc = useQueryClient();
  const { sp, update } = useUrlState();
  const status = useEmailStatus();
  const canSend = !!status.data?.sending;
  const recipientsPath = `/email/campaigns/${id}/recipients`;

  const campaign = useQuery({
    queryKey: ['email-campaign', id],
    queryFn: () => api.get<Campaign>(`/email/campaigns/${id}`),
    // while it sends, look again every 3 seconds
    refetchInterval: (q) => (q.state.data?.running || q.state.data?.status === 'SENDING' ? 3000 : false),
  });
  const c = campaign.data;
  const sending = !!c && (c.running || c.status === 'SENDING');

  // the people list follows along while it sends
  useEffect(() => {
    if (!sending) return;
    const t = setInterval(() => qc.invalidateQueries({ queryKey: ['list', recipientsPath] }), 3000);
    return () => clearInterval(t);
  }, [sending, qc, recipientsPath]);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['email-campaign', id] });
    qc.invalidateQueries({ queryKey: ['list', recipientsPath] });
    qc.invalidateQueries({ queryKey: ['list', '/email/campaigns'] });
  };

  const retry = useMutation({
    mutationFn: () => api.post<{ queued: number }>(`/email/campaigns/${id}/retry`),
    onSuccess: (r) => {
      toast({
        tone: 'green',
        message: `Sending again to ${r.queued} ${r.queued === 1 ? 'person' : 'people'}.`,
      });
      refresh();
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === 'NOTHING_TO_RETRY') refresh();
      showApiError(err);
    },
  });
  const resend = useMutation({
    mutationFn: (r: Recipient) => api.post(`/email/campaigns/${id}/recipients/${r.id}/resend`),
    onSuccess: (_d, r) => {
      toast({ tone: 'green', message: `Sending again to ${r.email}.` });
      refresh();
    },
    onError: (err) => showApiError(err),
  });

  if (campaign.isPending) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }
  if (campaign.isError) {
    return (
      <LoadError
        error={campaign.error}
        noun="email"
        backHref="/email"
        backLabel="Sent emails"
        retrying={campaign.isFetching}
        onRetry={() => campaign.refetch()}
      />
    );
  }

  const n = c!.counts;
  const failed = n.FAILED ?? 0;
  const stuck = !sending && (n.QUEUED ?? 0) > 0; // sending stopped (server restart or sending turned off)
  const stat = (s: RecipientStatus) => n[s] ?? 0;
  const filter = sp.get('status') ?? '';

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link
          href="/email"
          className="inline-flex text-sm font-medium text-ink-soft transition-colors hover:text-accent"
        >
          ← Sent emails
        </Link>
        <h1 className="text-2xl font-bold tracking-tight break-words text-ink sm:text-3xl">{c!.name}</h1>
        <p className="break-words text-ink-soft">
          Subject: <span className="text-ink">{c!.subject}</span>
        </p>
        <p className="text-sm text-ink-soft">
          {sending ? (
            <span className="inline-flex items-center gap-2">
              <Spinner small /> Sending now…
            </span>
          ) : (
            `Started ${fmtDate(c!.createdAt)}${c!.finishedAt ? ` · finished ${fmtDate(c!.finishedAt)}` : ''}`
          )}
        </p>
      </div>

      <SendingOffBanner />

      {/* one tile per status; a click shows only those people */}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        {RECIPIENT_STATUS.map((s) => (
          <li key={s}>
            <button
              type="button"
              title={RECIPIENT_HELP[s]}
              aria-pressed={filter === s}
              onClick={() => update({ status: filter === s ? undefined : s, page: undefined })}
              className={`w-full rounded-2xl border p-3 text-left transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${
                filter === s
                  ? 'border-accent bg-accent-soft'
                  : 'border-line bg-surface hover:border-accent/40'
              }`}
            >
              <span className="block text-2xl font-bold text-ink tabular-nums">{stat(s)}</span>
              <span className="block text-xs text-ink-soft">{RECIPIENT_LABEL[s]}</span>
            </button>
          </li>
        ))}
      </ul>

      {(failed > 0 || stuck) && (
        <div className="flex flex-col gap-3 rounded-2xl border border-danger/30 bg-danger-soft/40 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink">
            {failed > 0 && `${failed} ${failed === 1 ? 'email was' : 'emails were'} not sent. `}
            {stuck && `${n.QUEUED} still waiting: sending stopped before they went out.`}
          </p>
          <Button
            variant="primary"
            loading={retry.isPending}
            disabled={!canSend}
            onClick={() => retry.mutate()}
          >
            Retry {failed > 0 ? 'failed' : 'waiting'}
          </Button>
        </div>
      )}

      {!status.data?.webhook && (
        <p className="text-xs text-ink-faint">
          “Delivered”, “Bounced” and “Marked as spam” show only when the Resend webhook is set up on the
          server.
        </p>
      )}

      <DataTable<Recipient>
        path={recipientsPath}
        filters={['status']}
        mapParams={(p) => ({
          ...p,
          status: (RECIPIENT_STATUS as readonly string[]).includes(String(p.status)) ? p.status : undefined,
        })}
        searchPlaceholder="Search name or email"
        noun={['person', 'people']}
        emptyText={
          filter ? `Nobody is “${RECIPIENT_LABEL[filter as RecipientStatus] ?? filter}”.` : 'Nobody.'
        }
        toolbar={
          <select
            aria-label="Show people who are"
            value={(RECIPIENT_STATUS as readonly string[]).includes(filter) ? filter : ''}
            onChange={(e) => update({ status: e.target.value || undefined, page: undefined })}
            className={`${inputClass} w-full sm:w-48`}
          >
            <option value="">Everyone</option>
            {RECIPIENT_STATUS.map((s) => (
              <option key={s} value={s}>
                {RECIPIENT_LABEL[s]}
              </option>
            ))}
          </select>
        }
        columns={[
          {
            key: 'fullName',
            label: 'Person',
            render: (r) => (
              <span className="block min-w-0">
                <span className="block font-medium break-words text-ink">{r.fullName}</span>
                <span className="block max-w-64 truncate text-xs text-ink-soft" title={r.email}>
                  {r.email}
                </span>
              </span>
            ),
          },
          {
            key: 'status',
            label: 'Status',
            render: (r) => (
              <span className="block space-y-1">
                <RecipientBadge s={r.status} />
                {r.error && <span className="block max-w-xs text-xs break-words text-danger">{r.error}</span>}
              </span>
            ),
          },
          {
            key: 'sentAt',
            label: 'Sent',
            className: 'hidden md:table-cell',
            render: (r) => (
              <span className="whitespace-nowrap text-ink-soft">{r.sentAt ? fmtDate(r.sentAt) : '—'}</span>
            ),
          },
          {
            key: 'actions',
            label: '',
            className: 'text-right',
            render: (r) =>
              ['SENT', 'DELIVERED', 'FAILED', 'SKIPPED'].includes(r.status) ? (
                <Button
                  variant="subtle"
                  className="px-3"
                  disabled={!canSend || (resend.isPending && resend.variables?.id === r.id)}
                  onClick={() => resend.mutate(r)}
                >
                  Resend
                </Button>
              ) : null,
          },
        ]}
      />
    </div>
  );
}
