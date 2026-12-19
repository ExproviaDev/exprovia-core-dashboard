'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRef, useState, type ReactNode } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { Drawer } from '@/components/Drawer';
import { Badge, Button, ConfirmButton, Field, inputClass, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { showApiError } from '@/lib/formErrors';
import {
  emailTemplateForm,
  namedTemplateForm,
  TEMPLATE_WORDS,
  type NamedTemplateForm,
} from '@/schemas/careerApplication';
import { TEMPLATES_KEY, type EmailTemplate } from '../types';

/** /careers/applications/templates — the emails HR starts from: their own, and one for each status */
export default function EmailTemplatesPage() {
  const [editing, setEditing] = useState<EmailTemplate | 'new' | null>(null);
  const list = useQuery({
    queryKey: TEMPLATES_KEY,
    queryFn: () => api.get<EmailTemplate[]>('/careers/email-templates'),
  });
  const own = (list.data ?? []).filter((t) => !t.status);
  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <Link href="/careers/applications" className="text-sm font-semibold text-accent hover:underline">
            ← All applications
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Email templates</h1>
          <p className="max-w-2xl text-ink-soft">
            The text “Send email” starts from. An email goes out only when someone sends it. Files, like an
            offer letter, are attached there.
          </p>
        </div>
        <Button variant="primary" className="shrink-0" onClick={() => setEditing('new')}>
          New template
        </Button>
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
        <>
          <Group title="Your templates">
            {own.length ? (
              <Rows items={own} onEdit={setEditing} />
            ) : (
              <p className="rounded-3xl border border-dashed border-line p-6 text-sm text-ink-soft">
                None yet. Make one for an email you send often, like an offer letter or a second interview.
              </p>
            )}
          </Group>
          <Group title="For each status">
            <Rows items={list.data.filter((t) => t.status)} onEdit={setEditing} />
          </Group>
        </>
      )}
      {editing && (
        <TemplateDrawer template={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-3">
    <h2 className="text-lg font-bold text-ink">{title}</h2>
    {children}
  </section>
);

const Rows = ({ items, onEdit }: { items: EmailTemplate[]; onEdit: (t: EmailTemplate) => void }) => (
  <ul className="divide-y divide-line rounded-3xl border border-line bg-surface shadow-sm">
    {items.map((t) => (
      <li key={t.key} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-0.5">
          <p className="flex flex-wrap items-center gap-2 font-bold break-words">
            {t.name}
            {t.customized && <Badge tone="blue">Changed</Badge>}
          </p>
          <p className="text-sm break-words text-ink-soft">{t.subject}</p>
          {t.updatedAt && (
            <p className="text-xs text-ink-faint">
              {t.updatedBy && `${t.updatedBy} · `}
              {fmtDate(t.updatedAt)}
            </p>
          )}
        </div>
        <Button aria-label={`Edit the ${t.name} email`} onClick={() => onEdit(t)}>
          Edit
        </Button>
      </li>
    ))}
  </ul>
);

/** template null = a new one */
function TemplateDrawer({ template: t, onClose }: { template: EmailTemplate | null; onClose: () => void }) {
  const qc = useQueryClient();
  const named = !t?.status; // a status email has no name to change
  const form = useForm<NamedTemplateForm>({
    resolver: (named
      ? zodResolver(namedTemplateForm)
      : zodResolver(emailTemplateForm)) as Resolver<NamedTemplateForm>,
    defaultValues: {
      name: t?.name ?? '',
      subject: t?.subject ?? '',
      body: t?.body ?? 'Hi {{firstName}},\n\n\n\nBest regards,\nThe {{site}} team',
    },
  });
  const { errors, isDirty } = form.formState;
  const path = `/careers/email-templates${t ? `/${t.key}` : ''}`;
  const done = (message: string) => {
    void qc.invalidateQueries({ queryKey: TEMPLATES_KEY });
    toast({ tone: 'green', message });
    onClose();
  };
  const save = useMutation({
    mutationFn: ({ name, subject, body }: NamedTemplateForm) => {
      const data = named ? { name, subject, body } : { subject, body };
      return t ? api.put<EmailTemplate>(path, data) : api.post<EmailTemplate>(path, data);
    },
    onSuccess: (row) => done(`The ${row.name} email was saved.`),
    onError: (err) => showApiError(err, form.setError, 'name'),
  });
  const remove = useMutation({
    mutationFn: () => api.del(path),
    onSuccess: () => done('The template was deleted.'),
    onError: (err) => showApiError(err),
  });

  // a click on a word puts it where the cursor was last, in the subject or the message
  const last = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const bodyBox = useRef<HTMLTextAreaElement | null>(null);
  const insert = (word: string) => {
    const box = last.current ?? bodyBox.current;
    if (!box) return;
    const text = `{{${word}}}`;
    const at = box.selectionStart ?? box.value.length;
    const value = box.value.slice(0, at) + text + box.value.slice(box.selectionEnd ?? at);
    form.setValue(box.name as 'subject' | 'body', value, { shouldDirty: true });
    box.focus();
    box.setSelectionRange(at + text.length, at + text.length);
  };
  const body = form.register('body');

  return (
    <Drawer
      title={t ? (named ? t.name : `${t.name} email`) : 'New template'}
      dirty={isDirty}
      onClose={onClose}
      onSubmit={(e) => {
        form.clearErrors();
        void form.handleSubmit((v) => save.mutate(v))(e);
      }}
      submitLabel={t ? 'Save changes' : 'Create template'}
      saving={save.isPending}
      submitDisabled={!!t && !isDirty}
      footerStart={
        t?.defaults ? (
          <Button
            variant="subtle"
            onClick={() => {
              form.setValue('subject', t.defaults!.subject, { shouldDirty: true, shouldValidate: true });
              form.setValue('body', t.defaults!.body, { shouldDirty: true, shouldValidate: true });
            }}
          >
            Use the original text
          </Button>
        ) : t ? (
          <ConfirmButton
            label="Delete template"
            message={`Delete ${t.name}? Emails already sent with it stay as they are.`}
            loading={remove.isPending}
            onConfirm={() => remove.mutate()}
          />
        ) : undefined
      }
    >
      {named && (
        <Field
          label="Name"
          error={errors.name?.message}
          hint="Only the team sees it, when picking a template."
        >
          {(id, describedBy) => (
            <input
              id={id}
              placeholder="Offer letter"
              className={inputClass}
              aria-invalid={!!errors.name}
              aria-describedby={describedBy}
              {...form.register('name')}
            />
          )}
        </Field>
      )}
      <Field label="Subject" error={errors.subject?.message}>
        {(id, describedBy) => (
          <input
            id={id}
            className={inputClass}
            aria-invalid={!!errors.subject}
            aria-describedby={describedBy}
            {...form.register('subject')}
            onFocus={(e) => {
              last.current = e.currentTarget;
            }}
          />
        )}
      </Field>
      <Field
        label="Message"
        error={errors.body?.message}
        hint="An empty line starts a new paragraph. A web address (https://…) becomes a link."
      >
        {(id, describedBy) => (
          <textarea
            id={id}
            rows={14}
            className={inputClass}
            aria-invalid={!!errors.body}
            aria-describedby={describedBy}
            {...body}
            ref={(el) => {
              body.ref(el);
              bodyBox.current = el;
            }}
            onFocus={(e) => {
              last.current = e.currentTarget;
            }}
          />
        )}
      </Field>
      <section className="space-y-3 rounded-2xl bg-canvas p-4 text-sm">
        <div>
          <h3 className="font-semibold">Words that fill in by themselves</h3>
          <p className="text-ink-soft">Click one to put it in the text.</p>
        </div>
        <ul className="space-y-2">
          {TEMPLATE_WORDS.map(([word, example]) => (
            <li key={word} className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <button
                type="button"
                onClick={() => insert(word)}
                className="rounded-lg border border-line bg-surface px-2.5 py-1.5 font-mono transition-colors hover:border-accent focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
              >
                {`{{${word}}}`}
              </button>
              <span className="text-ink-soft">{example}</span>
            </li>
          ))}
        </ul>
      </section>
    </Drawer>
  );
}
