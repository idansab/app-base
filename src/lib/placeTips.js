import { supabase } from '@/api/base44Client';

/** Approved community tips of a place, newest first. */
export async function fetchPlaceTips(placeId) {
  const { data, error } = await supabase
    .from('tips')
    .select('id, content, created_at')
    .eq('place_id', placeId)
    .eq('status', 'approved')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export const formatTipDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('he-IL', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
