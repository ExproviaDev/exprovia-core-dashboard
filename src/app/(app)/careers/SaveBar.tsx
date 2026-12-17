'use client';

import { Button } from '@/components/ui';

/** The sticky bar under a tab: what is unsaved, Undo and Save */
export function SaveBar({
  dirty,
  saving,
  onUndo,
  saveLabel,
}: {
  dirty: boolean;
  saving: boolean;
  onUndo: () => void;
  saveLabel: string;
}) {
  return (
    <div className="sticky bottom-0 z-10 -mx-1 flex flex-col-reverse gap-2 rounded-2xl border border-line bg-surface/90 p-3 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
      <p className="hidden text-sm text-ink-soft sm:block">
        {dirty ? 'You have unsaved changes in this tab.' : 'No changes in this tab.'}
      </p>
      <div className="flex flex-col-reverse gap-2 sm:flex-row">
        <Button disabled={!dirty || saving} onClick={onUndo}>
          Undo changes
        </Button>
        <Button type="submit" variant="primary" loading={saving} disabled={!dirty}>
          {saveLabel}
        </Button>
      </div>
    </div>
  );
}
