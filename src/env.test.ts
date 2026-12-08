import { describe, expect, it } from 'vitest';
import { parseEnv } from './env';

describe('parseEnv', () => {
  it('accepts a plain origin', () => {
    expect(parseEnv({ API_URL: 'http://localhost:4000' })).toEqual({ API_URL: 'http://localhost:4000' });
    expect(parseEnv({ API_URL: 'https://api.example.com' }).API_URL).toBe('https://api.example.com');
  });

  it('rejects a missing value, a path or a trailing slash', () => {
    expect(() => parseEnv({})).toThrow(/API_URL/);
    expect(() => parseEnv({ API_URL: 'not a url' })).toThrow(/API_URL/);
    expect(() => parseEnv({ API_URL: 'https://api.example.com/' })).toThrow(/origin only/);
    expect(() => parseEnv({ API_URL: 'https://api.example.com/api/v1' })).toThrow(/origin only/);
  });
});
