import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cardImage, galleryImage } from './placeImages.js';
import { LARGE_COPIES, SMALL_COPIES } from './photoSizes.js';
import { PLACEHOLDER_KINDS, PLACEHOLDER_VARIANTS } from './placeholders.js';

const uploaded = (name) => `https://x.supabase.co/storage/v1/object/public/place-images/places/u/${name}.jpg`;

describe('light pictures', () => {
  it('every light copy it points to exists', () => {
    for (const name of SMALL_COPIES) expect(existsSync(`public${cardImage(uploaded(name))}`)).toBe(true);
    for (const name of LARGE_COPIES) expect(existsSync(`public${galleryImage(uploaded(name))}`)).toBe(true);
    for (const kind of PLACEHOLDER_KINDS)
      for (let i = 1; i <= PLACEHOLDER_VARIANTS[kind]; i++)
        expect(existsSync(`public${cardImage(`/placeholders/${kind}${i > 1 ? `-${i}` : ''}.jpg`)}`)).toBe(true);
  });

  it('asks Wikimedia for a card-sized picture', () => {
    expect(cardImage('https://thumb.wikimedia.org/a/b/A.jpg/960px-A.jpg')).toBe('https://thumb.wikimedia.org/a/b/A.jpg/500px-A.jpg');
  });

  it('leaves other pictures alone', () => {
    for (const url of [uploaded('new-upload'), 'https://images.unsplash.com/x?w=800', null, undefined]) {
      expect(cardImage(url)).toBe(url);
      expect(galleryImage(url)).toBe(url);
    }
  });
});
