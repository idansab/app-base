import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Sparkles, RefreshCw, Heart, MapPin } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { haversineKm, formatDistance } from '@/lib/geo';
import HoursNotice from '@/components/places/HoursNotice';
import useUserLocation from '@/hooks/useUserLocation';
import { supabase } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { fetchFullPlace, fetchPlaceList, lastPlaceList } from '@/lib/placeList';
import { trackPlaceEvent } from '@/lib/trackPlace';
import { loadSearchArea, placesInArea } from '@/lib/searchArea';

export default function Surprise() {
  const [place, setPlace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [outsideArea, setOutsideArea] = useState(false);
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id;
  const { location: userLocation } = useUserLocation({ auto: true });

  const drawNumber = useRef(0); // only the newest draw may change the page
  const distance = place && userLocation ? haversineKm(userLocation.lat, userLocation.lng, place.lat, place.lng) : null;

  const loadSurprise = async () => {
    const draw = ++drawNumber.current;
    const isCurrent = () => draw === drawNumber.current;
    try {
      setDrawing(true);
      const known = lastPlaceList();
      const places = known.length > 0 ? known : await fetchPlaceList();
      if (!isCurrent()) return;

      // only inside the area chosen on the home page (or 50 km around the visitor); the whole country when neither is known
      const area = loadSearchArea() || (userLocation ? { lat: userLocation.lat, lng: userLocation.lng, km: 50 } : null);
      const candidates = placesInArea(places, area);
      if (candidates.length === 0) {
        setPlace(null);
        setOutsideArea(!!area && places.length > 0);
        return;
      }
      setOutsideArea(false);

      // the list has only what cards need; the description, phone and hours come with the place itself
      const picked = candidates[Math.floor(Math.random() * candidates.length)];
      const [full, favorite] = await Promise.all([
        fetchFullPlace(picked.id).catch(() => null),
        userId
          ? supabase.from('favorites').select('id').eq('user_id', userId).eq('place_id', picked.id).limit(1)
          : { data: [] },
      ]);
      if (!isCurrent()) return;
      setPlace(full || picked);
      setIsFavorite((favorite.data || []).length > 0);
    } catch (e) {
      console.error(e);
    } finally {
      if (isCurrent()) {
        setLoading(false);
        setDrawing(false);
      }
    }
  };

  // the visitor's position changes the draw only when no area was chosen on the home page
  const locationMatters = Boolean(userLocation) && !loadSearchArea();
  useEffect(() => {
    if (!authLoading) loadSurprise();
  }, [authLoading, userId, locationMatters]);

  const handleFavoriteToggle = async () => {
    if (!place) return;
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      if (isFavorite) {
        const { error } = await supabase
          .from('favorites')
          .delete()
          .eq('user_id', user.id)
          .eq('place_id', place.id);
        if (error) throw error;
        setIsFavorite(false);
      } else {
        const { error } = await supabase
          .from('favorites')
          .insert([{ user_id: user.id, place_id: place.id }]);
        if (error) throw error;
        setIsFavorite(true);
      }
    } catch (e) {
      console.error('Error toggling favorite:', e);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center pb-24">
        <div className="text-center">
          <Loader2 size={40} className="animate-spin mx-auto text-green-600 mb-4" />
          <p className="text-foreground">מחפש הפתעה...</p>
        </div>
      </div>
    );
  }

  if (!place) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center pb-24">
        <div className="text-center">
          <Sparkles size={48} className="mx-auto text-muted-foreground mb-4" />
          <h2 className="text-xl font-bold text-foreground">{outsideArea ? 'אין מקומות באזור שהגדרת' : 'אין מקומות'}</h2>
          {outsideArea && <p className="mt-2 text-sm text-muted-foreground">הגדל את המרחק בבחירת המיקום כדי לקבל הפתעות מרחוק יותר</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="sticky top-0 bg-card border-b border-border z-20 py-4">
        <div className="px-4 max-w-6xl mx-auto flex items-center justify-between">
          <h1 className="text-right font-bold text-2xl text-green-600 flex items-center gap-2">
            <Sparkles size={28} />
            הפתעה!
          </h1>
        </div>
      </div>

      {/* Place Card - Large */}
      <div className="px-4 max-w-6xl mx-auto py-6">
        <AnimatePresence mode="wait">
          {place && (
            <motion.div
              key={place.id}
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -20 }}
              transition={{ type: 'spring', stiffness: 200, damping: 25 }}
              className="bg-card rounded-3xl overflow-hidden shadow-md"
            >
          {/* Image */}
          <div className="relative h-80 bg-gradient-to-br from-muted to-muted overflow-hidden">
            {place.image_url && (
              <img
                src={place.image_url}
                alt={place.name}
                className="w-full h-full object-cover"
                onError={(e) => (e.target.style.display = 'none')}
              />
            )}

            {/* Favorite Button */}
            <button
              onClick={handleFavoriteToggle}
              className="absolute top-6 right-6 p-3 bg-card rounded-full hover:bg-secondary transition-colors shadow-lg"
            >
              <Heart
                size={28}
                className={isFavorite ? 'fill-red-600 text-red-600' : 'text-muted-foreground'}
              />
            </button>
          </div>

          {/* Content */}
          <div className="p-8">
            <h1 className="text-4xl font-bold text-right mb-4">{place.name}</h1>

            <p className="text-lg text-muted-foreground text-right mb-6 leading-relaxed">
              {place.description || place.short_description}
            </p>

            {/* Info Grid */}
            <div className="grid grid-cols-2 gap-4 mb-8 text-right">
              {place.rating && (
                <div className="bg-background p-4 rounded-2xl">
                  <p className="text-sm text-muted-foreground mb-1">דירוג</p>
                  <p className="text-2xl font-bold text-yellow-500">⭐ {place.rating.toFixed(1)}</p>
                </div>
              )}

              {distance != null && (
                <div className="bg-background p-4 rounded-2xl">
                  <p className="text-sm text-muted-foreground mb-1">מרחק</p>
                  <p className="text-2xl font-bold text-green-600">{formatDistance(distance)}</p>
                </div>
              )}

              {place.opening_hours && (
                <div className="bg-background p-4 rounded-2xl col-span-2">
                  <p className="text-sm text-muted-foreground mb-1">שעות פתיחה</p>
                  <p className="font-semibold">{place.opening_hours}</p>
                  <HoursNotice place={place} className="mt-1" />
                </div>
              )}

              {place.phone && (
                <div className="bg-background p-4 rounded-2xl col-span-2">
                  <p className="text-sm text-muted-foreground mb-1">טלפון</p>
                  <a href={`tel:${place.phone}`} className="font-semibold text-green-600 hover:underline">
                    {place.phone}
                  </a>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4 justify-end flex-wrap">
              <button
                onClick={loadSurprise}
                disabled={drawing}
                className="px-6 py-3 bg-green-600 text-white rounded-2xl hover:bg-green-700 transition-colors font-medium flex items-center gap-2"
              >
                <RefreshCw size={20} className={drawing ? 'motion-safe:animate-spin' : ''} />
                הפתעה אחרת
              </button>

              {place.lat && place.lng && (
                <a
                  href={`https://waze.com/ul?ll=${place.lat},${place.lng}&navigate=yes`}
                  onClick={() => trackPlaceEvent(place.id, 'navigate')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-6 py-3 bg-secondary text-foreground rounded-2xl hover:bg-accent transition-colors font-medium flex items-center gap-2"
                >
                  <MapPin size={20} />
                  ניווט ב־Waze
                </a>
              )}
            </div>
          </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
