import { describe, expect, it } from 'vitest';
import { emptyTemplate, templateForm, toTemplateForm } from './email';

const paths = (r: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) =>
  r.success ? [] : r.error!.issues.map((i) => i.path.join('.'));

const ok = {
  ...emptyTemplate,
  name: 'Winter offer',
  subject: 'An offer for {{company}}',
  body: 'Hello {{ firstName }}.\n\nSecond paragraph.',
  footerAddress: 'Exprovia, 1 Example Street, Dhaka',
};

describe('email template form', () => {
  it('accepts a template without a button', () => expect(paths(templateForm.safeParse(ok))).toEqual([]));

  it('needs a name, subject, heading, text and an address', () => {
    expect(
      paths(
        templateForm.safeParse({ ...ok, name: ' ', subject: '', heading: '', body: '', footerAddress: 'x' }),
      ),
    ).toEqual(['name', 'subject', 'heading', 'body', 'footerAddress']);
  });

  it('only the four {{words}}', () => {
    expect(paths(templateForm.safeParse({ ...ok, body: 'Hi {{fristName}}' }))).toEqual(['body']);
    expect(paths(templateForm.safeParse({ ...ok, subject: '{{email}}', preheader: '{{phone}}' }))).toEqual([
      'subject',
      'preheader',
    ]);
  });

  it('a button needs both its text and an https link', () => {
    expect(paths(templateForm.safeParse({ ...ok, ctaLabel: 'Book' }))).toEqual(['ctaHref']);
    expect(paths(templateForm.safeParse({ ...ok, ctaHref: 'https://exprovia.com' }))).toEqual(['ctaLabel']);
    for (const bad of ['http://exprovia.com', 'javascript:alert(1)', '/contact'])
      expect(paths(templateForm.safeParse({ ...ok, ctaLabel: 'Book', ctaHref: bad }))).toEqual(['ctaHref']);
    expect(
      paths(templateForm.safeParse({ ...ok, ctaLabel: 'Book', ctaHref: 'https://exprovia.com/#contact' })),
    ).toEqual([]);
  });

  it('nulls from the API become empty boxes', () => {
    const form = toTemplateForm({ ...ok, preheader: null, ctaLabel: null, ctaHref: null });
    expect(form).toMatchObject({ preheader: '', ctaLabel: '', ctaHref: '', name: 'Winter offer' });
  });
});
