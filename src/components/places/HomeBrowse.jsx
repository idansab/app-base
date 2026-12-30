import React from 'react';
import { ArrowRight } from 'lucide-react';
import ScrollStrip from '@/components/common/ScrollStrip';
import { formatDistance } from '@/lib/geo';
import { HOME_TOPICS } from '@/lib/homeFeed';
import { cardImage, getPlaceImages } from '@/lib/placeImages';

// real links for crawlers and new tabs; a plain click stays on the home page
const stayHere = (action) => (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  action();
};

const STRIP = 'flex gap-3 px-4 pb-2 snap-x scroll-px-4';

const showOriginal = ({ currentTarget: img }, url) => {
  if (img.src !== url) img.src = url;
};

/** One horizontal strip of places with real photos. */
export function PlaceRow({ row, distanceOf, onSelect, onShowAll, eager = false }) {
  return (
    <section aria-label={row.title} className="mx-auto max-w-6xl">
      <div className="mb-1 flex items-center justify-between px-4">
        <h2 className="text-xl font-bold text-foreground">{row.title}</h2>
        <a
          href={`/category/${row.slug}`}
          onClick={stayHere(() => onShowAll(row.slug))}
          aria-label={`לכל הרשימה: ${row.title}`}
          className="py-3 text-sm font-medium text-primary hover:underline"
        >
          לכל הרשימה ←
        </a>
      </div>
      <ScrollStrip as="ul" className={STRIP}>
        {row.places.map((place) => {
          const distance = distanceOf(place);
          return (
            <li key={place.id} className="w-52 shrink-0 snap-start">
              <a
                href={`/place/${place.id}`}
                onClick={stayHere(() => onSelect(place))}
                className="block"
              >
                <img src={cardImage(getPlaceImages(place)[0])} alt="" loading={eager ? 'eager' : 'lazy'} onError={(e) => showOriginal(e, getPlaceImages(place)[0])} className="h-36 w-full rounded-2xl bg-muted object-cover" />
                <span className="mt-2 line-clamp-1 font-semibold text-foreground">{place.name}</span>
                <span className="line-clamp-1 text-sm text-muted-foreground">
                  {[distance != null && formatDistance(distance), place.city].filter(Boolean).join(' · ')}
                </span>
              </a>
            </li>
          );
        })}
      </ScrollStrip>
    </section>
  );
}

/** Grey shapes in the places the rows will take, so nothing jumps when they arrive. */
export function RowsSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-8" aria-hidden="true">
      {[0, 1].map((row) => (
        <div key={row} className="px-4">
          <div className="mb-3 h-7 w-32 rounded-lg bg-secondary" />
          <div className="flex gap-3 overflow-hidden">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="h-36 w-52 shrink-0 rounded-2xl bg-secondary motion-safe:animate-pulse" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Top of a topic list opened from a row: the way back, the title, and the other topics.
 * It sticks right under the site header; the offset is in rem because the header grows and shrinks with the text size setting.
 */
export function TopicHeader({ topic, onBack, onSwitch }) {
  return (
    <div className="sticky top-[3.75rem] z-20 border-b border-border bg-background">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2">
        <button
          type="button"
          onClick={onBack}
          className="flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
        >
          <ArrowRight size={18} aria-hidden="true" />
          חזרה
        </button>
        <h1 className="text-xl font-bold text-foreground">{topic.name}</h1>
      </div>
      <nav aria-label="נושאים" className="mx-auto max-w-6xl">
        <ScrollStrip className={STRIP}>
        {HOME_TOPICS.map((t) => (
          <a
            key={t.slug}
            href={`/category/${t.slug}`}
            onClick={stayHere(() => onSwitch(t.slug))}
            aria-current={t.slug === topic.slug ? 'page' : undefined}
            className={`inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-medium transition-colors ${
              t.slug === topic.slug ? 'bg-primary text-white dark:bg-green-700' : 'bg-secondary text-foreground hover:bg-secondary/80'
            }`}
          >
            {t.name}
          </a>
        ))}
        </ScrollStrip>
      </nav>
    </div>
  );
}
