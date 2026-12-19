'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Field, inputClass, Modal, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import {
  APPLICATION_STATUS,
  applicationEmailForm,
  type ApplicationEmailForm,
  type ApplicationStatus,
} from '@/schemas/careerApplication';
import { STATUS_LABEL, type Application, type EmailDraft } from './types';

/** Pick a template → change the text → preview → send. Nothing goes out before the preview. */
export function EmailModal({
  application: a,
  onClose,
  onSent,
  onFailed,
}: {
  application: Application;
  onClose: () => void;
  onSent: (row: Application) => void;
  /** the try is in the application's emails too, with the reason */
  onFailed: () => void;
}) {
  const [status, setStatus] = useState<ApplicationStatus>(a.status);
  const [dirty, setDirty] = useState(false);
  const draft = useQuery({
    queryKey: ['application', a.id, 'email-draft', status],
    queryFn: () => api.get<EmailDraft>(`/careers/applications/${a.id}/email-draft?status=${status}`),
    staleTime: 0,
    gcTime: 0, // always the template as it is now
    refetchOnWindowFocus: false, // the text being written must not change under the person
  });
  return (
    <Modal open wide title={`Email ${a.fullName}`} onClose={onClose} dirty={dirty}>
      <Field label="Start from" hint="The text for this status. Change it as you like below.">
        {(id, describedBy) => (
          <select
            id={id}
            aria-describedby={describedBy}
            className={inputClass}
            value={status}
            onChange={(e) => {
              if (dirty && !window.confirm('Replace the text you changed with this template?')) return;
              setDirty(false);
              setStatus(e.target.value as ApplicationStatus);
            }}
          >
            {APPLICATION_STATUS.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        )}
      </Field>
      {draft.isPending ? (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      ) : draft.isError ? (
        <div role="alert" className="space-y-3 py-6 text-center">
          <p>Could not load the template.</p>
          <Button onClick={() => draft.refetch()}>Try again</Button>
        </div>
      ) : (
        <EmailForm
          key={status}
          id={a.id}
          draft={draft.data}
          onDirty={setDirty}
          onFailed={onFailed}
          onSent={(row) => {
            onSent(row);
            onClose();
          }}
        />
      )}
    </Modal>
  );
}

function EmailForm({
  id,
  draft,
  onDirty,
  onSent,
  onFailed,
}: {
  id: string;
  draft: EmailDraft;
  onDirty: (dirty: boolean) => void;
  onSent: (row: Application) => void;
  onFailed: () => void;
}) {
  const [preview, setPreview] = useState<ApplicationEmailForm | null>(null);
  const form = useForm<ApplicationEmailForm>({
    resolver: zodResolver(applicationEmailForm),
    defaultValues: { subject: draft.subject, body: draft.body },
  });
  const { errors } = form.formState;
  const send = useMutation({
    mutationFn: (v: ApplicationEmailForm) =>
      api.post<Application>(`/careers/applications/${id}/email`, { ...v, template: draft.template }),
    onSuccess: (row) => {
      toast({ tone: 'green', message: `The email was sent to ${draft.to}.` });
      onSent(row);
    },
    onError: (err) => {
      setPreview(null);
      showApiError(err, form.setError);
      onFailed();
    },
  });
  const onChange = () => onDirty(true);

  if (preview)
    return (
      <div className="space-y-4">
        <dl className="space-y-1 text-sm">
          <div>
            <dt className="inline text-ink-soft">To: </dt>
            <dd className="inline break-all">{draft.to}</dd>
          </div>
          <div>
            <dt className="inline text-ink-soft">Replies go to: </dt>
            <dd className="inline break-all">{draft.replyTo ?? 'the sending address'}</dd>
          </div>
          <div>
            <dt className="inline text-ink-soft">Subject: </dt>
            <dd className="inline font-semibold break-words">{preview.subject}</dd>
          </div>
        </dl>
        <div className="rounded-2xl border border-line bg-canvas p-4 text-sm break-words whitespace-pre-wrap">
          {preview.body}
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button disabled={send.isPending} onClick={() => setPreview(null)}>
            Back to editing
          </Button>
          <Button variant="primary" loading={send.isPending} onClick={() => send.mutate(preview)}>
            Send email
          </Button>
        </div>
      </div>
    );

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        form.clearErrors();
        void form.handleSubmit((v) => setPreview(v))(e);
      }}
    >
      <Field label="Subject" error={errors.subject?.message}>
        {(fieldId, describedBy) => (
          <input
            id={fieldId}
            className={inputClass}
            aria-invalid={!!errors.subject}
            aria-describedby={describedBy}
            {...form.register('subject', { onChange })}
          />
        )}
      </Field>
      <Field
        label="Message"
        error={errors.body?.message}
        hint="Plain text. An empty line starts a new paragraph."
      >
        {(fieldId, describedBy) => (
          <textarea
            id={fieldId}
            rows={12}
            className={inputClass}
            aria-invalid={!!errors.body}
            aria-describedby={describedBy}
            {...form.register('body', { onChange })}
          />
        )}
      </Field>
      <div className="flex justify-end">
        <Button type="submit" variant="primary">
          Preview
        </Button>
      </div>
    </form>
  );
}
