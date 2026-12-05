'use client';

import { useState, type Ref, type TextareaHTMLAttributes } from 'react';
import { inputClass } from './ui';

// Only for the preview document inside the sandboxed iframe (not the dashboard's own styles):
// without it the preview shows the browser's plain serif text.
const PREVIEW_STYLE =
  '<style>body{font:15px/1.6 system-ui,sans-serif;color:#1b1530;margin:16px;word-wrap:break-word}img{max-width:100%;height:auto}</style>';

/**
 * HTML textarea with an Edit / Preview switch.
 * Pass register('field') as props, and the current value separately (for the preview).
 */
export function HtmlField({
  value,
  ref,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { value: string; ref?: Ref<HTMLTextAreaElement> }) {
  const [tab, setTab] = useState<'edit' | 'preview'>('edit');
  const tabClass = (t: 'edit' | 'preview') =>
    `rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${
      tab === t ? 'bg-surface text-ink shadow-sm' : 'text-ink-soft hover:text-ink'
    }`;
  return (
    <div className="space-y-2">
      <div role="tablist" aria-label="Content view" className="inline-flex gap-1 rounded-full bg-ink/5 p-1">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'edit'}
          className={tabClass('edit')}
          onClick={() => setTab('edit')}
        >
          Write
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'preview'}
          className={tabClass('preview')}
          onClick={() => setTab('preview')}
        >
          Preview
        </button>
      </div>
      {/* hidden, not unmounted: react-hook-form keeps its ref and nothing typed is lost */}
      <textarea
        ref={ref}
        rows={14}
        spellCheck={false}
        className={`${inputClass} resize-y font-mono text-xs leading-relaxed ${tab === 'edit' ? '' : 'hidden'}`}
        {...props}
      />
      {tab === 'preview' &&
        (value.trim() ? (
          // sandbox="" = no script runs here. The backend also cleans the HTML on save.
          <iframe
            title="Content preview"
            sandbox=""
            srcDoc={PREVIEW_STYLE + value}
            className="h-96 w-full rounded-xl border border-line bg-white"
          />
        ) : (
          <p className="rounded-xl border border-dashed border-line px-4 py-12 text-center text-sm text-ink-faint">
            Nothing to preview yet. Write some content first.
          </p>
        ))}
    </div>
  );
}
