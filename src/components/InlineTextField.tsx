'use client';

import { useId, useRef, useState, type Ref } from 'react';
import { Button, inputClass } from '@/components/ui';
import { HREF_RE, inlineIssue, inlinePieces } from '@/schemas/insight';

/** The pieces drawn as the website draws them: bold is bold, a link is a link */
export function InlinePreview({ value }: { value: string }) {
  return (
    <>
      {inlinePieces(value).map((p, i) =>
        p.kind === 'bold' ? (
          <strong key={i} className="font-bold text-ink">
            {p.text}
          </strong>
        ) : p.kind === 'link' ? (
          <span key={i} className="font-medium text-accent underline" title={p.href}>
            {p.text}
          </span>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

/**
 * Running text with a small toolbar: B wraps the chosen words in **…**, Link asks for an address and
 * writes [words](address). A preview under it shows bold and links for real, so nobody needs the marks.
 */
export function InlineTextField({
  label,
  hint,
  error,
  value,
  onChange,
  onBlur,
  ref,
  rows = 3,
  hideLabel,
  placeholder,
}: {
  label: string;
  hint?: string;
  error?: string;
  value: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  ref?: Ref<HTMLTextAreaElement>;
  rows?: number;
  /** table cells: the label is for screen readers only */
  hideLabel?: boolean;
  placeholder?: string;
}) {
  const id = useId();
  const box = useRef<HTMLTextAreaElement | null>(null);
  const [linking, setLinking] = useState<{ start: number; end: number } | null>(null);
  const [href, setHref] = useState('');
  const [hrefError, setHrefError] = useState<string>();
  const issue = value ? inlineIssue(value) : null;
  const marked = /\*\*|\]\(/.test(value);
  const msg = error ?? issue ?? undefined;

  const setRef = (el: HTMLTextAreaElement | null) => {
    box.current = el;
    if (typeof ref === 'function') ref(el);
    else if (ref) ref.current = el;
  };
  /** Put text in place of the chosen words, then select `select` inside it */
  const replace = (start: number, end: number, text: string, select: [number, number]) => {
    onChange(value.slice(0, start) + text + value.slice(end));
    requestAnimationFrame(() => {
      const el = box.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(start + select[0], start + select[1]);
    });
  };
  const bold = () => {
    const el = box.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const words = value.slice(start, end) || 'bold text';
    replace(start, end, `**${words}**`, [2, 2 + words.length]);
  };
  const openLink = () => {
    const el = box.current;
    setLinking({ start: el?.selectionStart ?? value.length, end: el?.selectionEnd ?? value.length });
    setHref('');
    setHrefError(undefined);
  };
  const addLink = () => {
    if (!linking) return;
    const url = href.trim();
    if (!HREF_RE.test(url)) return setHrefError('Use #anchor, /path or an https:// link');
    const words = value.slice(linking.start, linking.end) || 'link text';
    replace(linking.start, linking.end, `[${words}](${url})`, [1, 1 + words.length]);
    setLinking(null);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className={hideLabel ? 'sr-only' : 'block text-sm font-semibold text-ink'}>
          {label}
        </label>
        <span className="flex gap-1" role="toolbar" aria-label={`Format ${label}`}>
          <Button
            variant="subtle"
            className="px-3 font-bold"
            aria-label={`Bold in ${label}`}
            title="Bold: select words, then press B"
            onClick={bold}
          >
            B
          </Button>
          <Button
            variant="subtle"
            className="px-3"
            aria-label={`Link in ${label}`}
            title="Link: select words, then press Link"
            onClick={openLink}
          >
            Link
          </Button>
        </span>
      </div>
      <textarea
        id={id}
        ref={setRef}
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        aria-invalid={!!msg || undefined}
        aria-describedby={msg || hint ? `${id}-msg` : undefined}
        className={`${inputClass} resize-y`}
      />
      {linking && (
        <div className="flex flex-col gap-2 rounded-xl border border-line bg-canvas/60 p-2 sm:flex-row sm:items-start">
          <div className="min-w-0 flex-1 space-y-1">
            <input
              aria-label="Link address"
              autoFocus
              autoComplete="off"
              spellCheck={false}
              placeholder="/services/ai-agents, #faq or https://…"
              value={href}
              onChange={(e) => {
                setHref(e.target.value);
                setHrefError(undefined);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addLink();
                }
                if (e.key === 'Escape') setLinking(null);
              }}
              aria-invalid={!!hrefError || undefined}
              className={`${inputClass} font-mono`}
            />
            {hrefError && (
              <p role="alert" className="text-xs font-medium text-danger">
                {hrefError}
              </p>
            )}
          </div>
          <span className="flex gap-1">
            <Button variant="primary" onClick={addLink}>
              Add link
            </Button>
            <Button onClick={() => setLinking(null)}>Cancel</Button>
          </span>
        </div>
      )}
      {marked && !issue && (
        <p className="rounded-xl border border-dashed border-line px-3 py-2 text-sm break-words text-ink-soft">
          <span className="mr-1 text-xs font-semibold tracking-wide text-ink-faint uppercase">Preview</span>
          <InlinePreview value={value} />
        </p>
      )}
      {msg ? (
        <p id={`${id}-msg`} role="alert" className="text-xs font-medium text-danger">
          {msg}
        </p>
      ) : (
        hint && (
          <p id={`${id}-msg`} className="text-xs text-ink-faint">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
