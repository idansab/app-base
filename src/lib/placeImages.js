import { LARGE_COPIES, SMALL_COPIES } from './photoSizes.js';

export const MAX_PLACE_IMAGES = 5;

/**
 * The gallery of a place: the new `images` list, falling back to the legacy single
 * `image_url` (which older rows / writers may still use). Never returns blanks.
 */
export function getPlaceImages(place) {
  if (!place) return [];
  const fromList = Array.isArray(place.images) ? place.images : [];
  const list = fromList.length > 0 ? fromList : Array.isArray(place.image_url) ? place.image_url : [place.image_url];
  return list.filter((url) => typeof url === 'string' && url.trim() !== '').slice(0, MAX_PLACE_IMAGES);
}

const UPLOADED = /\/storage\/v1\/object\/public\/place-images\/.*\/([^/]+)\.\w+$/;

/** A light version of a picture for cards and rows. Unknown addresses come back unchanged. */
export function cardImage(url) {
  if (!url) return url;
  if (url.startsWith('/placeholders/')) return url.replace('/placeholders/', '/placeholders/sm/');
  if (url.startsWith('https://thumb.wikimedia.org/')) return url.replace(/\/960px-/, '/500px-');
  const name = url.match(UPLOADED)?.[1];
  return name && SMALL_COPIES.has(name) ? `/photos/${name}-640.webp` : url;
}

/** The picture for a gallery: the same one, unless the original is far heavier than a screen needs. */
export function galleryImage(url) {
  const name = url?.match(UPLOADED)?.[1];
  return name && LARGE_COPIES.has(name) ? `/photos/${name}-1400.webp` : url;
}
