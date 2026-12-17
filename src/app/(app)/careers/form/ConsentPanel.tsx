'use client';

import { useMutation } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { FormCard } from '@/components/FormPage';
import { Button, Field, inputClass, Modal } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { ApiError, api } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { showApiError } from '@/lib/formErrors';
import { SaveBar } from '../SaveBar';
import type { ConsentVersion } from './types';

/**
 * The consent applicants tick. A saved text is never changed: a new text is a new version, and every
 * application keeps the version it agreed to. Saving asks first, then shows the history below.
 */
export function ConsentPanel({
  siteId,
  current,
  history,
  onSaved,
  onDirty,
}: {
  siteId: string;
  current: ConsentVersion | null;
  history: ConsentVersion[];
  onSaved: () => Promise<unknown>;
  onDirty: (dirty: boolean) => void;
}) {
  const saved = current?.text ?? '';
  const [text, setText] = useState(saved);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string>();
  const dirty = text.trim() !== saved.trim();
  useEffect(() => onDirty(dirty), [dirty, onDirty]);
  const next = (current?.version ?? 0) + 1;

  const save = useMutation({
    mutationFn: () => api.post<ConsentVersion>(`/careers/form/${siteId}/consent`, { text }),
    onSuccess: async (row) => {
      setAsking(false);
      await onSaved();
      onDirty(false);
      toast({ tone: 'green', message: `Consent version ${row.version} is live` });
    },
    onError: (err) => {
      setAsking(false);
      if (err instanceof ApiError && err.details[0]?.path === 'text') return setError(err.details[0].message);
      showApiError(err);
    },
  });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setError(undefined);
        if (!text.trim()) return setError('Fill this in');
        setAsking(true);
      }}
      className="space-y-6"
    >
      <FormCard
        title="Consent"
        text={
          current
            ? `Applicants agree to version ${current.version} now. A change makes a new version; applications keep the one they agreed to.`
            : 'Applicants must tick this before they send an application. There is no consent text yet.'
        }
      >
        <Field label="Consent text" error={error} hint="Plain text, at most 3000 characters.">
          {(id, d) => (
            <textarea
              id={id}
              rows={5}
              maxLength={3000}
              className={inputClass}
              aria-describedby={d}
              aria-invalid={!!error}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          )}
        </Field>
      </FormCard>
      <SaveBar
        dirty={dirty}
        saving={save.isPending}
        onUndo={() => {
          setText(saved);
          setError(undefined);
        }}
        saveLabel={`Save as version ${next}`}
      />

      {history.length > 0 && (
        <FormCard title="History" text="Every version applicants have been asked to agree to, newest first.">
          <ol className="space-y-3">
            {history.map((v) => (
              <li key={v.id} className="space-y-1 rounded-2xl border border-line p-4">
                <p className="text-sm font-bold text-ink">
                  Version {v.version}
                  {v.id === current?.id && <span className="ml-2 font-medium text-success">· in use</span>}
                  <span className="ml-2 font-normal text-ink-faint">{fmtDate(v.createdAt)}</span>
                </p>
                <p className="text-sm whitespace-pre-line text-ink-soft">{v.text}</p>
              </li>
            ))}
          </ol>
        </FormCard>
      )}

      <Modal open={asking} onClose={() => setAsking(false)} title={`Save consent version ${next}?`}>
        <p className="text-sm text-ink-soft">
          This creates consent version {next}. New applicants agree to it; applications already sent keep the
          version they agreed to. The old text cannot be changed after this.
        </p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button onClick={() => setAsking(false)}>Cancel</Button>
          <Button variant="primary" loading={save.isPending} onClick={() => save.mutate()}>
            Create version {next}
          </Button>
        </div>
      </Modal>
    </form>
  );
}
