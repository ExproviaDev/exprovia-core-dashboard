import { describe, expect, it } from 'vitest';
import { move, optionLabel, readType } from './order';

describe('move', () => {
  it('moves one item up or down', () => {
    expect(move(['a', 'b', 'c'], 2, 1)).toEqual(['a', 'c', 'b']);
    expect(move(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c']);
  });

  it('leaves the list as it is for a move past either end', () => {
    expect(move(['a', 'b'], 0, -1)).toEqual(['a', 'b']);
    expect(move(['a', 'b'], 1, 2)).toEqual(['a', 'b']);
  });
});

describe('readType and optionLabel', () => {
  it('falls back to services for a wrong ?entityType=', () => {
    expect(readType('LOCATION')).toBe('LOCATION');
    expect(readType('SERVICE_CATEGORY')).toBe('SERVICE_CATEGORY');
    expect(readType('PAGE')).toBe('SERVICE');
    expect(readType(null)).toBe('SERVICE');
  });

  it('reads a main service by its name', () => {
    expect(optionLabel({ id: '1', name: 'AI Agents', slug: 'ai-agents' })).toEqual({
      title: 'AI Agents',
      slug: 'ai-agents',
    });
  });

  it('reads a city page the same way as a service', () => {
    expect(optionLabel({ id: '1', localizedTitle: 'Cloud in Dhaka', fullSlug: 'cloud-dhaka' })).toEqual({
      title: 'Cloud in Dhaka',
      slug: 'cloud-dhaka',
    });
  });
});
