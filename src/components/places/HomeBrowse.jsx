import React from 'react';
import { Link } from 'react-router-dom';
import { formatDistance } from '@/lib/geo';
import { getPlaceImages } from '@/lib/placeImages';

const STRIP = 'flex gap-3 overflow-x-auto px-4 pb-2 snap-x scroll-px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden';

/** One horizontal strip of places with real photos. */
export function PlaceRow({ row, distanceOf, onSelect }) {
  return (
    <section aria-label={row.title} className="mx-auto max-w-6xl">
      <div className="mb-1 flex items-center justify-between px-4">
        <h2 className="text-xl font-bold text-foreground">{row.title}</h2>
        <Link to={`/category/${row.slug}`} className="py-3 text-sm font-medium text-primary hover:underline">
          לכל הרשימה ←
        </Link>
      </div>
      <ul className={STRIP}>
        {row.places.map((place) => {
          const distance = distanceOf(place);
          return (
            <li key={place.id} className="w-52 shrink-0 snap-start">
              {/* a real link for crawlers and new tabs; a plain click opens the sheet */}
              <a
                href={`/place/${place.id}`}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                  e.preventDefault();
                  onSelect(place);
                }}
                className="block"
              >
                <img src={getPlaceImages(place)[0]} alt="" loading="lazy" className="h-36 w-full rounded-2xl bg-muted object-cover" />
                <span className="mt-2 line-clamp-1 font-semibold text-foreground">{place.name}</span>
                <span className="line-clamp-1 text-sm text-muted-foreground">
                  {[distance != null && formatDistance(distance), place.city].filter(Boolean).join(' · ')}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
