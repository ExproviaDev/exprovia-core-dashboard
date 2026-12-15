import { describe, expect, it } from 'vitest';
import { categoryOverview, overviewFields, overviewFormPath } from './categoryOverview';
import { fromApi, toApi } from './serviceFields';

const paths = (r: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) =>
  r.success ? [] : r.error!.issues.map((i) => i.path.join('.'));

const ok = {
  title: 'AI agents and automation',
  accent: 'for real work',
  intro: ['We build AI agents.', 'We start with one process.'],
  fit: ['Your team answers the same questions every day'],
  benefits: [{ title: 'Faster responses', text: 'Answers in seconds.' }],
  steps: [{ title: 'Map the process', text: 'We map one process end to end.' }],
};

describe('category Overview', () => {
  it('accepts a full one, and an empty one (no Overview)', () => {
    expect(paths(categoryOverview.safeParse(ok))).toEqual([]);
    expect(categoryOverview.parse({ title: '', accent: '' })).toEqual({
      title: null,
      accent: null,
      intro: [],
      fit: [],
      benefits: [],
      steps: [],
    });
  });

  it('needs a title when anything else is filled', () => {
    expect(paths(categoryOverview.safeParse({ ...ok, title: '' }))).toEqual(['title']);
    expect(paths(categoryOverview.safeParse({ fit: ['A point'] }))).toEqual(['title']);
  });

  it('refuses empty items, too long ones and too many', () => {
    expect(
      paths(
        categoryOverview.safeParse({
          ...ok,
          intro: [''],
          fit: ['x'.repeat(256)],
          benefits: [{ title: 'No text', text: '' }],
          steps: Array.from({ length: 9 }, () => ({ title: 'S', text: 'T' })),
        }),
      ),
    ).toEqual(['intro.0', 'fit.0', 'benefits.0.text', 'steps']);
  });

  it('the form gives back what the API sent (paragraphs and points as plain strings)', () => {
    const form = fromApi(overviewFields, ok);
    expect(form.intro).toEqual([{ text: 'We build AI agents.' }, { text: 'We start with one process.' }]);
    expect(toApi(overviewFields, form)).toEqual(ok);
    expect(toApi(overviewFields, fromApi(overviewFields, null))).toMatchObject({ title: '', intro: [] });
  });

  it('an error on a paragraph or point lands on its text box', () => {
    expect(overviewFormPath('intro.2')).toBe('intro.2.text');
    expect(overviewFormPath('fit.0')).toBe('fit.0.text');
    expect(overviewFormPath('benefits.1.title')).toBe('benefits.1.title');
    expect(overviewFormPath('title')).toBe('title');
  });
});
