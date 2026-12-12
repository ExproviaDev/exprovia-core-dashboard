// Rules from exprovia-core-backend src/validators/insight.validator.ts
import { z } from 'zod';
import { colorField } from './solution';

// same rule as the backend: a letter first, single hyphens, no hyphen at the end
const SLUG_RE = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const SLUG_MSG = 'Use lowercase letters, numbers and single hyphens, starting with a letter';
const slug = (max: number) =>
  z.string().trim().min(2, 'Needs at least 2 characters').max(max).regex(SLUG_RE, SLUG_MSG);
const text = (max: number) => z.string().trim().min(1, 'Fill this in').max(max, `At most ${max} characters`);

/** A Cloudinary picture: cover and body images */
export const CLOUDINARY_IMAGE_RE = /^https:\/\/res\.cloudinary\.com\/[^\s?#]+\.(webp|png|jpe?g|svg)$/i;

/** Links the website allows: #anchor, /path or https:// (no //host, no javascript:) */
export const HREF_RE = /^(#[A-Za-z][\w-]*|\/(?!\/)\S*|https:\/\/\S+)$/;

// ───────── Marks inside running text (bold, italic, links …) ─────────

const LINK_RE = /\[([^\]\n]*)\]\(([^)\n]*)\)/g;

/** The same check as the backend: no HTML, only safe links, every link closed */
export function inlineIssue(v: string): string | null {
  if (/<\/?[a-z!][^>]*>/i.test(v)) return 'HTML is not allowed. Use the buttons above the box.';
  for (const [, label, url] of v.matchAll(LINK_RE)) {
    if (!label?.trim()) return 'A link needs some text to click';
    if (!HREF_RE.test(url ?? ''))
      return `“${url}” is not a safe link. Use #anchor, /path or an https:// link`;
  }
  if (/\]\(/.test(v.replace(LINK_RE, ''))) return 'A link is not closed. Use the Link button.';
  return null;
}

/**
 * The marks running text may hold (Markdown, one line each; the website draws the same):
 *   ***words***  bold and italic      **words**  bold      *words*  italic
 *   ~~words~~    struck through        `words`    code      [words](/path | #anchor | https://…)  link
 * A mark needs words right inside it ("*word*", not "* word *"), so "2 * 3 * 4" stays plain text.
 */
export const INLINE_RE =
  /\*\*\*(?!\s)([^*\n]+?)(?<!\s)\*\*\*|\*\*(?!\s)([^*\n]+?)(?<!\s)\*\*|\*(?!\s)([^*\n]+?)(?<!\s)\*|~~(?!\s)([^~\n]+?)(?<!\s)~~|`([^`\n]+)`|\[([^\]\n]+)\]\(([^)\n]+)\)/g;

export type InlineKind = 'text' | 'bold' | 'italic' | 'boldItalic' | 'strike' | 'code';
/** "Read **this** [guide](/x)" → pieces to draw */
export type InlinePiece = { kind: InlineKind; text: string } | { kind: 'link'; text: string; href: string };
const KINDS: InlineKind[] = ['boldItalic', 'bold', 'italic', 'strike', 'code'];

export function inlinePieces(v: string): InlinePiece[] {
  const out: InlinePiece[] = [];
  let at = 0;
  for (const m of v.matchAll(INLINE_RE)) {
    if (m.index! > at) out.push({ kind: 'text', text: v.slice(at, m.index) });
    const i = KINDS.findIndex((_, k) => m[k + 1] !== undefined);
    out.push(i >= 0 ? { kind: KINDS[i]!, text: m[i + 1]! } : { kind: 'link', text: m[6]!, href: m[7]! });
    at = m.index! + m[0].length;
  }
  if (at < v.length) out.push({ kind: 'text', text: v.slice(at) });
  return out;
}

/** Does the text hold any mark? (then the editor shows a preview) */
export const hasInlineMarks = (v: string) => inlinePieces(v).some((p) => p.kind !== 'text');

/** Every word a reader reads, without the marks */
export const plainText = (v: string) =>
  inlinePieces(v)
    .map((p) => p.text)
    .join('');

// ───────── New article ─────────

export const newInsightForm = z.object({
  title: text(255),
  slug: slug(255),
  excerpt: text(5000),
  categoryId: z.string().uuid('Pick a category'),
});
export type NewInsightForm = z.infer<typeof newInsightForm>;

// ───────── Category drawer ─────────

export const categoryForm = z.object({
  label: text(100),
  tag: text(100),
  slug: slug(100),
  color: colorField,
});
export type CategoryForm = z.infer<typeof categoryForm>;
export const toCategoryBody = (v: CategoryForm) => ({ ...v, color: v.color.toUpperCase() || null });
