'use client';

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
} from 'react';
import { LEAVE_MESSAGE } from '@/lib/useLeaveGuard';

// Small own UI kit: Tailwind classes in one place, so every page looks the same.
// Colors come from the theme tokens in src/app/globals.css.

const focusRing =
  'focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas focus-visible:outline-none';

// Hover only changes the background color: no lift, the shadow stays the same
const variants = {
  primary: 'bg-primary text-on-primary shadow-md shadow-primary-strong/30 hover:bg-primary-hover',
  default: 'border border-ink/15 bg-surface/80 text-ink shadow-sm hover:bg-canvas',
  danger: 'bg-danger text-white shadow-sm hover:bg-danger-hover',
  subtle: 'text-ink-soft hover:bg-ink/5 hover:text-ink',
};

export function Button({
  variant = 'default',
  loading,
  className = '',
  children,
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof variants; loading?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition-colors duration-150 disabled:pointer-events-none disabled:opacity-60 ${focusRing} ${variants[variant]} ${className}`}
      {...rest}
    >
      {loading && <Spinner small />}
      {children}
    </button>
  );
}

export const inputClass =
  'block min-h-11 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink shadow-xs transition placeholder:text-ink-faint hover:border-ink/25 focus:border-accent focus:ring-4 focus:ring-accent/15 focus:outline-none disabled:bg-canvas aria-invalid:border-danger aria-invalid:focus:ring-danger/15';

/** Label + input + red error text. The input inside gets the id via render prop. */
export function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: ReactNode;
  children: (id: string, describedBy?: string) => ReactNode;
}) {
  const id = useId();
  const msgId = `${id}-msg`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-ink">
        {label}
      </label>
      {children(id, error || hint ? msgId : undefined)}
      {hint && !error && (
        <p id={msgId} className="text-xs text-ink-faint">
          {hint}
        </p>
      )}
      {error && (
        <p id={msgId} role="alert" className="flex items-center gap-1.5 text-xs font-medium text-danger">
          <svg viewBox="0 0 24 24" fill="currentColor" className="size-3.5 shrink-0" aria-hidden>
            <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1 5h2v7h-2V7Zm0 9h2v2h-2v-2Z" />
          </svg>
          {error}
        </p>
      )}
    </div>
  );
}

export function Spinner({ small }: { small?: boolean }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block animate-spin rounded-full border-2 border-current border-t-transparent ${small ? 'size-4' : 'size-7 text-accent'}`}
    />
  );
}

export function Badge({
  children,
  tone = 'gray',
}: {
  children: ReactNode;
  tone?: 'gray' | 'green' | 'red' | 'blue';
}) {
  const tones = {
    gray: 'bg-ink/5 text-ink-soft',
    green: 'bg-success-soft text-success',
    red: 'bg-danger-soft text-danger',
    blue: 'bg-accent-soft text-accent',
  };
  return (
    <span
      className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

const dialogClass =
  'm-auto w-[calc(100%-2rem)] rounded-3xl border border-line bg-surface p-0 text-ink shadow-2xl shadow-ink/20 backdrop:bg-ink/40 backdrop:backdrop-blur-sm';

/** Native <dialog>: Esc and backdrop click close it, unless dismissable is false. */
export function Modal({
  open,
  onClose,
  title,
  children,
  dismissable = true,
  wide,
  dirty,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  dismissable?: boolean;
  wide?: boolean; // for big editors (e.g. the menu editor)
  /** unsaved changes: Esc, a click outside and the × ask before closing */
  dirty?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const hiding = useRef(false);
  const dismiss = () => {
    if (!dirty || window.confirm(LEAVE_MESSAGE)) onClose();
  };
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    hiding.current = false;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    // Next keeps a page we left mounted but hidden (cacheComponents), and a modal dialog
    // left open there would sit invisibly over the next page and block every click.
    // Effects clean up when the page is hidden, so close it here; it opens again on return.
    return () => {
      if (!d.open) return;
      hiding.current = true;
      d.close();
    };
  }, [open]);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault(); // Esc
        if (dismissable) dismiss();
      }}
      onClick={(e) => {
        if (dismissable && e.target === ref.current) dismiss(); // backdrop
      }}
      onClose={() => {
        // Chrome closes the dialog on a second Esc even when cancel is prevented
        // (the close event comes late: skip it if we closed it to hide, or it is open again)
        if (!open || hiding.current || ref.current?.open) return;
        if (dismissable && (!dirty || window.confirm(LEAVE_MESSAGE))) onClose();
        else ref.current?.showModal(); // must stay open → open it again
      }}
      className={`${dialogClass} ${wide ? 'max-w-3xl' : 'max-w-lg'}`}
    >
      {open && (
        <div className="space-y-4 p-6">
          <div className="flex items-start justify-between gap-4">
            <h2 className="text-xl font-bold">{title}</h2>
            {dismissable && (
              <button
                type="button"
                aria-label="Close"
                onClick={dismiss}
                className={`rounded-lg p-1.5 text-ink-faint transition hover:bg-canvas hover:text-ink ${focusRing}`}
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
            )}
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

/** Button → "are you sure?" modal → onConfirm */
export function ConfirmButton({
  label,
  message,
  onConfirm,
  loading,
}: {
  label: string;
  message: string;
  onConfirm: () => void;
  loading?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <Button variant="danger" loading={loading} onClick={() => ref.current?.showModal()}>
        {label}
      </Button>
      <dialog ref={ref} className={`${dialogClass} max-w-sm p-6`}>
        <p className="mb-5 text-sm text-ink-soft">{message}</p>
        {/* no <form method="dialog">: this button often sits inside another form, and forms can't nest */}
        <div className="flex justify-end gap-2">
          <Button onClick={() => ref.current?.close()}>Cancel</Button>
          <Button
            variant="danger"
            onClick={() => {
              ref.current?.close();
              onConfirm();
            }}
          >
            {label}
          </Button>
        </div>
      </dialog>
    </>
  );
}

/** Checkbox that looks like a switch */
export function Switch({ label, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-ink">
      <input type="checkbox" className="peer sr-only" {...rest} />
      <span className="relative h-6 w-11 rounded-lg bg-ink/15 transition peer-checked:bg-success peer-focus-visible:ring-2 peer-focus-visible:ring-accent after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-md after:bg-surface after:shadow after:transition peer-checked:after:translate-x-5" />
      {label}
    </label>
  );
}

/** Password input with an eye button to show or hide what was typed */
export function PasswordInput({
  className = '',
  ref,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> }) {
  const [show, setShow] = useState(false);
  const label = show ? 'Hide password' : 'Show password';
  return (
    <div className="relative">
      <input
        ref={ref}
        type={show ? 'text' : 'password'}
        className={`${inputClass} pr-12 ${className}`}
        {...rest}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={label}
        title={label}
        className="absolute inset-y-1 right-1 flex w-10 items-center justify-center rounded-lg text-ink-faint transition-colors hover:bg-accent-soft hover:text-accent focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-5"
          aria-hidden
        >
          {/* open eye = hidden, click to show; crossed eye = shown */}
          <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
          <circle cx="12" cy="12" r="3" />
          {show && <path d="M4 4l16 16" />}
        </svg>
      </button>
    </div>
  );
}
