import { describe, expect, it } from 'vitest';
import { leavesPage } from './useLeaveGuard';

const HERE = 'https://admin.example.com/services/edit?id=1&tab=faq';

describe('leavesPage', () => {
  it('another page or another query of this app leaves', () => {
    expect(leavesPage('/services', HERE)).toBe(true);
    expect(leavesPage('/services/edit?id=1&tab=pricing', HERE)).toBe(true);
    expect(leavesPage('https://admin.example.com/leads', HERE)).toBe(true);
  });

  it('the same page, or only a #hash on it, stays', () => {
    expect(leavesPage('/services/edit?id=1&tab=faq', HERE)).toBe(false);
    expect(leavesPage('#faq', HERE)).toBe(false);
  });

  it('another site is left to the browser (beforeunload asks)', () => {
    expect(leavesPage('https://exprovia.com/', HERE)).toBe(false);
  });
});
