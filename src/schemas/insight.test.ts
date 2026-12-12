import { describe, expect, it } from 'vitest';
import {
  categoryForm,
  inlineIssue,
  hasInlineMarks,
  inlinePieces,
  newInsightForm,
  plainText,
  toCategoryBody,
} from './insight';

describe('inlineIssue (the same rule as the backend)', () => {
  it('allows bold and safe links', () => {
    expect(
      inlineIssue('Read **this** [guide](/insights) or [FAQ](#faq) or [docs](https://x.example)'),
    ).toBeNull();
  });

  it('rejects HTML, unsafe links, empty link text and an open link', () => {
    expect(inlineIssue('Hi <script>x</script>')).toMatch(/HTML/);
    expect(inlineIssue('[x](javascript:alert(1))')).toMatch(/not a safe link/);
    expect(inlineIssue('[x](//evil.example)')).toMatch(/not a safe link/);
    expect(inlineIssue('[](/x)')).toMatch(/needs some text/);
    expect(inlineIssue('[x](/a b)')).not.toBeNull();
  });
});

describe('inlinePieces (the preview)', () => {
  it('splits text into plain, bold and link pieces', () => {
    expect(inlinePieces('A **b** [c](/d) e')).toEqual([
      { kind: 'text', text: 'A ' },
      { kind: 'bold', text: 'b' },
      { kind: 'text', text: ' ' },
      { kind: 'link', text: 'c', href: '/d' },
      { kind: 'text', text: ' e' },
    ]);
  });

  it('plainText drops the marks', () => {
    expect(plainText('A **b** [c](/d)')).toBe('A b c');
    expect(plainText('***x*** *y* ~~z~~ `w`')).toBe('x y z w');
  });

  it('reads every mark: bold, italic, both, struck, code', () => {
    expect(inlinePieces('***a*** **b** *c* ~~d~~ `e`').filter((p) => p.kind !== 'text')).toEqual([
      { kind: 'boldItalic', text: 'a' },
      { kind: 'bold', text: 'b' },
      { kind: 'italic', text: 'c' },
      { kind: 'strike', text: 'd' },
      { kind: 'code', text: 'e' },
    ]);
  });

  it('a lone star or a mark with spaces inside stays plain text', () => {
    for (const v of ['2 * 3 * 4', '* not italic *', 'a ** b ** c', 'price: 5*', '~~ x ~~'])
      expect(inlinePieces(v)).toEqual([{ kind: 'text', text: v }]);
    expect(hasInlineMarks('plain')).toBe(false);
    expect(hasInlineMarks('an *idea*')).toBe(true);
  });
});

describe('forms', () => {
  it('a new article needs a lowercase slug and a category', () => {
    const ok = {
      title: 'T',
      slug: 'my-post',
      excerpt: 'E',
      categoryId: '00000000-0000-4000-8000-000000000000',
    };
    expect(newInsightForm.safeParse(ok).success).toBe(true);
    expect(newInsightForm.safeParse({ ...ok, slug: 'My Post' }).success).toBe(false);
    expect(newInsightForm.safeParse({ ...ok, categoryId: '' }).success).toBe(false);
  });

  it('a slug the public site would reject (double or trailing hyphen) is refused here too', () => {
    const ok = {
      title: 'T',
      slug: 'my-post-2',
      excerpt: 'E',
      categoryId: '00000000-0000-4000-8000-000000000000',
    };
    expect(newInsightForm.safeParse(ok).success).toBe(true);
    for (const slug of ['my--post', 'my-post-', '-my-post'])
      expect(newInsightForm.safeParse({ ...ok, slug }).success, slug).toBe(false);
  });

  it('a category colour: empty = null, a code is saved in capitals', () => {
    const v = categoryForm.parse({ label: 'AI', tag: 'AI', slug: 'ai', color: '#0b8f6e' });
    expect(toCategoryBody(v).color).toBe('#0B8F6E');
    expect(toCategoryBody({ ...v, color: '' }).color).toBeNull();
    expect(categoryForm.safeParse({ ...v, color: 'purple' }).success).toBe(false);
  });
});
