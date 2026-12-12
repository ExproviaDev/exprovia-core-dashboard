'use client';

import { useId, useRef, useState, type Ref } from 'react';
import { Button, inputClass } from '@/components/ui';
import { HREF_RE, hasInlineMarks, inlineIssue, inlinePieces, type InlineKind } from '@/schemas/insight';

const PIECE_CLASS: Record<InlineKind, string> = {
  text: '',
  bold: 'font-bold text-ink',
  italic: 'italic',
  boldItalic: 'font-bold italic text-ink',
  strike: 'line-through',
  code: 'rounded bg-canvas px-1 font-mono text-[0.9em] text-ink',
};

/** The pieces drawn as the website draws them: bold is bold, a link is a link … */
export function InlinePreview({ value }: { value: string }) {
  return (
    <>
      {inlinePieces(value).map((p, i) =>
        p.kind === 'link' ? (
          <span key={i} className="font-medium text-accent underline" title={p.href}>
            {p.text}
          </span>
        ) : (
          <span key={i} className={PIECE_CLASS[p.kind]}>
            {p.text}
          </span>
        ),
      )}
    </>
  );
}

/** The toolbar's marks: what each button writes around the chosen words */
const MARKS = [
  { mark: '**', label: 'B', name: 'Bold', className: 'font-bold', sample: 'bold text' },
  { mark: '*', label: 'I', name: 'Italic', className: 'italic font-serif', sample: 'italic text' },
  { mark: '~~', label: 'S', name: 'Strikethrough', className: 'line-through', sample: 'old text' },
  { mark: '`', label: '</>', name: 'Code', className: 'font-mono text-xs', sample: 'code' },
] as const;

/** How to type each mark by hand: shown under every box that takes them */
export function InlineHelp() {
  const rows: [string, string, InlineKind | 'link'][] = [
    ['**words**', 'bold', 'bold'],
    ['*words*', 'italic', 'italic'],
    ['***words***', 'bold and italic', 'boldItalic'],
    ['~~words~~', 'struck through', 'strike'],
    ['`words`', 'code', 'code'],
    ['[words](/page)', 'a link: /page, #anchor or https://…', 'link'],
  ];
  return (
    <details className="text-xs text-ink-faint">
      <summary className="cursor-pointer select-none hover:text-ink">How to format</summary>
      <div className="mt-1.5 space-y-1 rounded-xl border border-line bg-canvas/60 p-2.5">
        <p>Select words and press a button, or type the marks yourself:</p>
        <ul className="grid gap-1 sm:grid-cols-2">
          {rows.map(([code, what, kind]) => (
            <li key={code} className="flex flex-wrap items-baseline gap-x-2">
              <code className="rounded bg-surface px-1 font-mono text-ink">{code}</code>
              <span className={kind === 'link' ? 'text-accent underline' : PIECE_CLASS[kind]}>{what}</span>
            </li>
          ))}
        </ul>
        <p>
          The marks must touch the words: <code className="font-mono">*word*</code> works,{' '}
          <code className="font-mono">* word *</code> stays as it is. Underline is not offered: on the website
          only links are underlined.
        </p>
      </div>
    </details>
  );
}

/**
 * Running text with a small toolbar: B, I, S and </> wrap the chosen words in **…**, *…*, ~~…~~ and `…`;
 * Link asks for an address and writes [words](address). A preview under it shows the marks for real,
 * and "How to format" lists them for typing by hand.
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
  const marked = hasInlineMarks(value);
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
  /** Wrap the chosen words (or a sample) in a mark; the words stay selected */
  const wrap = (mark: string, sample: string) => {
    const el = box.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    // spaces stay outside the mark ("*word*", not "*word *"), or it would not count as one
    const chosen = value.slice(start, end);
    const words = chosen.trim() || sample;
    const lead = chosen.length - chosen.trimStart().length;
    const tail = chosen.trim() ? chosen.length - chosen.trimEnd().length : 0;
    replace(start + lead, end - tail, `${mark}${words}${mark}`, [mark.length, mark.length + words.length]);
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
        <span className="flex flex-wrap gap-1" role="toolbar" aria-label={`Format ${label}`}>
          {MARKS.map((m) => (
            <Button
              key={m.name}
              variant="subtle"
              className={`px-3 ${m.className}`}
              aria-label={`${m.name} in ${label}`}
              title={`${m.name}: select words, then press ${m.label} (or type ${m.mark}words${m.mark})`}
              onClick={() => wrap(m.mark, m.sample)}
            >
              {m.label}
            </Button>
          ))}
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
      {!hideLabel && <InlineHelp />}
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
