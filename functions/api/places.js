// GET /api/places: every approved place with the list columns, answered from Cloudflare's edge.
// The site falls back to asking Supabase directly when this fails (src/lib/placeList.js).
import { edgeCached } from '../../src/lib/edgeCache.js';
import { LIST_COLUMNS } from '../../src/lib/placeColumns.js';

const SUPABASE_URL = 'https://gsbbtrknnkdihdlojwbd.supabase.co';
const PAGE = 1000; // Supabase returns at most this many rows per request
const PAGES_AT_ONCE = 3;

async function loadAll(key) {
  const rows = [];
  for (let from = 0; ; from += PAGE * PAGES_AT_ONCE) {
    const pages = await Promise.all(
      Array.from({ length: PAGES_AT_ONCE }, async (_, i) => {
        const res = await fetch(
          `${SUPABASE_URL}/rest/v1/places?select=${LIST_COLUMNS}&status=eq.approved&order=id&offset=${from + i * PAGE}&limit=${PAGE}`,
          { headers: { apikey: key, Authorization: `Bearer ${key}` } }
        );
        if (!res.ok) throw new Error(`places ${res.status}`);
        return res.json();
      })
    );
    for (const page of pages) {
      rows.push(...page);
      if (page.length < PAGE) return rows.length ? JSON.stringify(rows) : null;
    }
  }
}

export async function onRequestGet({ env, waitUntil }) {
  const key = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY;
  const text = key
    ? await edgeCached({
        key: 'https://mayeshpo.top/__cache/places-v1',
        freshMs: 60_000,
        keepSeconds: 6 * 3600,
        load: () => loadAll(key),
        waitUntil,
      })
    : null;
  if (!text) return new Response('{"error":"unavailable"}', { status: 503, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  return new Response(text, {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=60, stale-while-revalidate=600',
      'X-Robots-Tag': 'noindex',
    },
  });
}
