import { describe, expect, it } from 'vitest';
import { lucideIconField, optionalLucideIconField } from './common';
import { groupForm, toGroupBody, type GroupForm } from './solution';

describe('Lucide icon names', () => {
  it('takes react-icons/lu names only', () => {
    for (const ok of ['LuShoppingCart', 'LuChartLine', 'LuRefreshCw'])
      expect(lucideIconField.safeParse(ok).success).toBe(true);
    for (const bad of ['', 'chat', 'ShoppingCart', 'luCart', 'Lu', 'Lu Cart', 'FaCart'])
      expect(lucideIconField.safeParse(bad).success).toBe(false);
  });
  it('an optional icon may be empty', () => {
    expect(optionalLucideIconField.safeParse('').success).toBe(true);
    expect(optionalLucideIconField.safeParse('chat').success).toBe(false);
  });
});

describe('solution group form', () => {
  const ok: GroupForm = {
    label: 'By industry',
    slug: 'industry',
    anchor: '',
    title: 'Industries',
    intro: 'Text.',
    icon: '',
    color: '',
    statLabel: '',
    badge: '',
    allSites: true,
    siteIds: [],
  };
  it('no icon is null; the old iconUrl is never sent, so the API keeps it', () => {
    expect(groupForm.safeParse(ok).success).toBe(true);
    const body = toGroupBody(ok);
    expect(body.icon).toBeNull();
    expect('iconUrl' in body).toBe(false);
    expect(toGroupBody({ ...ok, icon: 'LuFactory' }).icon).toBe('LuFactory');
  });
  it('a name that is not a Lucide icon → error on icon', () => {
    const r = groupForm.safeParse({ ...ok, icon: 'factory' });
    expect(r.success ? [] : r.error.issues.map((i) => i.path.join('.'))).toEqual(['icon']);
  });
});
