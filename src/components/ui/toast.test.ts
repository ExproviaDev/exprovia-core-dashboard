import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LEAVE_MS, dismissToast, shownToasts, toast } from './toast';

const shown = () => shownToasts().map((t) => t.message);

describe('toast: a new one replaces the one with its tag', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    for (const t of shownToasts()) dismissToast(t.id);
    vi.runAllTimers();
    vi.useRealTimers();
  });

  it('without a tag: one toast at a time, the newest', () => {
    toast({ tone: 'green', message: 'Saved' });
    toast({ tone: 'red', message: 'This service is not live' });
    toast({ tone: 'red', message: 'This service is not live' });
    vi.advanceTimersByTime(LEAVE_MS);
    expect(shown()).toEqual(['This service is not live']);
  });

  it('the old one slides away first, then the new one comes into its place', () => {
    toast({ tone: 'red', message: 'one' });
    toast({ tone: 'red', message: 'two' });
    // sliding away: still in the page, but no longer shown, and the new one not yet in
    expect(shown()).toEqual([]);
    vi.advanceTimersByTime(LEAVE_MS);
    expect(shown()).toEqual(['two']);
  });

  it('different tags stay together; the same tag takes its place in the list', () => {
    toast({ tone: 'green', message: 'Copied', tag: 'copy' });
    toast({ tone: 'green', message: 'Saved' });
    toast({ tone: 'green', message: 'Copied again', tag: 'copy' });
    vi.advanceTimersByTime(LEAVE_MS);
    expect(shown()).toEqual(['Copied again', 'Saved']);
  });

  it('the new toast gets its full time: the old timer does not close it', () => {
    toast({ tone: 'green', message: 'one' });
    vi.advanceTimersByTime(5000);
    toast({ tone: 'green', message: 'two' });
    vi.advanceTimersByTime(LEAVE_MS + 2000); // the first one's 6 seconds are over
    expect(shown()).toEqual(['two']);
    vi.advanceTimersByTime(4000);
    expect(shown()).toEqual([]);
  });

  it('closing one slides it away too', () => {
    toast({ tone: 'green', message: 'one' });
    dismissToast(shownToasts()[0]!.id);
    expect(shown()).toEqual([]);
    vi.advanceTimersByTime(LEAVE_MS);
    toast({ tone: 'green', message: 'two' });
    expect(shown()).toEqual(['two']); // nothing left to slide away: it comes in at once
  });
});
