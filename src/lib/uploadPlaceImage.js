import { supabase } from '@/api/base44Client';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const IMAGE_EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };

/** Returns an error message (Hebrew) or null. Mirrors the bucket limits enforced by Supabase. */
export function validateImageFile(file) {
  if (!file) return 'לא נבחר קובץ';
  if (!IMAGE_EXT[file.type]) return 'אפשר להעלות JPG, PNG, WEBP או GIF בלבד';
  if (file.size > MAX_IMAGE_BYTES) return 'התמונה גדולה מדי (מקסימום 5MB)';
  return null;
}

const MAX_SIDE = 1600;
const LIGHT_ENOUGH = 400 * 1024;

/** Phone photos weigh several MB: shrink them in the browser. The original is kept if that fails or does not help. */
export async function shrinkImage(file) {
  if (file.type === 'image/gif' || file.size <= LIGHT_ENOUGH || typeof createImageBitmap !== 'function') return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff'; // a transparent picture gets a white background, not a black one
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
    return blob && blob.size < file.size ? new File([blob], 'photo.jpg', { type: 'image/jpeg' }) : file;
  } catch {
    return file;
  }
}

/** Uploads to the public place-images bucket and returns the public URL. Throws on failure. */
export async function uploadPlaceImage(original) {
  const problem = validateImageFile(original);
  if (problem) throw new Error(problem);
  const file = await shrinkImage(original);

  // Uploads go to the signed-in user's own folder (enforced by the storage policy as well)
  const { data: { session } } = await supabase.auth.getSession();
  const uid = session?.user?.id;
  if (!uid) throw new Error('צריך להתחבר כדי להעלות תמונה');
  const path = `places/${uid}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${IMAGE_EXT[file.type]}`;
  const { error } = await supabase.storage.from('place-images').upload(path, file);
  if (error) throw error;
  return supabase.storage.from('place-images').getPublicUrl(path).data.publicUrl;
}
