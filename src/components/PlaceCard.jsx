import React, { useState } from 'react';
import { Heart, MapPin, Star } from 'lucide-react';
import { formatDistance } from '@/lib/geo';
import { OpenBadge, KosherBadge } from '@/components/places/PlaceBadges';
import { cardImage, getPlaceImages } from '@/lib/placeImages';
import { placeholderFor } from '@/lib/placeholders';
import PlaceAmenities from '@/components/places/PlaceAmenities';

const CATEGORY_MAP = {
  'coffee_food': 'אוכל',
  'trips': 'טבע וטיולים',
  'cafe': 'אוכל',
  'hiking': 'טבע וטיולים',
  'view': 'טבע וטיולים',
  'beach': 'טבע וטיולים',
  'family': 'טבע וטיולים',
  'food': 'אוכל',
  'carts': 'עגלות קפה ופוד טראקים',
  'nature': 'טבע וטיולים',
  'nightlife': 'חיי לילה',
  'shopping': 'קניות ושווקים',
  'culture': 'תרבות',
  'attractions': 'אטרקציות',
};

export default function PlaceCard({
  place,
  distance,
  isFavorite,
  onFavoriteToggle,
  onClick,
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const [lightFailed, setLightFailed] = useState(false);
  const photo = getPlaceImages(place)[0];
  const picture = photo || placeholderFor(place);
  const categoryLabel = CATEGORY_MAP[place.category] || place.category;

  return (
    <div
      onClick={onClick}
      className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-border/70 bg-card transition-shadow hover:shadow-lg"
    >
      {/* Image */}
      <div className="relative h-48 bg-gradient-to-br from-muted to-muted overflow-hidden">
        {!imageFailed && picture && (
          <img
            src={lightFailed ? picture : cardImage(picture)}
            alt={place.name}
            loading="lazy"
            onError={() => (lightFailed || cardImage(picture) === picture ? setImageFailed(true) : setLightFailed(true))}
            className="w-full h-full object-cover"
          />
        )}

        {!photo && !imageFailed && (
          <span className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white">
            להמחשה בלבד
          </span>
        )}

        {/* Favorite Button - Top Left */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onFavoriteToggle();
          }}
          className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-full bg-card/95 shadow-sm transition-colors hover:bg-secondary"
          aria-label={isFavorite ? 'הסר מהמועדפים' : 'הוסף למועדפים'}
          title={isFavorite ? 'הסר מהמועדפים' : 'הוסף למועדפים'}
        >
          <Heart
            size={20}
            className={isFavorite ? 'fill-red-600 text-red-600' : 'text-muted-foreground'}
          />
        </button>

        {/* Status badges - bottom of the image (only when the data is known) */}
        <div className="absolute bottom-3 right-3 flex flex-wrap gap-1.5 justify-start">
          <OpenBadge place={place} />
          <KosherBadge place={place} />
        </div>

        {/* Category Tag - Top Right */}
        <div className="absolute top-3 left-3 rounded-full bg-card/95 px-3 py-1 text-xs font-medium text-foreground shadow-sm">
          {categoryLabel}
        </div>
      </div>

      {/* Content */}
      <div className="p-4 flex-1 flex flex-col">
        <h3 className="mb-1 text-right text-lg font-bold leading-snug">
          {/* Real link so crawlers can follow it; a plain click still goes to the card's onClick. */}
          <a
            href={`/place/${place.id}`}
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) e.preventDefault();
              else e.stopPropagation();
            }}
          >
            {place.name}
          </a>
        </h3>

        {(place.rating || distance != null) && (
          <div className="mb-2 flex items-center gap-3 text-sm font-medium text-foreground">
            {distance != null && (
              <span className="inline-flex items-center gap-1">
                <MapPin size={15} className="text-primary" aria-hidden="true" />
                {formatDistance(distance)}
              </span>
            )}
            {place.rating && (
              <span className="inline-flex items-center gap-1">
                <Star size={15} className="fill-amber-400 text-amber-400" aria-hidden="true" />
                {place.rating.toFixed(1)}
              </span>
            )}
          </div>
        )}

        <p className="text-sm text-muted-foreground text-right mb-auto line-clamp-2">
          {place.short_description || place.description}
        </p>
        <PlaceAmenities place={place} compact className="mt-3" />
      </div>
    </div>
  );
}
