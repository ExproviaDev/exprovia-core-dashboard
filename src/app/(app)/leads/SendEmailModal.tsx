'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, Field, inputClass, Modal, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api, ApiError } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { SendingOffBanner, useEmailStatus, useTemplates } from '../email/types';

/** Who gets it: the ticked rows, or everyone matching the filters on the page */
export type Audience = { leadIds: string[] } | { filter: Record<string, unknown> };

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function SendEmailModal({
  open,
  onClose,
  audience,
  onSent,
}: {
  open: boolean;
  onClose: () => void;
  audience: Audience;
  onSent: () => void;
}) {
  const router = useRouter();
  const qc = useQueryClient();
  const status = useEmailStatus();
  const templates = useTemplates();
  const [templateId, setTemplateId] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string>();

  const count = useQuery({
    queryKey: ['email-audience', audience],
    queryFn: () => api.post<{ picked: number; canEmail: number }>('/email/campaigns/count', audience),
    enabled: open,
  });

  const send = useMutation({
    mutationFn: () =>
      api.post<{ id: string; recipients: number }>('/email/campaigns', {
        templateId,
        ...(name.trim() ? { name: name.trim() } : {}),
        ...audience,
      }),
    onSuccess: (c) => {
      qc.invalidateQueries({ queryKey: ['list', '/email/campaigns'] });
      toast({ tone: 'green', message: `Sending to ${plural(c.recipients, 'person', 'people')}.` });
      onSent();
      onClose();
      router.push(`/email/campaign?id=${c.id}`);
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === 'NO_RECIPIENTS') {
        count.refetch();
        setError(err.message);
        return;
      }
      if (err instanceof ApiError && err.code === 'EMAIL_SENDING_OFF') status.refetch();
      showApiError(err);
    },
  });

  const n = count.data;
  const ready = !!status.data?.sending && !!templateId && !!n?.canEmail;

  return (
    <Modal open={open} onClose={onClose} title="Send an email">
      <SendingOffBanner />

      <div className="rounded-2xl bg-canvas p-4 text-sm">
        {count.isPending ? (
          <span className="inline-flex items-center gap-2 text-ink-soft">
            <Spinner small /> Counting…
          </span>
        ) : count.isError ? (
          <span role="alert" className="text-danger">
            Could not count: {count.error.message}
          </span>
        ) : (
          <>
            <p className="text-ink">
              <b>{plural(n!.canEmail, 'person', 'people')}</b> will get it
              {'leadIds' in audience ? ` (you picked ${n!.picked})` : ` (${n!.picked} in this list)`}.
            </p>
            {n!.picked > n!.canEmail && (
              <p className="mt-1 text-ink-soft">
                The others left no email, did not tick “send me offers” on the form, unsubscribed, or are the
                same address twice.
              </p>
            )}
          </>
        )}
      </div>

      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          setError(undefined);
          if (!templateId) return setError('Pick a template');
          send.mutate();
        }}
      >
        <Field
          label="Template"
          error={error}
          hint={
            templates.data?.length === 0 ? (
              <>
                No templates yet.{' '}
                <Link href="/email/templates/new" className="font-medium text-accent underline">
                  Write one first
                </Link>
                .
              </>
            ) : (
              <Link href="/email/templates" className="font-medium text-accent underline">
                See or change templates
              </Link>
            )
          }
        >
          {(id, describedBy) => (
            <select
              id={id}
              aria-describedby={describedBy}
              aria-invalid={!!error || undefined}
              value={templateId}
              disabled={!templates.data}
              onChange={(e) => {
                setTemplateId(e.target.value);
                setError(undefined);
              }}
              className={inputClass}
            >
              <option value="">{templates.isPending ? 'Loading…' : 'Pick a template'}</option>
              {templates.data?.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field
          label="Name for this send (optional)"
          hint="Shown in the Email list. Empty = the template name."
        >
          {(id, describedBy) => (
            <input
              id={id}
              aria-describedby={describedBy}
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Winter offer, December"
              className={inputClass}
            />
          )}
        </Field>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" loading={send.isPending} disabled={!ready && !!templateId}>
            {n?.canEmail ? `Send to ${plural(n.canEmail, 'person', 'people')}` : 'Send'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
