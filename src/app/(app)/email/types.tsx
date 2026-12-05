'use client';

import { useQuery } from '@tanstack/react-query';
import { Badge } from '@/components/ui';
import { api } from '@/lib/api';
import { RECIPIENT_HELP, RECIPIENT_LABEL, type RecipientStatus } from '@/schemas/email';

export type EmailStatus = { sending: boolean; webhook: boolean; from: string | null };

export type TemplateRow = { id: string; name: string; subject: string; updatedAt: string };
export type Template = {
  id: string;
  name: string;
  subject: string;
  preheader: string | null;
  heading: string;
  body: string;
  ctaLabel: string | null;
  ctaHref: string | null;
  footerAddress: string;
  updatedAt: string;
};

export type Counts = Partial<Record<RecipientStatus, number>> & { total: number };
export type Campaign = Omit<Template, 'id' | 'updatedAt'> & {
  id: string;
  templateId: string | null;
  status: 'SENDING' | 'DONE';
  createdAt: string;
  finishedAt: string | null;
  counts: Counts;
  running?: boolean;
};

export type Recipient = {
  id: string;
  leadId: string | null;
  email: string;
  fullName: string;
  status: RecipientStatus;
  attempts: number;
  error: string | null;
  sentAt: string | null;
  updatedAt: string;
};

export const STATUS_KEY = ['email-status'];
export const TEMPLATES_KEY = ['email-templates'];

/** Can we send right now? (the server needs RESEND_API_KEY and MARKETING_FROM) */
export const useEmailStatus = () =>
  useQuery({ queryKey: STATUS_KEY, queryFn: () => api.get<EmailStatus>('/email/status') });

export const useTemplates = () =>
  useQuery({ queryKey: TEMPLATES_KEY, queryFn: () => api.get<TemplateRow[]>('/email/templates') });

/** A yellow box that says why "Send" does not work yet */
export function SendingOffBanner() {
  const status = useEmailStatus();
  if (!status.data || status.data.sending) return null;
  return (
    <div role="status" className="rounded-2xl border border-warning/30 bg-warning-soft p-4 text-sm text-ink">
      <p className="font-semibold text-warning">Email sending is off</p>
      <p className="mt-1">
        You can write templates and see previews. To send, add <code>RESEND_API_KEY</code> and{' '}
        <code>MARKETING_FROM</code> to the server settings (the address must be on a domain verified in
        Resend).
      </p>
    </div>
  );
}

const tone: Record<RecipientStatus, 'gray' | 'green' | 'red' | 'blue'> = {
  QUEUED: 'gray',
  SENT: 'blue',
  DELIVERED: 'green',
  BOUNCED: 'red',
  COMPLAINED: 'red',
  FAILED: 'red',
  SKIPPED: 'gray',
};

export const RecipientBadge = ({ s }: { s: RecipientStatus }) => (
  <span title={RECIPIENT_HELP[s]}>
    <Badge tone={tone[s]}>{RECIPIENT_LABEL[s]}</Badge>
  </span>
);
