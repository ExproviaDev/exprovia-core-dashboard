'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, type ReactNode } from 'react';
import { Button, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api, ApiError } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { showApiError } from '@/lib/formErrors';
import { LEAD_STATUS, type LeadStatus } from '@/schemas/lead';
import { EmailBadge, STATUS_LABEL, SyncBadge, type Lead } from './types';

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7rem_1fr] gap-3 py-2 text-sm">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="min-w-0 break-words text-ink">{children}</dd>
    </div>
  );
}

/** One lead, in a panel from the right. Native <dialog>, like Modal: Esc and the backdrop close it. */
export function LeadDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const qc = useQueryClient();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  const lead = useQuery({ queryKey: ['lead', id], queryFn: () => api.get<Lead>(`/leads/${id}`) });
  const l = lead.data;

  const setStatus = useMutation({
    mutationFn: (status: LeadStatus) => api.patch<Lead>(`/leads/${id}`, { status }),
    onSuccess: (row) => {
      qc.invalidateQueries({ queryKey: ['lead', id] });
      qc.invalidateQueries({ queryKey: ['list', '/leads'] });
      toast({ tone: 'green', message: `Marked as ${STATUS_LABEL[row.status].toLowerCase()}.` });
    },
    onError: (err) => showApiError(err),
  });

  const retry = useMutation({
    mutationFn: () => api.post(`/leads/${id}/retry-sync`),
    onSuccess: () => {
      toast({ tone: 'green', message: 'Sending to the CRM again. The result shows here in a few seconds.' });
      qc.invalidateQueries({ queryKey: ['lead', id] }); // shows "Sending" now
      setTimeout(() => {
        qc.invalidateQueries({ queryKey: ['lead', id] });
        qc.invalidateQueries({ queryKey: ['list', '/leads'] });
      }, 3000);
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === 'ALREADY_SYNCED')
        qc.invalidateQueries({ queryKey: ['lead', id] });
      showApiError(err);
    },
  });

  const log = l?.thirdPartyLogs;
  const extra = Object.entries(l?.extraFields ?? {});

  return (
    <dialog
      ref={ref}
      aria-labelledby="lead-title"
      onCancel={(e) => {
        e.preventDefault(); // Esc: let the URL close it, so Back and Esc agree
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // backdrop
      }}
      className="my-0 mr-0 ml-auto h-full max-h-none w-full max-w-md border-l border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-ink/40 backdrop:backdrop-blur-sm"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-line p-5">
          <div className="min-w-0">
            <h2 id="lead-title" className="text-lg font-semibold break-words">
              {l?.fullName ?? 'Lead'}
            </h2>
            {l && <p className="text-sm text-ink-soft">{fmtDate(l.createdAt)}</p>}
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-faint transition hover:bg-canvas hover:text-ink focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              className="size-5"
              aria-hidden
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          {lead.isPending ? (
            <div className="flex justify-center py-12">
              <Spinner />
            </div>
          ) : lead.isError ? (
            <div role="alert" className="space-y-3 py-8 text-center">
              <p className="text-ink">
                {lead.error instanceof ApiError && lead.error.status === 404
                  ? 'This lead no longer exists.'
                  : 'Could not load this lead.'}
              </p>
              <Button onClick={() => lead.refetch()}>Try again</Button>
            </div>
          ) : (
            l && (
              <>
                <section className="space-y-2">
                  <h3 className="text-sm font-semibold text-ink">Status</h3>
                  <div role="group" aria-label="Lead status" className="flex flex-wrap gap-2">
                    {LEAD_STATUS.map((s) => (
                      <Button
                        key={s}
                        variant={l.status === s ? 'primary' : 'default'}
                        aria-pressed={l.status === s}
                        disabled={setStatus.isPending}
                        loading={setStatus.isPending && setStatus.variables === s}
                        onClick={() => l.status !== s && setStatus.mutate(s)}
                      >
                        {STATUS_LABEL[s]}
                      </Button>
                    ))}
                  </div>
                </section>

                <dl className="divide-y divide-line">
                  <Row label="Email">
                    {l.email ? (
                      <a href={`mailto:${l.email}`} className="text-accent underline break-all">
                        {l.email}
                      </a>
                    ) : (
                      '—'
                    )}
                  </Row>
                  <Row label="Phone">{l.phone ?? '—'}</Row>
                  {l.company && <Row label="Company">{l.company}</Row>}
                  {l.serviceInterest && <Row label="Interested in">{l.serviceInterest}</Row>}
                  {l.goal && <Row label="Goal">{l.goal}</Row>}
                  {l.projectType && <Row label="Project type">{l.projectType}</Row>}
                  {l.budget && <Row label="Budget">{l.budget}</Row>}
                  <Row label="Promo email">
                    <span className="flex flex-wrap items-center gap-2">
                      <EmailBadge l={l} />
                      {l.marketingConsent && l.consentAt && (
                        <span className="text-xs text-ink-soft">agreed {fmtDate(l.consentAt)}</span>
                      )}
                    </span>
                  </Row>
                  <Row label="Website">{l.siteName}</Row>
                  <Row label="Page">
                    <span className="break-all">{l.sourcePageUrl}</span>
                  </Row>
                  <Row label="Message">
                    <span className="whitespace-pre-wrap">{l.message}</span>
                  </Row>
                  {extra.map(([k, v]) => (
                    <Row key={k} label={k}>
                      {String(v)}
                    </Row>
                  ))}
                  {(l.utmSource || l.utmMedium || l.utmCampaign) && (
                    <Row label="Came from">
                      {[l.utmSource, l.utmMedium, l.utmCampaign].filter(Boolean).join(' · ')}
                    </Row>
                  )}
                  {l.referrer && (
                    <Row label="Referrer">
                      <span className="break-all">{l.referrer}</span>
                    </Row>
                  )}
                  <Row label="Team notified">{l.notifiedAt ? fmtDate(l.notifiedAt) : 'Not yet'}</Row>
                </dl>

                <section className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
                      CRM <SyncBadge s={l.thirdPartySyncStatus} />
                    </h3>
                    {l.thirdPartySyncStatus === 'FAILED' && (
                      <Button loading={retry.isPending} onClick={() => retry.mutate()}>
                        Retry sync
                      </Button>
                    )}
                  </div>
                  {log ? (
                    <div className="rounded-2xl bg-canvas p-3 text-xs text-ink-soft">
                      <p>
                        Last try {fmtDate(log.at)}
                        {log.status !== undefined && ` · answer ${log.status}`}
                      </p>
                      {(log.error || log.body) && (
                        <pre className="mt-1 max-h-40 overflow-auto font-mono break-all whitespace-pre-wrap">
                          {log.error ?? log.body}
                        </pre>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-ink-soft">No try yet.</p>
                  )}
                </section>
              </>
            )
          )}
        </div>
      </div>
    </dialog>
  );
}
