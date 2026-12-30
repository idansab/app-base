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
