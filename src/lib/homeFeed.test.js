import { describe, expect, it } from 'vitest';
import { MIN_ROW_SIZE, ROW_SIZE, dailyMix, homeRows } from './homeFeed';

const make = (n, extra = {}) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `מקום ${i}`, tags: ['מעיין'], image_url: 'https://x/y.jpg', ...extra }));

describe('dailyMix', () => {
  it('puts places with a real photo first', () => {
    const mixed = dailyMix([...make(5, { image_url: null }), ...make(5).map((p) => ({ ...p, id: `photo-${p.id}` }))], '2026-12-30');
    expect(mixed.slice(0, 5).every((p) => p.image_url)).toBe(true);
    expect(mixed).toHaveLength(10);
  });
  it('is stable within a day and changes on the next one', () => {
    const ids = (day) => dailyMix(make(30), day).map((p) => p.id).join();
    expect(ids('2026-12-30')).toBe(ids('2026-12-30'));
    expect(ids('2026-12-30')).not.toBe(ids('2026-12-31'));
  });
});

describe('homeRows', () => {
  it('keeps the given order and caps the row', () => {
    const [row] = homeRows(make(ROW_SIZE + 5));
    expect(row.slug).toBe('springs');
    expect(row.places.map((p) => p.id)).toEqual(make(ROW_SIZE).map((p) => p.id));
  });
  it('drops rows that are too short or have no real photos', () => {
    expect(homeRows(make(MIN_ROW_SIZE - 1))).toEqual([]);
    expect(homeRows(make(20, { image_url: null }))).toEqual([]);
  });
});
