import React, { useState, useEffect } from 'react';
import { Loader2, Heart } from 'lucide-react';
import PlaceCard from '@/components/PlaceCard';
import PlaceDetailsSheet from '@/components/places/PlaceDetailsSheet';
import { haversineKm } from '@/lib/geo';
import useUserLocation from '@/hooks/useUserLocation';
import { supabase } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { fetchFullPlace, fetchPlacesByIds } from '@/lib/placeList';

export default function Favorites() {
  const { user } = useAuth();
  const [places, setPlaces] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState(null);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const { location: autoLocation } = useUserLocation({ auto: true });

  useEffect(() => {
    if (autoLocation && !userLocation) {
      setUserLocation(autoLocation);
    }
  }, [autoLocation]);

  const userId = user?.id;
  useEffect(() => {
    if (!userId) return undefined;
    let cancelled = false;
    const loadData = async () => {
      try {
        const { data, error } = await supabase.from('favorites').select('place_id').eq('user_id', userId);
        if (error) throw error;
        const ids = data.map((f) => f.place_id);
        const found = await fetchPlacesByIds(ids); // only the saved places, not the whole site
        if (cancelled) return;
        setFavorites(ids);
        setPlaces(found.sort((x, y) => (x.id < y.id ? -1 : 1)));
      } catch (e) {
        console.error(e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadData();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  // the cards carry only the list columns: open at once and fill in the rest when it arrives
  const openPlace = (place) => {
    setSelectedPlace(place);
    fetchFullPlace(place.id)
      .then((full) => full && setSelectedPlace((current) => (current?.id === full.id ? full : current)))
      .catch(console.error);
  };

  const handleFavoriteToggle = async (placeId) => {
    const isFavorited = favorites.includes(placeId);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      if (isFavorited) {
        const { error } = await supabase
          .from('favorites')
          .delete()
          .eq('user_id', user.id)
          .eq('place_id', placeId);
        if (error) throw error;
        setFavorites(prev => prev.filter(id => id !== placeId));
        setPlaces(prev => prev.filter(p => p.id !== placeId));
      } else {
        // Check if already exists to avoid 409 conflict
        const { data: existing } = await supabase
          .from('favorites')
          .select('id')
          .eq('user_id', user.id)
          .eq('place_id', placeId)
          .single();

        if (!existing) {
          const { error } = await supabase
            .from('favorites')
            .insert([{ user_id: user.id, place_id: placeId }]);

          if (error && error.code !== '409') {
            throw error;
          }
        }

        setFavorites(prev => [...new Set([...prev, placeId])]);
      }
    } catch (e) {
      console.error('Error toggling favorite:', e);
    }
  };

  const favoritePlaces = places.filter(p => favorites.includes(p.id));

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center pb-24">
        <div className="text-center">
          <Loader2 size={40} className="animate-spin mx-auto text-green-600 mb-4" />
          <p className="text-foreground">טוען מועדפים...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="sticky top-0 bg-card border-b border-border z-20 py-4">
        <div className="px-4 max-w-6xl mx-auto">
          <h1 className="text-2xl font-bold text-right text-green-600 flex items-center gap-2 justify-end">
            <span>{favoritePlaces.length}</span>
            <Heart size={28} className="fill-red-600 text-red-600" />
          </h1>
        </div>
      </div>

      {/* Content */}
      <div className="px-4 max-w-6xl mx-auto py-6">
        {favoritePlaces.length === 0 ? (
          <div className="text-center py-12 bg-card rounded-2xl">
            <Heart size={48} className="mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-bold text-foreground mb-2">אין עדיין מועדפים</h2>
            <p className="text-muted-foreground mb-6">בחר מקומות חביבים עליך וחזור לכאן כדי לשמור אותם</p>
            <button
              onClick={() => window.location.href = '/'}
              className="px-6 py-2 bg-green-600 text-white rounded-2xl hover:bg-green-700 transition-colors font-medium"
            >
              חפש מקומות
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {favoritePlaces.map(place => {
              const distance = userLocation
                ? haversineKm(userLocation.lat, userLocation.lng, place.lat, place.lng)
                : null;
              return (
                <PlaceCard
                  key={place.id}
                  place={place}
                  distance={distance}
                  isFavorite={true}
                  onFavoriteToggle={() => handleFavoriteToggle(place.id)}
                  onClick={() => openPlace(place)}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Place Details Modal */}
      <PlaceDetailsSheet
        isOpen={!!selectedPlace}
        onClose={() => setSelectedPlace(null)}
        place={selectedPlace}
        userLocation={userLocation}
        isFavorite={selectedPlace ? favorites.includes(selectedPlace.id) : false}
        onFavoriteToggle={() => {
          if (selectedPlace) handleFavoriteToggle(selectedPlace.id);
        }}
      />
    </div>
  );
}
