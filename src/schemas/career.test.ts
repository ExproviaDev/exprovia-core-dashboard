import { describe, expect, it } from 'vitest';
import { TABS } from '@/app/(app)/careers/editor/tabs';
import { fromApi, toApi } from './serviceFields';
import { daysUntil, departmentForm, isRealDay, newJobForm, questionKeyFrom, QUESTION_KEY_RE } from './career';

describe('career forms', () => {
  it('a department needs a label and a slug', () => {
    expect(departmentForm.safeParse({ label: 'Design', slug: 'design', tone: 's' }).success).toBe(true);
    expect(departmentForm.safeParse({ label: '', slug: 'Design!', tone: 'x' }).success).toBe(false);
  });

  it('a new job needs a title, a slug and a department', () => {
    expect(newJobForm.safeParse({ title: 'Designer', slug: 'designer', departmentId: 'x' }).success).toBe(
      true,
    );
    const bad = newJobForm.safeParse({ title: ' ', slug: 'a', departmentId: '' });
    expect(bad.success).toBe(false);
    expect(bad.error?.issues.map((i) => i.path[0])).toEqual(['title', 'slug', 'departmentId']);
  });
});

describe('question keys', () => {
  it('makes a key the backend accepts from any label', () => {
    for (const label of ['What is your notice period?', '2 references', '!!!', 'Ünïcödé näme'.repeat(10)]) {
      expect(questionKeyFrom(label)).toMatch(QUESTION_KEY_RE);
    }
    expect(questionKeyFrom('What is your notice period?')).toBe('what-is-your-notice-period');
  });
});

describe('dates', () => {
  it('knows a real day', () => {
    expect(isRealDay('2027-02-15')).toBe(true);
    expect(isRealDay('2027-02-30')).toBe(false);
    expect(isRealDay('15/02/2027')).toBe(false);
  });

  it('counts days until closing (UTC)', () => {
    expect(daysUntil('2027-02-15', '2027-02-10')).toBe(5);
    expect(daysUntil('2027-02-10', '2027-02-10')).toBe(0);
    expect(daysUntil('2027-02-09', '2027-02-10')).toBe(-1);
  });
});

describe('the job editor tabs', () => {
  const tab = (key: string) => TABS.find((t) => t.key === key)!.main!;

  it('sends a city for an office job and countries for a remote one, never both', () => {
    const place = { city: 'Dhaka', region: 'Dhaka Division', country: 'BD' };
    const office = fromApi(tab('location'), { workplace: 'hybrid', place, remoteCountries: [] });
    expect(toApi(tab('location'), office)).toEqual({ workplace: 'hybrid', place });
    const remote = fromApi(tab('location'), { workplace: 'remote', place: null, remoteCountries: ['BD'] });
    expect(toApi(tab('location'), remote)).toEqual({ workplace: 'remote', remoteCountries: ['BD'] });
  });

  it('has no box for what the server makes: posted date, location line, salary line', () => {
    const names = TABS.flatMap((t) => (t.main ?? []).map((f) => f.name));
    for (const made of ['postedAt', 'location', 'salary']) expect(names).not.toContain(made);
  });
});
