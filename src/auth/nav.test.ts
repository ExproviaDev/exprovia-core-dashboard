import { describe, expect, it } from 'vitest';
import { canSee, safeNext } from './nav';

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
});

describe('canSee', () => {
  it('super admin sees everything, others only their roles', () => {
    expect(canSee('SUPER_ADMIN', [])).toBe(true);
    expect(canSee('CONTENT_WRITER', [])).toBe(false);
    expect(canSee('CONTENT_WRITER', ['CONTENT_WRITER'])).toBe(true);
    expect(canSee('LEAD_MANAGER', ['CONTENT_WRITER'])).toBe(false);
  });
});
