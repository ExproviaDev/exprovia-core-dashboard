'use client';

import { useEffect, useId, useRef, type FormEvent, type ReactNode } from 'react';
import { LEAVE_MESSAGE } from '@/lib/useLeaveGuard';
import { Button, ConfirmButton } from './ui';

/**
 * A form in a panel from the right: header, scrolling body, and Delete … Cancel / Save at the bottom.
 * Every category editor (services, solutions, work, insights) uses it, so they all look and act alike.
 * Native <dialog>: Esc and the backdrop close it (asking first when dirty), focus stays inside.
 * Mount it only while it is open, so its form starts clean each time.
 */
export function Drawer({
  title,
  subtitle,
  dirty,
  onClose,
  onSubmit,
  submitLabel,
  saving,
  submitDisabled,
  footerStart,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  /** unsaved changes: Esc, a click outside and the × ask before closing */
  dirty: boolean;
  onClose: () => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  submitLabel: string;
  saving?: boolean;
  submitDisabled?: boolean;
  /** left of the buttons, e.g. <DrawerDelete /> */
  footerStart?: ReactNode;
  children: ReactNode;
}) {
  const titleId = useId();
  const ref = useRef<HTMLDialogElement>(null);
  const hiding = useRef(false);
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
  const dismiss = () => {
    if (!dirty || window.confirm(LEAVE_MESSAGE)) onClose();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        // Esc in the nested "Delete?" dialog lands here too: leave that one alone
        if (e.target !== ref.current) return;
        e.preventDefault();
        dismiss();
      }}
      onClose={(e) => {
        if (e.target !== ref.current || hiding.current || ref.current?.open) return;
        if (!dirty || window.confirm(LEAVE_MESSAGE)) onClose();
        else ref.current?.showModal(); // stay: open it again
      }}
      onClick={(e) => {
        if (e.target === ref.current) dismiss(); // backdrop
      }}
      className="my-0 mr-0 ml-auto h-full max-h-none w-full max-w-xl border-l border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-ink/40 backdrop:backdrop-blur-sm"
    >
      <form noValidate onSubmit={onSubmit} className="flex h-full flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-line p-5">
          <div className="min-w-0 space-y-1">
            <h2 id={titleId} className="text-lg font-semibold break-words">
              {title}
            </h2>
            {subtitle && <p className="text-xs text-ink-soft">{subtitle}</p>}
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

        <div className="flex-1 space-y-5 overflow-y-auto p-5">{children}</div>

        <div className="flex flex-col-reverse gap-2 border-t border-line p-5 sm:flex-row sm:items-center sm:justify-between">
          {footerStart ?? <span />}
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving} disabled={submitDisabled}>
              {submitLabel}
            </Button>
          </div>
        </div>
      </form>
    </dialog>
  );
}

/**
 * Delete a category, or say why it cannot be deleted yet: while it still holds items
 * ("To delete it, first move or delete its 3 services.").
 */
export function DrawerDelete({
  name,
  count,
  noun,
  loading,
  onConfirm,
  label = 'Delete category',
}: {
  name: string;
  /** how many items it still holds */
  count: number;
  /** ['service', 'services'] */
  noun: readonly [string, string];
  loading?: boolean;
  onConfirm: () => void;
  /** the button, when not a category: "Delete department" */
  label?: string;
}) {
  return count > 0 ? (
    <p className="text-xs text-ink-faint">
      To delete it, first move or delete its {count} {count === 1 ? noun[0] : noun[1]}.
    </p>
  ) : (
    <ConfirmButton
      label={label}
      message={`Delete ${name}? It leaves every website. This cannot be undone.`}
      loading={loading}
      onConfirm={onConfirm}
    />
  );
}
