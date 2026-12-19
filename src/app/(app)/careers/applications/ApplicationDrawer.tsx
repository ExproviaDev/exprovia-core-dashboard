'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Button, ConfirmButton, inputClass, Spinner } from '@/components/ui';
import { toast } from '@/components/ui/toast';
import { api, ApiError } from '@/lib/api';
import { downloadFile } from '@/lib/download';
import { fmtDate } from '@/lib/format';
import { showApiError } from '@/lib/formErrors';
import { LEAVE_MESSAGE, useLeaveGuard } from '@/lib/useLeaveGuard';
import { APPLICATION_STATUS, fmtSize, NOTE_MAX, type ApplicationStatus } from '@/schemas/careerApplication';
import { EmailModal } from './EmailModal';
import { eventText, OPEN_LABEL, STATUS_LABEL, type Application, type Reviewer } from './types';

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-3 gap-y-0.5 py-2 text-sm sm:grid-cols-[8rem_1fr]">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="min-w-0 break-words text-ink">{children}</dd>
    </div>
  );
}
const Heading = ({ children }: { children: ReactNode }) => (
  <h3 className="text-sm font-semibold text-ink">{children}</h3>
);

/** A link the applicant typed: only http(s) is ever clickable */
function OutLink({ href }: { href: string }) {
  if (!/^https?:\/\//i.test(href)) return <span className="break-all">{href}</span>;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className="break-all text-accent underline"
    >
      {href}
    </a>
  );
}

/** 1 to 5; the number already picked clears it */
function Rating({
  value,
  disabled,
  onPick,
}: {
  value: number | null;
  disabled: boolean;
  onPick: (v: number | null) => void;
}) {
  return (
    <div role="group" aria-label="Rating" className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={disabled}
          aria-pressed={value === n}
          aria-label={value === n ? `${n} of 5, click to remove` : `${n} of 5`}
          onClick={() => onPick(value === n ? null : n)}
          className={`grid size-11 place-items-center rounded-xl text-2xl leading-none transition-colors hover:bg-canvas focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:opacity-60 ${
            value && n <= value ? 'text-accent' : 'text-ink/20'
          }`}
        >
          <span aria-hidden>★</span>
        </button>
      ))}
    </div>
  );
}

/** One application, in a wide panel from the right */
export function ApplicationDrawer({
  id,
  reviewers,
  onClose,
}: {
  id: string;
  reviewers: Reviewer[];
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const ref = useRef<HTMLDialogElement>(null);
  const hiding = useRef(false);
  const titleId = useId();
  const noteId = useId();
  const [note, setNote] = useState('');
  const [emailOpen, setEmailOpen] = useState(false);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    hiding.current = false;
    if (!d.open) d.showModal();
    // a page Next keeps hidden must not keep a modal open over the next page
    return () => {
      if (!d.open) return;
      hiding.current = true;
      d.close();
    };
  }, []);

  const path = `/careers/applications/${id}`;
  const key = ['application', id];
  const query = useQuery({ queryKey: key, queryFn: () => api.get<Application>(path) });
  const a = query.data;

  const dirty = !!note.trim();
  const leaving = useRef(false);
  useLeaveGuard(() => dirty && !leaving.current);
  const dismiss = () => {
    if (dirty && !window.confirm(LEAVE_MESSAGE)) return;
    leaving.current = true;
    onClose();
  };

  const refreshList = () => {
    void qc.invalidateQueries({ queryKey: ['list', '/careers/applications'] });
  };
  /** Every change answers with the whole application */
  const changed = (row: Application) => {
    qc.setQueryData(key, row);
    refreshList();
  };

  const patch = useMutation({
    mutationFn: (v: { status?: ApplicationStatus; rating?: number | null; assignedTo?: string | null }) =>
      api.patch<Application>(path, v),
    onSuccess: (row) => {
      changed(row);
      toast({ tone: 'green', message: 'Saved.' });
    },
    onError: (err) => showApiError(err),
  });
  const addNote = useMutation({
    mutationFn: () => api.post<Application>(`${path}/notes`, { body: note }),
    onSuccess: (row) => {
      changed(row);
      setNote('');
    },
    onError: (err) => showApiError(err),
  });
  const cv = useMutation({
    mutationFn: () => downloadFile(`${path}/cv`, `${a!.reference} ${a!.cv.name}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }), // the download is in the history
    onError: (err) => showApiError(err),
  });
  const mailFile = useMutation({
    mutationFn: (f: { id: string; name: string }) => downloadFile(`${path}/email-files/${f.id}`, f.name),
    onError: (err) => showApiError(err),
  });
  const remove = useMutation({
    mutationFn: () => api.del(path),
    onSuccess: () => {
      refreshList();
      void qc.invalidateQueries({ queryKey: ['application-jobs'] });
      toast({ tone: 'green', message: 'The application and its CV were deleted.' });
      leaving.current = true;
      onClose();
    },
    onError: (err) => showApiError(err),
  });

  return (
    <>
      <dialog
        ref={ref}
        aria-labelledby={titleId}
        onCancel={(e) => {
          if (e.target !== ref.current) return; // Esc in the "Delete?" dialog
          e.preventDefault();
          dismiss();
        }}
        onClose={(e) => {
          if (e.target !== ref.current || hiding.current || ref.current?.open) return;
          if (!dirty || window.confirm(LEAVE_MESSAGE)) {
            leaving.current = true;
            onClose();
          } else ref.current?.showModal(); // stay: open it again
        }}
        onClick={(e) => {
          if (e.target === ref.current) dismiss(); // backdrop
        }}
        className="my-0 mr-0 ml-auto h-full max-h-none w-full max-w-3xl border-l border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-ink/40 backdrop:backdrop-blur-sm"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-start justify-between gap-4 border-b border-line p-5">
            <div className="min-w-0 space-y-1">
              <h2 id={titleId} className="text-lg font-semibold break-words">
                {a?.fullName ?? 'Application'}
              </h2>
              {a && (
                <p className="text-sm break-words text-ink-soft">
                  {a.jobTitle ?? OPEN_LABEL} · <span className="font-mono">{a.reference}</span> ·{' '}
                  {fmtDate(a.createdAt)}
                </p>
              )}
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={dismiss}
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

          <div className="flex-1 space-y-7 overflow-y-auto p-5">
            {query.isPending ? (
              <div className="flex justify-center py-12">
                <Spinner />
              </div>
            ) : !a ? (
              <div role="alert" className="space-y-3 py-8 text-center">
                <p>
                  {query.error instanceof ApiError && query.error.status === 404
                    ? 'This application no longer exists.'
                    : 'Could not load this application.'}
                </p>
                <Button onClick={() => query.refetch()}>Try again</Button>
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button variant="primary" loading={cv.isPending} onClick={() => cv.mutate()}>
                    Download CV
                  </Button>
                  <Button onClick={() => setEmailOpen(true)}>Send email</Button>
                </div>

                <section className="grid gap-4 rounded-2xl border border-line bg-canvas/50 p-4 sm:grid-cols-2">
                  <label className="space-y-1.5">
                    <span className="block text-sm font-semibold">Status</span>
                    <select
                      className={inputClass}
                      value={a.status}
                      disabled={patch.isPending}
                      onChange={(e) => patch.mutate({ status: e.target.value as ApplicationStatus })}
                    >
                      {APPLICATION_STATUS.map((s) => (
                        <option key={s} value={s}>
                          {STATUS_LABEL[s]}
                        </option>
                      ))}
                    </select>
                    <span className="block text-xs text-ink-faint">
                      Changing it never sends an email by itself.
                    </span>
                  </label>
                  <label className="space-y-1.5">
                    <span className="block text-sm font-semibold">Reviewer</span>
                    <select
                      className={inputClass}
                      value={a.assignedTo ?? ''}
                      disabled={patch.isPending}
                      onChange={(e) => patch.mutate({ assignedTo: e.target.value || null })}
                    >
                      <option value="">Nobody yet</option>
                      {/* the one picked before, when that account was turned off since */}
                      {a.assignedTo && !reviewers.some((u) => u.id === a.assignedTo) && (
                        <option value={a.assignedTo}>{a.assignedName}</option>
                      )}
                      {reviewers.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="space-y-1.5">
                    <span className="block text-sm font-semibold">Rating</span>
                    <Rating
                      value={a.rating}
                      disabled={patch.isPending}
                      onPick={(rating) => patch.mutate({ rating })}
                    />
                  </div>
                </section>

                <dl className="divide-y divide-line">
                  <Row label="Email">
                    <a href={`mailto:${a.email}`} className="break-all text-accent underline">
                      {a.email}
                    </a>
                  </Row>
                  <Row label="Phone">{a.phone ?? '—'}</Row>
                  <Row label="Location">{a.location ?? '—'}</Row>
                  {a.linkedinUrl && (
                    <Row label="LinkedIn">
                      <OutLink href={a.linkedinUrl} />
                    </Row>
                  )}
                  {a.portfolioUrl && (
                    <Row label="Portfolio">
                      <OutLink href={a.portfolioUrl} />
                    </Row>
                  )}
                  <Row label="CV">
                    {a.cv.name} ({fmtSize(a.cv.size)})
                  </Row>
                  <Row label="Website">{a.siteName}</Row>
                  <Row label="Consent">{a.consentAt ? fmtDate(a.consentAt) : '—'}</Row>
                  <Row label="Receipt email">
                    {a.candidateNotifiedAt ? `Sent ${fmtDate(a.candidateNotifiedAt)}` : 'Not sent yet'}
                  </Row>
                </dl>

                {a.coverLetter && (
                  <section className="space-y-2">
                    <Heading>Cover letter</Heading>
                    <p className="rounded-2xl bg-canvas p-4 text-sm break-words whitespace-pre-wrap">
                      {a.coverLetter}
                    </p>
                  </section>
                )}

                <section className="space-y-3">
                  <Heading>Notes</Heading>
                  <form
                    className="space-y-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (note.trim()) addNote.mutate();
                      else toast({ tone: 'red', message: 'Write the note first.' });
                    }}
                  >
                    <label htmlFor={noteId} className="block text-xs text-ink-soft">
                      Only the team sees notes, never the applicant.
                    </label>
                    <textarea
                      id={noteId}
                      rows={3}
                      maxLength={NOTE_MAX}
                      className={inputClass}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                    />
                    <Button type="submit" loading={addNote.isPending}>
                      Add note
                    </Button>
                  </form>
                  <ul className="space-y-2">
                    {a.notes.map((n) => (
                      <li key={n.id} className="rounded-2xl bg-canvas p-3 text-sm">
                        <p className="break-words whitespace-pre-wrap">{n.body}</p>
                        <p className="mt-1 text-xs text-ink-faint">
                          {n.author ?? 'Deleted user'} · {fmtDate(n.createdAt)}
                        </p>
                      </li>
                    ))}
                  </ul>
                </section>

                {a.emails.length > 0 && (
                  <section className="space-y-2">
                    <Heading>Emails</Heading>
                    {a.emails.map((m) => (
                      <details key={m.id} className="rounded-2xl bg-canvas p-3 text-sm">
                        <summary className="cursor-pointer break-words">
                          {m.subject}
                          <span className={`block text-xs ${m.error ? 'text-danger' : 'text-ink-faint'}`}>
                            {m.error ? `Not sent: ${m.error}` : 'Sent'} · {m.sentBy ?? 'Deleted user'} ·{' '}
                            {fmtDate(m.sentAt)}
                            {m.files.length > 0 &&
                              ` · ${m.files.length} ${m.files.length === 1 ? 'file' : 'files'}`}
                          </span>
                        </summary>
                        {m.template && <p className="mt-2 text-xs text-ink-faint">Template: {m.template}</p>}
                        <p className="mt-2 break-words whitespace-pre-wrap">{m.body}</p>
                        {m.files.length > 0 && (
                          <ul className="mt-3 space-y-1">
                            {m.files.map((f) => (
                              <li key={f.id}>
                                <button
                                  type="button"
                                  disabled={mailFile.isPending}
                                  onClick={() => mailFile.mutate(f)}
                                  className="rounded text-left break-all text-accent underline focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:opacity-60"
                                >
                                  {f.name} ({fmtSize(f.size)})
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </details>
                    ))}
                  </section>
                )}

                <section className="space-y-2">
                  <Heading>History</Heading>
                  <ol className="space-y-3 border-l border-line pl-4">
                    {a.events.map((e) => (
                      <li key={e.id} className="text-sm">
                        <p className="break-words">{eventText(e)}</p>
                        <p className="text-xs text-ink-faint">
                          {e.actor && `${e.actor} · `}
                          {fmtDate(e.at)}
                        </p>
                      </li>
                    ))}
                  </ol>
                </section>

                <section className="flex flex-col gap-3 rounded-2xl border border-danger/30 bg-danger-soft/40 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-ink-soft">
                    Deletes the application with its CV, notes and history, for good.
                  </p>
                  <ConfirmButton
                    label="Delete"
                    message={`Delete the application of ${a.fullName} and its CV? This cannot be undone.`}
                    loading={remove.isPending}
                    onConfirm={() => remove.mutate()}
                  />
                </section>
              </>
            )}
          </div>
        </div>
      </dialog>
      {a && emailOpen && (
        <EmailModal
          application={a}
          onClose={() => setEmailOpen(false)}
          onSent={changed}
          onFailed={() => void query.refetch()}
        />
      )}
    </>
  );
}
