'use client';

import { useState } from 'react';
import { Button, Modal } from './ui';
import { toast } from './ui/toast';

/** Copy text; tells the user if the browser blocked it */
export async function copyText(text: string, what = 'Copied') {
  try {
    await navigator.clipboard.writeText(text);
    toast({ tone: 'green', message: what });
    return true;
  } catch {
    toast({ tone: 'red', message: 'Could not copy. Select the text and copy it by hand.' });
    return false;
  }
}

/**
 * A new API key is shown only once. No ✕, no Esc, no outside click:
 * it closes only after "I saved it" is ticked. The parent then forgets the key.
 */
export function ShowOnceKeyModal({ apiKey, onClose }: { apiKey: string; onClose: () => void }) {
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  return (
    <Modal open dismissable={false} onClose={onClose} title="Your new website key">
      <p className="rounded-xl bg-warning-soft px-3 py-2 text-sm text-warning">
        This is the only time you will see this key. Copy it now and put it in the website’s settings (env).
        If you lose it, make a new one.
      </p>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
        <code className="block flex-1 rounded-xl border border-line bg-canvas px-3 py-2.5 font-mono text-sm break-all text-ink select-all">
          {apiKey}
        </code>
        <Button
          variant={copied ? 'default' : 'primary'}
          onClick={async () => setCopied((await copyText(apiKey, 'Key copied')) || copied)}
        >
          {copied ? 'Copied ✓' : 'Copy key'}
        </Button>
      </div>
      <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line p-3 text-sm text-ink transition-colors hover:bg-canvas has-checked:border-success has-checked:bg-success-soft">
        <input
          type="checkbox"
          checked={saved}
          onChange={(e) => setSaved(e.target.checked)}
          className="size-4 accent-success"
        />
        I copied the key and saved it somewhere safe
      </label>
      <div className="flex justify-end">
        <Button variant="primary" disabled={!saved} onClick={onClose}>
          Done
        </Button>
      </div>
    </Modal>
  );
}
