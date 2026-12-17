'use client';

import { useCallback, useRef } from 'react';
import { useLeaveGuard } from '@/lib/useLeaveGuard';

export const LEAVE_TAB = 'This tab has changes that are not saved. Leave without saving?';

/**
 * Unsaved changes in the open tab of an editor: the tab reports them (onDirty); switching tabs or
 * websites (guard) and leaving the page ask first.
 */
export function useTabGuard() {
  const dirty = useRef(false);
  const onDirty = useCallback((d: boolean) => {
    dirty.current = d;
  }, []);
  useLeaveGuard(() => dirty.current, LEAVE_TAB);
  /** run go() unless there are unsaved changes and the user wants to stay */
  const guard = (go: () => void) => {
    if (dirty.current && !window.confirm(LEAVE_TAB)) return;
    dirty.current = false;
    go();
  };
  return { dirty, onDirty, guard };
}
