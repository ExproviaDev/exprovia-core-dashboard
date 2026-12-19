'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Field, inputClass, Modal, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api, ApiError } from '@/lib/api';
import { showApiError } from '@/lib/formErrors';
import {
  APPLICATION_STATUS,
  applicationEmailForm,
  fmtSize,
  type ApplicationEmailForm,
} from '@/schemas/careerApplication';
import { MailFiles } from './MailFiles';
import {
  STATUS_LABEL,
  TEMPLATES_KEY,
  type Application,
  type EmailDraft,
  type EmailPreview,
  type EmailTemplate,
} from './types';

/** Pick a template → change the text, attach files → preview → send. Nothing goes out before the preview. */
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
  const [template, setTemplate] = useState<string>(a.status);
  const [textDirty, setTextDirty] = useState(false);
  // kept here, not in the form: another template starts a new form, the files stay
  const [files, setFiles] = useState<File[]>([]);
  const templates = useQuery({
    queryKey: TEMPLATES_KEY,
    queryFn: () => api.get<EmailTemplate[]>('/careers/email-templates'),
    // one made in the other tab is in the list when the person comes back
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
  const own = (templates.data ?? []).filter((t) => !t.status);
  const draft = useQuery({
    queryKey: ['application', a.id, 'email-draft', template],
    queryFn: () => api.get<EmailDraft>(`/careers/applications/${a.id}/email-draft?template=${template}`),
    staleTime: 0,
    gcTime: 0, // always the template as it is now
    refetchOnWindowFocus: false, // the text being written must not change under the person
  });
  return (
    <Modal open wide title={`Email ${a.fullName}`} onClose={onClose} dirty={textDirty || files.length > 0}>
      <Field
        label="Start from"
        hint={
          <>
            Change the text as you like below.{' '}
            <a
              href="/careers/applications/templates"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-accent hover:underline"
            >
              Make or edit templates
            </a>{' '}
            (opens a new tab).
          </>
        }
      >
        {(id, describedBy) => (
          <select
            id={id}
            aria-describedby={describedBy}
            className={inputClass}
            value={template}
            onChange={(e) => {
              if (textDirty && !window.confirm('Replace the text you changed with this template?')) return;
              setTextDirty(false);
              setTemplate(e.target.value);
            }}
          >
            {own.length > 0 && (
              <optgroup label="Your templates">
                {own.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.name}
                  </option>
                ))}
              </optgroup>
            )}
            <optgroup label="For each status">
              {APPLICATION_STATUS.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </optgroup>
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
          key={template}
          id={a.id}
          draft={draft.data}
          files={files}
          onFiles={setFiles}
          onDirty={setTextDirty}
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
  files,
  onFiles,
  onDirty,
  onSent,
  onFailed,
}: {
  id: string;
  draft: EmailDraft;
  files: File[];
  onFiles: (files: File[]) => void;
  onDirty: (dirty: boolean) => void;
  onSent: (row: Application) => void;
  onFailed: () => void;
}) {
  const [shown, setShown] = useState<{ text: ApplicationEmailForm; mail: EmailPreview } | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const form = useForm<ApplicationEmailForm>({
    resolver: zodResolver(applicationEmailForm),
    defaultValues: { subject: draft.subject, body: draft.body },
  });
  const { errors } = form.formState;
  const preview = useMutation({
    mutationFn: (v: ApplicationEmailForm) =>
      api.post<EmailPreview>(`/careers/applications/${id}/email-preview`, v),
    onSuccess: (mail, text) => setShown({ text, mail }),
    onError: (err) => showApiError(err, form.setError),
  });
  const send = useMutation({
    mutationFn: (v: ApplicationEmailForm) => {
      const data = new FormData();
      data.append('subject', v.subject);
      data.append('body', v.body);
      data.append('template', draft.template);
      for (const f of files) data.append('files', f);
      return api.postForm<Application>(`/careers/applications/${id}/email`, data);
    },
    onSuccess: (row) => {
      toast({ tone: 'green', message: `The email was sent to ${draft.to}.` });
      onSent(row);
    },
    onError: (err) => {
      setShown(null);
      const wrongFile = err instanceof ApiError && err.details.find((d) => d.path === 'files');
      if (wrongFile) setFileError(wrongFile.message);
      else showApiError(err, form.setError);
      onFailed();
    },
  });
  const onChange = () => onDirty(true);

  if (shown)
    return (
      <div className="space-y-4">
        <dl className="space-y-1 text-sm">
          <div>
            <dt className="inline text-ink-soft">To: </dt>
            <dd className="inline break-all">{shown.mail.to}</dd>
          </div>
          <div>
            <dt className="inline text-ink-soft">Replies go to: </dt>
            <dd className="inline break-all">{shown.mail.replyTo ?? 'the sending address'}</dd>
          </div>
          <div>
            <dt className="inline text-ink-soft">Subject: </dt>
            <dd className="inline font-semibold break-words">{shown.mail.subject}</dd>
          </div>
          <div>
            <dt className="inline text-ink-soft">Attachments: </dt>
            <dd className="inline break-all">
              {files.length ? files.map((f) => `${f.name} (${fmtSize(f.size)})`).join(', ') : 'none'}
            </dd>
          </div>
        </dl>
        {/* the email's own HTML, as it goes out. sandbox: no scripts, no access to the dashboard */}
        <iframe
          title="The email as the applicant sees it"
          sandbox=""
          srcDoc={shown.mail.html}
          className="h-96 w-full rounded-2xl border border-line bg-white"
        />
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button disabled={send.isPending} onClick={() => setShown(null)}>
            Back to editing
          </Button>
          <Button variant="primary" loading={send.isPending} onClick={() => send.mutate(shown.text)}>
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
        void form.handleSubmit((v) => preview.mutate(v))(e);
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
        hint="An empty line starts a new paragraph. A web address (https://…) becomes a link."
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
      <MailFiles
        files={files}
        error={fileError}
        onChange={(next, error) => {
          onFiles(next);
          setFileError(error);
        }}
      />
      <div className="flex justify-end">
        <Button type="submit" variant="primary" loading={preview.isPending}>
          Preview
        </Button>
      </div>
    </form>
  );
}
