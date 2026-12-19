'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Drawer } from '@/components/Drawer';
import { Badge, Button, Field, inputClass, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { showApiError } from '@/lib/formErrors';
import { emailTemplateForm, TEMPLATE_WORDS, type EmailTemplateForm } from '@/schemas/careerApplication';
import { STATUS_LABEL, type EmailTemplate } from '../types';

const KEY = ['career-email-templates'];

/** /careers/applications/templates — the text each status email starts from */
export default function EmailTemplatesPage() {
  const [editing, setEditing] = useState<EmailTemplate | null>(null);
  const list = useQuery({
    queryKey: KEY,
    queryFn: () => api.get<EmailTemplate[]>('/careers/email-templates'),
  });
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <Link href="/careers/applications" className="text-sm font-semibold text-accent hover:underline">
          ← All applications
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Email templates</h1>
        <p className="max-w-2xl text-ink-soft">
          The text “Send email” starts from, one for each status. An email goes out only when someone sends
          it.
        </p>
      </header>
      {list.isPending ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : list.isError ? (
        <div role="alert" className="space-y-3 py-8 text-center">
          <p>Could not load the templates.</p>
          <Button onClick={() => list.refetch()}>Try again</Button>
        </div>
      ) : (
        <ul className="divide-y divide-line rounded-3xl border border-line bg-surface shadow-sm">
          {list.data.map((t) => (
            <li
              key={t.status}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-0.5">
                <p className="flex flex-wrap items-center gap-2 font-bold">
                  {STATUS_LABEL[t.status]}
                  {t.customized && <Badge tone="blue">Changed</Badge>}
                </p>
                <p className="text-sm break-words text-ink-soft">{t.subject}</p>
                {t.customized && (
                  <p className="text-xs text-ink-faint">
                    {t.updatedBy && `${t.updatedBy} · `}
                    {fmtDate(t.updatedAt)}
                  </p>
                )}
              </div>
              <Button aria-label={`Edit the ${STATUS_LABEL[t.status]} email`} onClick={() => setEditing(t)}>
                Edit
              </Button>
            </li>
          ))}
        </ul>
      )}
      {editing && <TemplateDrawer template={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function TemplateDrawer({ template: t, onClose }: { template: EmailTemplate; onClose: () => void }) {
  const qc = useQueryClient();
  const form = useForm<EmailTemplateForm>({
    resolver: zodResolver(emailTemplateForm),
    defaultValues: { subject: t.subject, body: t.body },
  });
  const { errors, isDirty } = form.formState;
  const save = useMutation({
    mutationFn: (v: EmailTemplateForm) => api.put(`/careers/email-templates/${t.status}`, v),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: KEY });
      toast({ tone: 'green', message: `The ${STATUS_LABEL[t.status]} email was saved.` });
      onClose();
    },
    onError: (err) => showApiError(err, form.setError),
  });
  return (
    <Drawer
      title={`${STATUS_LABEL[t.status]} email`}
      dirty={isDirty}
      onClose={onClose}
      onSubmit={(e) => {
        form.clearErrors();
        void form.handleSubmit((v) => save.mutate(v))(e);
      }}
      submitLabel="Save changes"
      saving={save.isPending}
      submitDisabled={!isDirty}
      footerStart={
        <Button
          variant="subtle"
          onClick={() => {
            form.setValue('subject', t.defaults.subject, { shouldDirty: true, shouldValidate: true });
            form.setValue('body', t.defaults.body, { shouldDirty: true, shouldValidate: true });
          }}
        >
          Use the original text
        </Button>
      }
    >
      <Field label="Subject" error={errors.subject?.message}>
        {(id, describedBy) => (
          <input
            id={id}
            className={inputClass}
            aria-invalid={!!errors.subject}
            aria-describedby={describedBy}
            {...form.register('subject')}
          />
        )}
      </Field>
      <Field
        label="Message"
        error={errors.body?.message}
        hint="Plain text. An empty line starts a new paragraph."
      >
        {(id, describedBy) => (
          <textarea
            id={id}
            rows={14}
            className={inputClass}
            aria-invalid={!!errors.body}
            aria-describedby={describedBy}
            {...form.register('body')}
          />
        )}
      </Field>
      <section className="space-y-2 rounded-2xl bg-canvas p-4 text-sm">
        <h3 className="font-semibold">Words that fill in by themselves</h3>
        <dl className="space-y-1">
          {TEMPLATE_WORDS.map(([word, example]) => (
            <div key={word} className="flex flex-wrap gap-x-3">
              <dt className="font-mono">{`{{${word}}}`}</dt>
              <dd className="text-ink-soft">{example}</dd>
            </div>
          ))}
        </dl>
      </section>
    </Drawer>
  );
}
