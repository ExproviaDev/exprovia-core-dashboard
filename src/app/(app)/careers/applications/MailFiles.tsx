'use client';

import { useId, useRef, useState } from 'react';
import { Button } from '@/components/ui';
import { addMailFiles, fmtSize, MAIL_FILES } from '@/schemas/careerApplication';

/** The files that go with the email: pick or drop them, see their size, take one out again */
export function MailFiles({
  files,
  error,
  onChange,
}: {
  files: File[];
  error: string | null;
  onChange: (files: File[], error: string | null) => void;
}) {
  const labelId = useId();
  const msgId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const add = (more: File[]) => {
    const r = addMailFiles(files, more);
    onChange(r.files, r.error);
  };
  return (
    <div role="group" aria-labelledby={labelId} aria-describedby={msgId} className="space-y-1.5">
      <p id={labelId} className="text-sm font-semibold text-ink">
        Attachments
      </p>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault(); // else the browser opens the file and the text is lost
          setOver(false);
          add([...e.dataTransfer.files]);
        }}
        className={`space-y-3 rounded-2xl border border-dashed p-4 transition-colors ${
          over ? 'border-accent bg-accent-soft' : error ? 'border-danger' : 'border-line bg-canvas'
        }`}
      >
        {files.length > 0 && (
          <ul className="space-y-2">
            {files.map((f, i) => (
              <li
                key={`${f.name}-${f.size}-${f.lastModified}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface py-1 pr-1 pl-3 text-sm"
              >
                <span className="min-w-0 break-all">
                  {f.name} <span className="text-ink-faint">({fmtSize(f.size)})</span>
                </span>
                <Button
                  variant="subtle"
                  aria-label={`Remove ${f.name}`}
                  onClick={() =>
                    onChange(
                      files.filter((_, n) => n !== i),
                      null,
                    )
                  }
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => input.current?.click()}>
            {files.length ? 'Add another file' : 'Attach a file'}
          </Button>
          <span className="text-sm text-ink-soft">or drop it here</span>
        </div>
        <input
          ref={input}
          type="file"
          multiple
          hidden
          accept={MAIL_FILES.accept}
          onChange={(e) => {
            add([...(e.target.files ?? [])]);
            e.target.value = ''; // the same file can be picked again after Remove
          }}
        />
      </div>
      {error ? (
        <p id={msgId} role="alert" className="text-xs font-medium break-words text-danger">
          {error}
        </p>
      ) : (
        <p id={msgId} className="text-xs text-ink-faint">
          An offer letter, for example. PDF, PNG or JPG, at most 5 files and 8 MB together.
        </p>
      )}
    </div>
  );
}
