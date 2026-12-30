import { describe, expect, it, vi } from 'vitest';
import { edgeCached } from './edgeCache.js';

const fakeCache = () => {
  const store = new Map();
  return {
    store,
    match: async (req) => store.get(req.url)?.clone(),
    put: async (req, res) => void store.set(req.url, res),
  };
};
const base = { key: 'https://example.test/x', freshMs: 1000, keepSeconds: 60 };

describe('edgeCached', () => {
  it('loads once, then answers from the cache', async () => {
    const cache = fakeCache();
    const load = vi.fn(async () => '[1]');
    const waitUntil = vi.fn();
    expect(await edgeCached({ ...base, cache, load, waitUntil })).toBe('[1]');
    expect(await edgeCached({ ...base, cache, load, waitUntil })).toBe('[1]');
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('answers with the old copy and refreshes it in the background', async () => {
    const cache = fakeCache();
    cache.store.set(base.key, new Response('old', { headers: { 'X-Stored-At': '0' } }));
    const jobs = [];
    const o = { ...base, cache, load: async () => 'new', waitUntil: (p) => jobs.push(p) };
    expect(await edgeCached(o)).toBe('old');
    await Promise.all(jobs);
    expect(await edgeCached(o)).toBe('new');
  });

  it('keeps the old copy when the refresh fails', async () => {
    const cache = fakeCache();
    cache.store.set(base.key, new Response('old', { headers: { 'X-Stored-At': '0' } }));
    const jobs = [];
    const o = { ...base, cache, load: async () => { throw new Error('down'); }, waitUntil: (p) => jobs.push(p) };
    expect(await edgeCached(o)).toBe('old');
    await Promise.all(jobs);
    expect(await edgeCached(o)).toBe('old');
  });

  it('gives up waiting after maxWaitMs but still stores the answer', async () => {
    const cache = fakeCache();
    const jobs = [];
    const load = () => new Promise((resolve) => setTimeout(() => resolve('late'), 40));
    const o = { ...base, cache, load, waitUntil: (p) => jobs.push(p), maxWaitMs: 5 };
    expect(await edgeCached(o)).toBe(null);
    await Promise.all(jobs);
    expect(await edgeCached(o)).toBe('late');
  });

  it('works without any cache and returns null when loading fails', async () => {
    const waitUntil = () => {};
    expect(await edgeCached({ ...base, cache: undefined, load: async () => 'x', waitUntil })).toBe('x');
    expect(await edgeCached({ ...base, cache: undefined, load: async () => { throw new Error('down'); }, waitUntil })).toBe(null);
  });
});
