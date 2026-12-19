/**
 * The service editor's tabs are described as data: a list of fields per tab.
 * One renderer (services/editor/FieldsEditor.tsx) draws every tab, and the two functions below turn
 * API data into form values and back. The form keeps the API's shape, so a server error such as
 * "items.2.cta.href" lands under the right input without any mapping.
 */

import type { SearchOption } from '@/lib/searchOptions';

type Values = Record<string, unknown>;
/** Show a field only when this is true; item = the values next to it, parent = the item one level up */
type ShowIf = (item: Values, parent?: Values) => boolean;

type Base = { name: string; label: string; hint?: string; showIf?: ShowIf; wide?: boolean };
export type FieldDef =
  | (Base & { kind: 'text' | 'textarea'; placeholder?: string; mono?: boolean; rows?: number })
  /** running text with format buttons and a preview (insights): bold, italic, struck, code and links */
  | (Base & { kind: 'inline'; rows?: number })
  | (Base & { kind: 'number'; placeholder?: string })
  /** a day, YYYY-MM-DD (the browser's date picker); '' = none */
  | (Base & { kind: 'date' })
  | (Base & {
      kind: 'select';
      options: readonly { value: string; label: string }[];
      optional?: boolean;
    })
  /** an optional choice from a long list, with a search box; '' = none, shown as `none` */
  | (Base & { kind: 'search'; options: readonly SearchOption[]; none: string })
  /** a Lucide icon picker (react-icons/lu name, e.g. LuShoppingCart); optional: '' = no icon */
  | (Base & { kind: 'icon'; optional?: boolean })
  /** not shown: the value goes back to the API as it came (e.g. an old iconUrl the editor no longer edits) */
  | (Base & { kind: 'keep' })
  /** a color picker and its #RRGGBB code (solutions); '' = Auto */
  | (Base & { kind: 'color' })
  | (Base & { kind: 'checkbox' })
  | (Base & { kind: 'tags'; max: number; placeholder?: string })
  /** one city picked from a search list (careers): { city, region, country } or null */
  | (Base & { kind: 'place'; placeholder?: string })
  /** countries picked from a search list (careers): two-letter codes */
  | (Base & { kind: 'countries'; placeholder?: string })
  /** { label, href } — both empty means "no link" */
  | (Base & { kind: 'link' })
  /** [first week, last week] — both empty means "ongoing" */
  | (Base & { kind: 'weeks' })
  /** a few fields sent as one object, e.g. labels { before, after }; all empty → null */
  | (Base & { kind: 'group'; fields: FieldDef[] })
  | (Base & {
      kind: 'list';
      /** "FAQ" → "Add FAQ", "FAQ 3" */
      item: string;
      fields: FieldDef[];
      max: number;
      /** what an empty list means on the website, when it does not hide the part */
      emptyText?: string;
      /** the API sends plain strings for these items (edited as { text }) */
      strings?: (parent: Values) => boolean;
    });

const str = (v: unknown) => (v === null || v === undefined ? '' : String(v));
/** Did the user type anything here? (a switch alone does not count) */
const filled = (v: unknown): boolean =>
  Array.isArray(v)
    ? v.length > 0
    : v !== null && typeof v === 'object'
      ? Object.values(v).some(filled)
      : typeof v === 'string' && v.trim() !== '';

/** API → form: null becomes '' (inputs cannot hold null), a missing link becomes two empty boxes */
export function fromApi(fields: FieldDef[], data: unknown): Values {
  const d = (data && typeof data === 'object' ? data : {}) as Values;
  const out: Values = {};
  for (const f of fields) {
    const v = d[f.name];
    switch (f.kind) {
      case 'checkbox':
        out[f.name] = !!v;
        break;
      case 'tags':
      case 'countries':
        out[f.name] = Array.isArray(v) ? v.map(String) : [];
        break;
      case 'place':
        out[f.name] = v ?? null;
        break;
      case 'link': {
        const l = (v ?? {}) as Values;
        out[f.name] = { label: str(l.label), href: str(l.href) };
        break;
      }
      case 'weeks':
        out[f.name] = Array.isArray(v) ? { start: str(v[0]), end: str(v[1]) } : { start: '', end: '' };
        break;
      case 'group':
        out[f.name] = fromApi(f.fields, v);
        break;
      case 'list':
        out[f.name] = (Array.isArray(v) ? v : []).map((x) =>
          typeof x === 'string' ? { ...fromApi(f.fields, {}), text: x } : fromApi(f.fields, x),
        );
        break;
      default:
        out[f.name] = str(v);
    }
  }
  return out;
}

/** An empty item for "Add …"; a select that must have a value starts on its first option, the one the browser shows */
export function emptyItem(fields: FieldDef[]) {
  const item = fromApi(fields, {});
  for (const f of fields)
    if (f.kind === 'select' && !f.optional && f.options[0]) item[f.name] = f.options[0].value;
  return item;
}

/**
 * Form → API body. Hidden fields are left out; '' stays '' (the backend saves an empty optional
 * field as null, and says "fill this in" for a required one); an empty link or week pair is null.
 */
export function toApi(fields: FieldDef[], form: Values, parent?: Values): Values {
  const out: Values = {};
  for (const f of fields) {
    if (f.showIf && !f.showIf(form, parent)) continue;
    const v = form[f.name];
    switch (f.kind) {
      case 'checkbox':
        out[f.name] = !!v;
        break;
      case 'tags':
      case 'countries':
        out[f.name] = Array.isArray(v) ? v : [];
        break;
      case 'place':
        out[f.name] = v ?? null;
        break;
      case 'number':
        out[f.name] = str(v).trim() === '' ? null : Number(v);
        break;
      case 'link': {
        const l = (v ?? {}) as Values;
        const label = str(l.label).trim();
        const href = str(l.href).trim();
        out[f.name] = label || href ? { label, href } : null;
        break;
      }
      case 'weeks': {
        const w = (v ?? {}) as Values;
        const start = str(w.start).trim();
        const end = str(w.end).trim();
        out[f.name] = start || end ? [Number(start || NaN), Number(end || NaN)] : null;
        break;
      }
      case 'group': {
        const g = toApi(f.fields, (v ?? {}) as Values, form);
        out[f.name] = Object.values(g).some(filled) ? g : null;
        break;
      }
      case 'list': {
        const items = Array.isArray(v) ? (v as Values[]) : [];
        const asStrings = f.strings?.(form) ?? false;
        out[f.name] = items.map((item) => (asStrings ? str(item.text) : toApi(f.fields, item, form)));
        break;
      }
      default:
        out[f.name] = str(v);
    }
  }
  return out;
}
