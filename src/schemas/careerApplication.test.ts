import { describe, expect, it } from 'vitest';
import {
  addMailFiles,
  applicationEmailForm,
  applicationFilters,
  emailTemplateForm,
  fmtSize,
  namedTemplateForm,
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

describe('own templates and files', () => {
  it('a template needs a name that is not a status', () => {
    const ok = (name: string) => namedTemplateForm.safeParse({ name, subject: 'x', body: 'x' }).success;
    expect([ok('Offer letter'), ok('Offer'), ok('  '), ok('x'.repeat(81))]).toEqual([
      true,
      false,
      false,
      false,
    ]);
  });

  it('adds PDFs and pictures, up to 5 and 8 MB, and a file once', () => {
    const file = (name: string, size = 10) => new File([new Uint8Array(size)], name, { lastModified: 1 });
    const offer = file('offer.pdf');
    const two = addMailFiles([], [offer, file('me.JPEG')]);
    expect([two.files.length, two.error]).toEqual([2, null]);
    expect(addMailFiles([offer], [file('offer.pdf')]).files).toEqual([offer]);
    for (const bad of [file('run.exe'), file('cv.docx'), file('empty.pdf', 0)])
      expect(addMailFiles([offer], [bad])).toEqual({ files: [offer], error: expect.any(String) });
    const six = Array.from({ length: 6 }, (_, i) => file(`${i}.pdf`));
    expect(addMailFiles([], six).error).toBe('Attach at most 5 files');
    const mb = 1024 * 1024;
    expect(addMailFiles([file('a.pdf', 5 * mb)], [file('b.pdf', 4 * mb)]).error).toMatch(/8 MB/);
  });
});

it('fmtSize', () => {
  expect([fmtSize(10), fmtSize(120 * 1024), fmtSize(2.4 * 1024 * 1024)]).toEqual([
    '1 KB',
    '120 KB',
    '2.4 MB',
  ]);
});
