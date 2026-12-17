import { describe, expect, it } from 'vitest';
import { canSee, NAV, safeNext } from './nav';

describe('safeNext', () => {
  it('keeps a path on this site', () => {
    expect(safeNext('/users')).toBe('/users');
    expect(safeNext('/services/edit?id=1')).toBe('/services/edit?id=1');
  });

  it('sends anything else home', () => {
    expect(safeNext(null)).toBe('/');
    expect(safeNext('')).toBe('/');
    expect(safeNext('//evil.com')).toBe('/');
    expect(safeNext('/\\evil.com')).toBe('/');
    expect(safeNext('https://evil.com')).toBe('/');
    expect(safeNext('javascript:alert(1)')).toBe('/');
  });

  it('is not fooled by characters the URL parser strips or rewrites', () => {
    expect(safeNext('/\t/evil.com')).toBe('/');
    expect(safeNext('/\n/evil.com')).toBe('/');
    expect(safeNext('/\r\n/evil.com')).toBe('/');
    expect(safeNext('/\\\\evil.com')).toBe('/');
    expect(safeNext('/%5Cevil.com')).toBe('/%5Cevil.com'); // encoded: stays a path here
  });

  it('keeps the hash', () => {
    expect(safeNext('/leads?page=2#top')).toBe('/leads?page=2#top');
  });
});

describe('canSee', () => {
  it('super admin sees everything, others only their roles', () => {
    expect(canSee('SUPER_ADMIN', [])).toBe(true);
    expect(canSee('CONTENT_WRITER', [])).toBe(false);
    expect(canSee('CONTENT_WRITER', ['CONTENT_WRITER'])).toBe(true);
    expect(canSee('LEAD_MANAGER', ['CONTENT_WRITER'])).toBe(false);
  });
});

describe('reviews in the sidebar', () => {
  it('content writers and super admins see Reviews, lead managers do not', () => {
    const reviews = NAV.find((n) => n.href === '/reviews')!;
    expect(reviews.label).toBe('Reviews');
    expect(canSee('CONTENT_WRITER', reviews.roles)).toBe(true);
    expect(canSee('SUPER_ADMIN', reviews.roles)).toBe(true);
    expect(canSee('LEAD_MANAGER', reviews.roles)).toBe(false);
  });
});

describe('HR', () => {
  const visible = (role: Parameters<typeof canSee>[0]) =>
    NAV.filter((n) => canSee(role, n.roles)).map((n) => n.href);

  it('sees only Careers; the super admin sees it too; writers and lead managers do not', () => {
    expect(visible('HR')).toEqual(['/careers']);
    expect(visible('SUPER_ADMIN')).toContain('/careers');
    expect(visible('CONTENT_WRITER')).not.toContain('/careers');
    expect(visible('LEAD_MANAGER')).not.toContain('/careers');
  });
});
