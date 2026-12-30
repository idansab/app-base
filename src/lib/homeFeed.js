// What the home page shows before the visitor searched or filtered anything.
import { getLanding, landingMatches } from './landings.js';
import { getPlaceImages } from './placeImages.js';

// Only topics where many places have a real photo: a row of identical illustrations helps nobody.
const ROW_SLUGS = ['springs', 'viewpoints', 'beaches', 'historic-sites'];
export const HOME_TOPICS = ROW_SLUGS.map((slug) => getLanding('category', slug));
export const ROW_SIZE = 10;
export const MIN_ROW_SIZE = 4;

// FNV-1a with a final scramble; without it another day would only shift all keys and keep the order
const hash = (text) => {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
};

/** Places with a real photo first, in an order that changes once a day (the alphabet is no recommendation). */
export function dailyMix(places, day) {
  return places
    .map((place) => ({ place, photo: getPlaceImages(place).length > 0 ? 0 : 1, key: hash(`${place.id}|${day}`) }))
    .sort((a, b) => a.photo - b.photo || a.key - b.key)
    .map((x) => x.place);
}

/** `ordered` is already sorted (by distance or by dailyMix); rows keep that order. */
export function homeRows(ordered) {
  return HOME_TOPICS.map((landing) => {
    return {
      slug: landing.slug,
      title: landing.name,
      places: ordered.filter((p) => getPlaceImages(p).length > 0 && landingMatches(landing, p)).slice(0, ROW_SIZE),
    };
  }).filter((row) => row.places.length >= MIN_ROW_SIZE);
}
