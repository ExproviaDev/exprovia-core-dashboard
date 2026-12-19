'use client';

import { useEffect, useRef } from 'react';

export const LEAVE_MESSAGE = 'You have changes that are not saved. Leave without saving?';

/**
 * Does following this link leave the current page of this app? Another origin is left to the
 * browser (beforeunload asks), and a link to the same page or only to a #hash stays.
 */
export function leavesPage(href: string, here: string): boolean {
  const to = new URL(href, here);
  const now = new URL(here);
  return to.origin === now.origin && (to.pathname !== now.pathname || to.search !== now.search);
}

// Back / Forward. The browser runs popstate listeners on window in the order they were added (capture does
// not matter there), and Next's router leaves the page inside its own. So ours is added once, before the
// app starts (src/instrumentation-client.ts), and calls the guards of the page that is open.
const popGuards = new Set<(e: PopStateEvent) => void>();
if (typeof window !== 'undefined')
  window.addEventListener('popstate', (e) => popGuards.forEach((guard) => guard(e)));

/**
 * Asks before unsaved changes are lost: closing or reloading the tab, a click on any link
 * (sidebar, "← All …"), and the browser's Back / Forward buttons. isDirty is read at that moment.
 */
export function useLeaveGuard(isDirty: () => boolean, message = LEAVE_MESSAGE) {
  const check = useRef(isDirty);
  // where the page is now, to put the URL back when the person stays after Back / Forward
  const last = useRef({ href: '', state: null as unknown });
  useEffect(() => {
    check.current = isDirty;
    last.current = { href: window.location.href, state: window.history.state };
  });

  useEffect(() => {
    const unload = (e: BeforeUnloadEvent) => {
      if (check.current()) e.preventDefault();
    };
    // capture on document: runs before React (and next/link) sees the click
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
      if (
        !(a instanceof HTMLAnchorElement) ||
        (a.target && a.target !== '_self') ||
        a.hasAttribute('download')
      )
        return;
      if (!leavesPage(a.href, window.location.href) || !check.current() || window.confirm(message)) return;
      e.preventDefault();
      e.stopPropagation();
    };
    const pop = (e: PopStateEvent) => {
      if (!check.current() || window.confirm(message)) return;
      e.stopImmediatePropagation(); // the router never sees this Back, so the page stays as it is
      window.history.pushState(last.current.state, '', last.current.href);
    };
    window.addEventListener('beforeunload', unload);
    document.addEventListener('click', click, true);
    popGuards.add(pop);
    return () => {
      window.removeEventListener('beforeunload', unload);
      document.removeEventListener('click', click, true);
      popGuards.delete(pop);
    };
  }, [message]);
}
