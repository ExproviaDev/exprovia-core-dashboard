import { describe, expect, it } from 'vitest';
import { readParams, toQuery } from './listParams';

const read = (qs: string, filters?: string[]) => readParams(new URLSearchParams(qs), filters);

describe('readParams', () => {
  it('uses defaults for an empty URL', () => {
    expect(read('')).toEqual({ page: 1, limit: 20, q: undefined, sortBy: undefined, sortOrder: 'desc' });
  });

  it('reads good values', () => {
    expect(read('page=3&limit=50&q=  writ &sortBy=name&sortOrder=asc')).toMatchObject({
      page: 3,
      limit: 50,
      q: 'writ',
      sortBy: 'name',
      sortOrder: 'asc',
    });
  });

  it('falls back on bad values instead of failing', () => {
    expect(read('page=abc&limit=500&q=a&sortOrder=up')).toMatchObject({
      page: 1,
      limit: 20,
      q: undefined,
      sortOrder: 'desc',
    });
    expect(read('page=0').page).toBe(1);
    expect(read('page=99999').page).toBe(1);
  });

  it('passes only the listed filters through', () => {
    expect(read('status=NEW&other=x', ['status'])).toMatchObject({ status: 'NEW' });
    expect(read('status=NEW&other=x', ['status'])).not.toHaveProperty('other');
  });
});

describe('toQuery', () => {
  it('drops empty values', () => {
    expect(toQuery({ page: 2, q: undefined, sortBy: '', sortOrder: 'asc' })).toBe('?page=2&sortOrder=asc');
  });
});
