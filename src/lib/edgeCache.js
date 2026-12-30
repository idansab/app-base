// Stale-while-revalidate on Cloudflare's edge, for the Pages Functions. Visitors get the last known
// answer at once and the database is asked again in the background, so nobody waits for it.

/**
 * @param {object} o
 * @param {string} o.key        address the answer is stored under
 * @param {number} o.freshMs    younger than this: served without asking again
 * @param {number} o.keepSeconds how long an answer may be served at all
 * @param {() => Promise<string|null>} o.load  resolves to the text to store, or null when it failed
 * @param {(p: Promise) => void} o.waitUntil
 * @param {number} [o.maxWaitMs] with nothing stored yet, give up waiting after this (resolves to null)
 */
export async function edgeCached({ key, freshMs, keepSeconds, load, waitUntil, maxWaitMs, cache = globalThis.caches?.default }) {
  const request = new Request(key);
  const refresh = async () => {
    const text = await load();
    if (text != null) {
      await cache?.put(
        request,
        new Response(text, {
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': `public, max-age=${keepSeconds}`,
            'X-Stored-At': String(Date.now()),
          },
        })
      ).catch(() => {}); // a full or missing cache must not lose the answer
    }
    return text;
  };

  const hit = await cache?.match(request).catch(() => null);
  if (hit) {
    if (Date.now() - Number(hit.headers.get('X-Stored-At')) > freshMs) waitUntil(refresh().catch(() => null));
    return hit.text();
  }

  const pending = refresh().catch(() => null);
  waitUntil(pending);
  if (maxWaitMs == null) return pending;
  return Promise.race([pending, new Promise((resolve) => setTimeout(() => resolve(null), maxWaitMs))]);
}
