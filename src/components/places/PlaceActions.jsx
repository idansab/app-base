import React from 'react';
import { Heart, Navigation, Phone, Share2 } from 'lucide-react';
import { wazeUrl } from '@/lib/geo';
import { handleSharePlace } from '@/lib/sharePlace';
import { trackPlaceEvent } from '@/lib/trackPlace';

const SECONDARY = 'flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-2xl text-xs font-medium transition-colors';
const NEUTRAL = 'bg-secondary text-foreground hover:bg-accent';

/** The things a visitor came to do: navigate (large), then call, save and share. */
export default function PlaceActions({ place, isFavorite, onFavoriteToggle, className = '' }) {
  return (
    <div className={`space-y-2 ${className}`}>
      {place.lat && place.lng && (
        <a
          href={wazeUrl(place.lat, place.lng)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackPlaceEvent(place.id, 'navigate')}
          className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-green-700 px-4 text-lg font-bold text-white transition-colors hover:bg-green-800"
        >
          <Navigation size={20} aria-hidden="true" />
          ניווט ב-Waze
        </a>
      )}
      <div className="flex gap-2">
        {place.phone && (
          <a href={`tel:${place.phone}`} onClick={() => trackPlaceEvent(place.id, 'call')} className={`${SECONDARY} ${NEUTRAL}`}>
            <Phone size={20} aria-hidden="true" />
            התקשר
          </a>
        )}
        <button
          type="button"
          onClick={onFavoriteToggle}
          aria-pressed={!!isFavorite}
          className={`${SECONDARY} ${
            isFavorite
              ? 'bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-950/50 dark:text-red-300 dark:hover:bg-red-950'
              : NEUTRAL
          }`}
        >
          <Heart size={20} className={isFavorite ? 'fill-current' : ''} aria-hidden="true" />
          {isFavorite ? 'נשמר' : 'שמור'}
        </button>
        <button type="button" onClick={() => handleSharePlace(place)} className={`${SECONDARY} ${NEUTRAL}`}>
          <Share2 size={20} aria-hidden="true" />
          שתף
        </button>
      </div>
    </div>
  );
}
