import { describe, expect, it } from 'vitest';
import { acceptNotice, isNoticeAccepted, isNoticePath } from './launchNotice';

const memoryStore = () => {
  const data = new Map();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
};

describe('launch notice', () => {
  it('is shown until it is approved, then never again', () => {
    const store = memoryStore();
    expect(isNoticeAccepted(store)).toBe(false);
    acceptNotice(store);
    expect(isNoticeAccepted(store)).toBe(true);
  });

  it('does not crash when the browser blocks storage', () => {
    const blocked = {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('blocked'); },
    };
    expect(isNoticeAccepted(blocked)).toBe(false);
    expect(() => acceptNotice(blocked)).not.toThrow();
  });

  it('stays off the legal, sign-in and admin pages', () => {
    for (const p of ['/', '/place/5', '/city/haifa', '/discover']) expect(isNoticePath(p)).toBe(true);
    for (const p of ['/terms', '/privacy', '/accessibility', '/cookies', '/login', '/admin']) expect(isNoticePath(p)).toBe(false);
  });
});
