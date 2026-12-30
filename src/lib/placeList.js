import { supabase } from '@/api/base44Client';
import { PAGE_SIZE, fetchAllRows } from '@/lib/fetchAllRows';
import { LIST_COLUMNS } from '@/lib/placeColumns';

let last = []; // kept while the site is open, so coming back to the home page is immediate

export const lastPlaceList = () => last;

/** Every approved place with the list columns: from the edge copy, or straight from the database without it. */
export async function fetchPlaceList() {
  let rows = null;
  try {
    const res = await fetch('/api/places');
    if (res.ok && (res.headers.get('content-type') || '').includes('json')) rows = await res.json();
  } catch {
    // offline or no such address (local development): the database is asked below
  }
  if (!Array.isArray(rows) || rows.length === 0) {
    rows = await fetchAllRows(
      () => supabase.from('places').select(LIST_COLUMNS).eq('status', 'approved').order('id'),
      PAGE_SIZE,
      3
    );
  }
  last = rows;
  return rows;
}

/** The whole record of one place, for its details; null when it is no longer public. */
export async function fetchFullPlace(id) {
  const { data, error } = await supabase.from('places').select('*').eq('id', id).eq('status', 'approved').maybeSingle();
  if (error) throw error;
  return data;
}

const IDS_PER_REQUEST = 100; // the ids travel in the address, which must not get too long

/** The list columns of just these places: the ones already loaded are reused, the rest are asked for. */
export async function fetchPlacesByIds(ids) {
  const wanted = new Set(ids);
  const known = last.filter((p) => wanted.has(p.id));
  known.forEach((p) => wanted.delete(p.id));
  const missing = [...wanted];
  const requests = [];
  for (let i = 0; i < missing.length; i += IDS_PER_REQUEST) {
    requests.push(supabase.from('places').select(LIST_COLUMNS).in('id', missing.slice(i, i + IDS_PER_REQUEST)).eq('status', 'approved'));
  }
  const results = await Promise.all(requests);
  for (const { error } of results) if (error) throw error;
  return [...known, ...results.flatMap(({ data }) => data || [])];
}
