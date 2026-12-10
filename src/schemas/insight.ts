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

// ───────── Bold and links inside running text ─────────

const LINK_RE = /\[([^\]\n]*)\]\(([^)\n]*)\)/g;

/** The same check as the backend: no HTML, only safe links, every link closed */
export function inlineIssue(v: string): string | null {
  if (/<\/?[a-z!][^>]*>/i.test(v)) return 'HTML is not allowed. Use the B and Link buttons.';
  for (const [, label, url] of v.matchAll(LINK_RE)) {
    if (!label?.trim()) return 'A link needs some text to click';
    if (!HREF_RE.test(url ?? ''))
      return `“${url}” is not a safe link. Use #anchor, /path or an https:// link`;
  }
  if (/\]\(/.test(v.replace(LINK_RE, ''))) return 'A link is not closed. Use the Link button.';
  return null;
}

/** "Read **this** [guide](/x)" → pieces to draw: plain text, bold, links */
export type InlinePiece =
  { kind: 'text' | 'bold'; text: string } | { kind: 'link'; text: string; href: string };
export function inlinePieces(v: string): InlinePiece[] {
  const out: InlinePiece[] = [];
  const re = /\*\*([^*\n]+)\*\*|\[([^\]\n]+)\]\(([^)\n]+)\)/g;
  let at = 0;
  for (const m of v.matchAll(re)) {
    if (m.index! > at) out.push({ kind: 'text', text: v.slice(at, m.index) });
    if (m[1] !== undefined) out.push({ kind: 'bold', text: m[1] });
    else out.push({ kind: 'link', text: m[2]!, href: m[3]! });
    at = m.index! + m[0].length;
  }
  if (at < v.length) out.push({ kind: 'text', text: v.slice(at) });
  return out;
}

/** Every word a reader reads, without the ** and [](…) marks */
export const plainText = (v: string) =>
  v.replace(/\[([^\]\n]*)\]\([^)\n]*\)/g, '$1').replace(/\*\*([^*\n]+)\*\*/g, '$1');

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
