import { describe, expect, it } from 'vitest';
import {
  applicationEmailForm,
  applicationFilters,
  emailTemplateForm,
  fmtSize,
  toApplicationQuery,
} from './careerApplication';

const ID = '7b1c9f3e-3f6a-4b0e-9a55-0d8f3c1b2a11';

describe('toApplicationQuery', () => {
  it('keeps the list keys and the good filters, the days as moments', () => {
    const q = toApplicationQuery({
      limit: 20,
      cursor: 'abc',
      q: 'mina',
      status: 'offer',
      assignedTo: 'none',
      jobId: ID,
      from: '2026-12-01',
      to: '2026-12-02',
    });
    expect(q).toMatchObject({ limit: 20, cursor: 'abc', q: 'mina', status: 'offer', assignedTo: 'none' });
    expect(q).toMatchObject({ jobId: ID, from: new Date('2026-12-01T00:00:00.000').toISOString() });
    expect(q.to).toBe(new Date('2026-12-02T23:59:59.999').toISOString());
  });

  it('drops a hand-edited value instead of a 400', () => {
    const q = toApplicationQuery({
      status: 'won',
      jobId: 'x',
      kind: 'job',
      assignedTo: 'me',
      from: '2026-02-30',
    });
    expect(Object.values(q).filter((v) => v !== undefined)).toEqual([]);
  });

  it('"to" before "from" is an error the person sees', () => {
    const f = applicationFilters.safeParse({ from: '2026-12-02', to: '2026-12-01' });
    expect(f.error?.issues[0]?.path).toEqual(['to']);
  });
});

describe('emails', () => {
  it('an email may not keep a {{word}}', () => {
    expect(applicationEmailForm.safeParse({ subject: 'Hi', body: 'Dear Mina' }).success).toBe(true);
    expect(applicationEmailForm.safeParse({ subject: 'Hi {{name}}', body: 'x' }).success).toBe(false);
    expect(applicationEmailForm.safeParse({ subject: 'Hi', body: 'Dear {{name' }).success).toBe(false);
    expect(applicationEmailForm.safeParse({ subject: ' ', body: 'x' }).success).toBe(false);
  });

  it('a template may use only the known words', () => {
    const ok = (body: string) => emailTemplateForm.safeParse({ subject: '{{reference}}', body }).success;
    expect(ok('Hi {{firstName}}, {{ job }} at {{site}}')).toBe(true);
    expect(ok('Hi {{salary}}')).toBe(false);
    expect(ok('Hi {{firstName}')).toBe(false);
    expect(ok('Hi {{first name}}')).toBe(false);
  });
});

it('fmtSize', () => {
  expect([fmtSize(10), fmtSize(120 * 1024), fmtSize(2.4 * 1024 * 1024)]).toEqual([
    '1 KB',
    '120 KB',
    '2.4 MB',
  ]);
});
