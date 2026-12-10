'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm, useWatch, type UseFormReturn } from 'react-hook-form';
import { DeleteCard, FormActions, FormCard, LoadError } from '@/components/FormPage';
import { Button, Field, inputClass, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api, ApiError } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import { useLeaveGuard } from '@/lib/useLeaveGuard';
import {
  emptyTemplate,
  PLACEHOLDER_HELP,
  PLACEHOLDERS,
  templateForm,
  toTemplateForm,
  type TemplateForm as Values,
} from '@/schemas/email';
import { TEMPLATES_KEY, useEmailStatus, type Template } from '../types';

type Name = keyof Values;

/** One text box with its label, error and hint */
function Box({
  form,
  name,
  label,
  hint,
  rows,
  placeholder,
  mono,
}: {
  form: UseFormReturn<Values>;
  name: Name;
  label: string;
  hint?: string;
  rows?: number;
  placeholder?: string;
  mono?: boolean;
}) {
  const error = form.formState.errors[name]?.message;
  return (
    <Field label={label} error={error} hint={hint}>
      {(id, describedBy) =>
        rows ? (
          <textarea
            id={id}
            rows={rows}
            placeholder={placeholder}
            aria-invalid={!!error || undefined}
            aria-describedby={describedBy}
            className={`${inputClass} resize-y`}
            {...form.register(name)}
          />
        ) : (
          <input
            id={id}
            placeholder={placeholder}
            autoComplete="off"
            spellCheck={mono ? false : undefined}
            aria-invalid={!!error || undefined}
            aria-describedby={describedBy}
            className={`${inputClass} ${mono ? 'font-mono' : ''}`}
            {...form.register(name)}
          />
        )
      }
    </Field>
  );
}

/** The email as Alex Morgan would get it, redrawn half a second after typing stops */
function Preview({ form }: { form: UseFormReturn<Values> }) {
  const values = useWatch({ control: form.control }) as Values;
  const [shown, setShown] = useState<Values | null>(null);
  useEffect(() => {
    const t = setTimeout(() => {
      const ok = templateForm.safeParse(values);
      if (ok.success) setShown(ok.data);
    }, 500);
    return () => clearTimeout(t);
  }, [values]);

  const preview = useQuery({
    queryKey: ['template-preview', shown],
    queryFn: () => api.post<{ subject: string; html: string }>('/email/templates/preview', shown),
    enabled: !!shown,
    placeholderData: keepPreviousData,
  });

  return (
    <section className="space-y-3 rounded-3xl border border-line bg-surface p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-ink">Preview</h2>
        {preview.isFetching && <Spinner small />}
      </div>
      {!shown ? (
        <p className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-ink-soft">
          Fill in the boxes marked as needed. The email shows here.
        </p>
      ) : preview.isError ? (
        <p role="alert" className="text-sm text-danger">
          Could not draw the preview: {preview.error.message}
        </p>
      ) : (
        preview.data && (
          <>
            <p className="text-sm text-ink-soft">
              Subject: <b className="text-ink">{preview.data.subject}</b>
            </p>
            {/* sandbox: the email HTML can run nothing here */}
            <iframe
              title="Email preview"
              sandbox=""
              srcDoc={preview.data.html}
              className="h-[32rem] w-full rounded-2xl border border-line bg-white"
            />
            <p className="text-xs text-ink-faint">Shown for a sample person: Alex Morgan from Acme Ltd.</p>
          </>
        )
      )}
    </section>
  );
}

/** Sends the saved template once, to any address, with [Test] in the subject */
function TestEmail({ id, dirty }: { id: string; dirty: boolean }) {
  const status = useEmailStatus();
  const [to, setTo] = useState('');
  const [error, setError] = useState<string>();
  const send = useMutation({
    mutationFn: () => api.post(`/email/templates/${id}/test`, { to }),
    onSuccess: () => toast({ tone: 'green', message: `A test email went to ${to}.` }),
    onError: (err) => {
      if (err instanceof ApiError && err.code === 'VALIDATION_ERROR') setError('Enter a full email address');
      else showApiError(err);
    },
  });
  const off = status.data && !status.data.sending;
  return (
    <section className="space-y-3 rounded-3xl border border-line bg-surface p-4 shadow-sm">
      <h2 className="text-lg font-bold text-ink">Send a test</h2>
      <p className="text-sm text-ink-soft">
        {off
          ? 'Email sending is off on the server, so a test cannot go out yet.'
          : dirty
            ? 'Save first: the test uses the saved version.'
            : 'One copy to you, with [Test] in front of the subject.'}
      </p>
      <form
        noValidate
        className="flex flex-col gap-2 sm:flex-row sm:items-start"
        onSubmit={(e) => {
          e.preventDefault();
          setError(undefined);
          if (!/^\S+@\S+\.\S+$/.test(to.trim())) return setError('Enter a full email address');
          send.mutate();
        }}
      >
        <div className="flex-1 space-y-1">
          <input
            type="email"
            aria-label="Send the test to"
            placeholder="you@example.com"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            aria-invalid={!!error || undefined}
            className={inputClass}
          />
          {error && (
            <p role="alert" className="text-xs font-medium text-danger">
              {error}
            </p>
          )}
        </div>
        <Button type="submit" loading={send.isPending} disabled={!!off || dirty}>
          Send test
        </Button>
      </form>
    </section>
  );
}

export function TemplateForm({ id }: { id?: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const template = useQuery({
    queryKey: ['email-template', id],
    queryFn: () => api.get<Template>(`/email/templates/${id}`),
    enabled: !!id,
  });
  const form = useForm<Values>({
    resolver: zodResolver(templateForm),
    defaultValues: emptyTemplate,
    values: template.data ? toTemplateForm(template.data) : undefined,
  });
  const { isDirty } = form.formState;
  useLeaveGuard(() => isDirty); // reload, links, Back: ask before the edits are lost
  useEffect(() => () => form.reset(), [form]);

  const save = useMutation({
    mutationFn: (v: Values) =>
      id ? api.put<Template>(`/email/templates/${id}`, v) : api.post<Template>('/email/templates', v),
    onSuccess: (t) => {
      qc.invalidateQueries({ queryKey: TEMPLATES_KEY });
      qc.setQueryData(['email-template', t.id], t);
      toast({ tone: 'green', message: id ? `${t.name} was saved` : `${t.name} was added` });
      // a new one opens in edit mode, so a test can be sent next
      if (!id) router.replace(`/email/templates/edit?id=${t.id}`);
    },
    onError: (err) => showApiError(err, form.setError),
  });
  const remove = useMutation({
    mutationFn: () => api.del(`/email/templates/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: TEMPLATES_KEY });
      toast({ tone: 'green', message: `${template.data?.name ?? 'The template'} was deleted` });
      router.push('/email/templates');
    },
    onError: (err) => showApiError(err),
  });

  if (id && template.isPending) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }
  if (template.isError) {
    return (
      <LoadError
        error={template.error}
        noun="template"
        backHref="/email/templates"
        backLabel="All templates"
        retrying={template.isFetching}
        onRetry={() => template.refetch()}
      />
    );
  }

  const words = PLACEHOLDERS.map((p) => `{{${p}}} = ${PLACEHOLDER_HELP[p]}`).join(' · ');

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link
          href="/email/templates"
          className="inline-flex text-sm font-medium text-ink-soft transition-colors hover:text-accent"
        >
          ← All templates
        </Link>
        <h1 className="text-2xl font-bold tracking-tight break-words text-ink sm:text-3xl">
          {id ? (template.data?.name ?? 'Template') : 'New email template'}
        </h1>
        <p className="text-ink-soft">
          Write the words; the look is the same for every email. These words are filled in for each person:{' '}
          <span className="text-ink">{words}</span>.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <form noValidate onSubmit={form.handleSubmit((v) => save.mutate(v))} className="min-w-0 space-y-6">
          <FormCard title="Inbox" text="What people see before they open it.">
            <Box form={form} name="name" label="Template name" hint="Only your team sees this." />
            <Box form={form} name="subject" label="Subject" placeholder="A winter offer for {{company}}" />
            <Box
              form={form}
              name="preheader"
              label="Preview line (optional)"
              hint="The grey line next to the subject in Gmail and Outlook."
            />
          </FormCard>
          <FormCard title="Email">
            <Box form={form} name="heading" label="Heading" />
            <Box
              form={form}
              name="body"
              label="Text"
              rows={9}
              hint="Leave an empty line between paragraphs."
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Box form={form} name="ctaLabel" label="Button text (optional)" placeholder="Book a call" />
              <Box
                form={form}
                name="ctaHref"
                label="Button link"
                placeholder="https://exprovia.com/#contact"
                mono
              />
            </div>
          </FormCard>
          <FormCard
            title="Footer"
            text="The law asks for a postal address in every promotional email. The unsubscribe link is added for you."
          >
            <Box form={form} name="footerAddress" label="Company address" rows={2} />
          </FormCard>
          <FormActions
            editing={!!id}
            dirty={isDirty}
            saving={save.isPending}
            saveLabel="Add template"
            onCancel={() => router.push('/email/templates')}
          />
        </form>

        <div className="min-w-0 space-y-6">
          <Preview form={form} />
          {id && <TestEmail id={id} dirty={isDirty} />}
        </div>
      </div>

      {id && (
        <DeleteCard
          title="Delete this template"
          text="Campaigns already sent keep their own copy, so they are not changed."
          label="Delete template"
          confirm={`Delete ${template.data?.name ?? 'this template'}? This cannot be undone.`}
          deleting={remove.isPending}
          onDelete={() => remove.mutate()}
        />
      )}
    </div>
  );
}
