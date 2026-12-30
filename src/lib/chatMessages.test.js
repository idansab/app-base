import { describe, it, expect } from 'vitest';
import { dropExpired, mergeMessages } from './chatMessages';

const msg = (id, second, extra = {}) => ({ id, created_at: `2026-01-01T10:00:0${second}Z`, ...extra });

describe('mergeMessages', () => {
  it('adds new messages in the order they were written', () => {
    expect(mergeMessages([msg('b', 2)], [msg('c', 3), msg('a', 1)]).map((m) => m.id)).toEqual(['a', 'b', 'c']);
  });

  it('shows a message once when it arrives both from sending and from the live channel', () => {
    expect(mergeMessages([msg('a', 1)], [msg('a', 1)])).toHaveLength(1);
  });
});

describe('dropExpired', () => {
  const now = Date.parse('2026-01-01T10:05:00Z');
  it('removes only messages whose time is up', () => {
    const list = [msg('old', 1, { expires_at: '2026-01-01T10:04:59Z' }), msg('live', 2, { expires_at: '2026-01-01T10:06:00Z' })];
    expect(dropExpired(list, now).map((m) => m.id)).toEqual(['live']);
  });

  it('returns the same list when nothing expired, so the page is not redrawn', () => {
    const list = [msg('live', 2, { expires_at: '2026-01-01T10:06:00Z' })];
    expect(dropExpired(list, now)).toBe(list);
  });
});
