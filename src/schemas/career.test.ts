import { describe, expect, it } from 'vitest';
import { TABS } from '@/app/(app)/careers/editor/tabs';
import { TIME_ZONES } from '@/app/(app)/careers/types';
import { findOptions } from '@/lib/searchOptions';
import { fromApi, toApi } from './serviceFields';
import { daysUntil, departmentForm, isRealDay, newJobForm } from './career';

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
    const send = (data: object) => toApi(tab('details'), fromApi(tab('details'), data));
    const place = { city: 'Dhaka', region: 'Dhaka Division', country: 'BD' };
    const office = send({ workplace: 'hybrid', place, remoteCountries: [], timeZone: 'Asia/Dhaka' });
    expect(office).toMatchObject({ workplace: 'hybrid', place, timeZone: 'Asia/Dhaka' });
    expect(office).not.toHaveProperty('remoteCountries');
    const remote = send({ workplace: 'remote', place: null, remoteCountries: ['BD'], timeZone: null });
    expect(remote).toMatchObject({ workplace: 'remote', remoteCountries: ['BD'], timeZone: '' });
    expect(remote).not.toHaveProperty('place');
  });

  it('sends the numbers of a salary only with a type that has an amount', () => {
    const pay = {
      baseSalaryCurrency: 'USD',
      baseSalaryUnit: 'YEAR',
      baseSalaryMin: 70000,
      baseSalaryMax: 95000,
    };
    const send = (salaryType: string) => toApi(tab('salary'), fromApi(tab('salary'), { salaryType, ...pay }));
    expect(send('amount_negotiable')).toEqual({ salaryType: 'amount_negotiable', ...pay });
    for (const t of ['none', 'negotiable', 'competitive']) expect(send(t)).toEqual({ salaryType: t });
  });

  it('has no box for what the server makes: posted date, location line, salary line', () => {
    const names = TABS.flatMap((t) => (t.main ?? []).map((f) => f.name));
    for (const made of ['postedAt', 'location', 'salary']) expect(names).not.toContain(made);
  });
});

describe('searching the time zones', () => {
  const find = (q: string) => findOptions(TIME_ZONES, q).map((o) => o.value);
  it('finds one by name, country, city, short name or offset', () => {
    for (const q of ['bangla', 'Dhaka', 'bangladesh time, utc+6', 'UTC+6', 'gmt +6'])
      expect(find(q), q).toContain('Asia/Dhaka');
    for (const q of ['eastern', 'new york', 'EST', 'toronto'])
      expect(find(q), q).toContain('America/New_York');
    expect(find('germany')).toEqual(['Europe/Paris']);
    expect(find('india')[0]).toBe('Asia/Kolkata');
    expect(find('zzz')).toEqual([]);
  });
});
