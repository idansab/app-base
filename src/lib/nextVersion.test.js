import { describe, expect, it } from 'vitest';
import { nextVersion } from './nextVersion';

describe('nextVersion', () => {
  it('counts each part up to 9, then moves to the next one', () => {
    expect(nextVersion('1.0.0')).toBe('1.0.1');
    expect(nextVersion('1.0.9')).toBe('1.1.0');
    expect(nextVersion('1.9.9')).toBe('2.0.0');
  });
});
