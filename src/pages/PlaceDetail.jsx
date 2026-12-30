import React, { useState, useEffect } from 'react';
import { X, MapPin, Star, Loader2, AlertCircle, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { haversineKm, formatDistance } from '@/lib/geo';
import useUserLocation from '@/hooks/useUserLocation';
import { supabase } from '@/api/base44Client';
import ImageCarousel from '@/components/ImageCarousel';
import PhotoCredit from '@/components/PhotoCredit';
import { placeholderFor } from '@/lib/placeholders';
import PlaceLinks from '@/components/places/PlaceLinks';
import { PlaceHours, PlaceKosher } from '@/components/places/PlaceHours';
import { OpenBadge, KosherBadge } from '@/components/places/PlaceBadges';
import { galleryImage, getPlaceImages } from '@/lib/placeImages';
import { trackPlaceEvent } from '@/lib/trackPlace';
import { getCategory } from '@/lib/categories';
import { fetchPlaceTips, formatTipDate } from '@/lib/placeTips';
import PlaceActions from '@/components/places/PlaceActions';
import ClaimPlace from '@/components/places/ClaimPlace';
import SuggestEdit from '@/components/places/SuggestEdit';
import PlaceLegalNote from '@/components/common/PlaceLegalNote';
import WaterSafetyNote from '@/components/places/WaterSafetyNote';
import PlaceAmenities from '@/components/places/PlaceAmenities';
import { getPlaceAmenities } from '@/lib/amenities';
import { LANDINGS, landingMatches, landingPath } from '@/lib/landings';

export default function PlaceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { location: userLocation } = useUserLocation({ auto: true });

  const [place, setPlace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [tips, setTips] = useState([]);
  const [newTipText, setNewTipText] = useState('');
  const [submittingTip, setSubmittingTip] = useState(false);
  const [tipNotice, setTipNotice] = useState('');

  useEffect(() => {
    const loadPlace = async () => {
      try {
        const { data, error } = await supabase
          .from('places')
          .select('*')
          .eq('id', id)
          .single();
        if (error) throw error;
        setPlace(data);

        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data: favData } = await supabase
            .from('favorites')
            .select('*')
            .eq('user_id', user.id);
          setIsFavorite((favData || []).some(f => f.place_id === data.id));
        }
      } catch (e) {
        console.error(e);
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };

    loadPlace();
  }, [id]);

  useEffect(() => {
    let active = true;
    setTips([]);
    fetchPlaceTips(id).then((rows) => active && setTips(rows)).catch(console.error);
    return () => { active = false; };
  }, [id]);

  // one anonymous 'view' per visitor and place
  useEffect(() => {
    if (place?.id) trackPlaceEvent(place.id, 'view');
  }, [place?.id]);

  const handleFavoriteToggle = async () => {
    if (!place) return;
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error('יש להתחבר כדי לשמור מועדפים');
        return;
      }
      if (!isFavorite) trackPlaceEvent(place.id, 'favorite');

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
      console.error(e);
    }
  };

  const handleAddTip = async () => {
    if (!newTipText.trim() || !place) return;
    setSubmittingTip(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from('tips')
        .insert([{
          place_id: place.id,
          content: newTipText.trim(),
          created_by_id: user?.id
        }])
        .select();
      if (error) throw error;
      if (data) {
        // New tips are moderated: not shown publicly until an admin approves them
        setNewTipText('');
        setTipNotice('הטיפ נשלח ויופיע באתר לאחר אישור מנהל. תודה!');
      }
    } catch (e) {
      console.error(e);
      setTipNotice('לא הצלחנו לשלוח את הטיפ. ודא שאתה מחובר ונסה שוב.');
    } finally {
      setSubmittingTip(false);
    }
  };

  // Someone who opened a shared link has no page of ours to go back to
  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/'));

  // Loading skeleton
  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-card flex items-center justify-center">
        <Loader2 size={40} className="text-green-600 animate-spin" />
      </div>
    );
  }

  // Error state
  if (error || !place) {
    return (
      <div className="min-h-[100dvh] bg-gradient-to-b from-red-50 to-background flex items-center justify-center px-6 dark:from-red-950/40">
        <div className="text-center max-w-md">
          <AlertCircle size={56} className="mx-auto text-red-600 mb-4" />
          <h1 className="text-2xl font-bold text-foreground mb-2">משהו השתבש</h1>
          <p className="text-muted-foreground mb-6">לא הצלחנו לטעון את הפרטים. בואו נחזור.</p>
          <button
            onClick={goBack}
            className="px-6 py-3 bg-green-600 text-white rounded-2xl font-medium hover:bg-green-700 transition-colors"
          >
            חזור
          </button>
        </div>
      </div>
    );
  }

  const distance = userLocation
    ? haversineKm(userLocation.lat, userLocation.lng, place.lat, place.lng)
    : null;

  const images = getPlaceImages(place);
  const illustration = placeholderFor(place);
  const category = getCategory(place.category);
  const CategoryIcon = category.icon;
  const text = place.description || place.short_description;

  return (
    <div className="bg-background" data-page="place">
      <div className="mx-auto max-w-6xl md:grid md:grid-cols-2 md:items-start md:gap-8 md:px-8 md:pt-8">
        {/* Photo: a third of a phone screen, so the name and the actions fit under it */}
        <div className="overflow-hidden md:sticky md:top-24 md:rounded-3xl">
          <div className="relative h-[34dvh] min-h-56 max-h-80 bg-muted md:h-[440px] md:max-h-none">
            <img
              src={galleryImage(images[0]) || illustration}
              alt={images[0] ? place.name : ''}
              className="h-full w-full object-cover"
            />
            {!images[0] && (
              <span className="absolute bottom-3 left-3 rounded-full bg-black/70 px-3 py-1 text-xs font-medium text-white">
                להמחשה בלבד
              </span>
            )}
            <button
              type="button"
              onClick={goBack}
              aria-label="סגור"
              className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-card/90 text-foreground shadow-md transition-colors hover:bg-card"
            >
              <X size={22} aria-hidden="true" />
            </button>
          </div>
          <PhotoCredit url={images[0]} credit={place.image_credits?.[images[0]]} />
        </div>

        <div className="space-y-5 px-4 pb-8 pt-5 md:px-0 md:pt-0">
          <header>
            <p className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <CategoryIcon size={16} aria-hidden="true" />
                {category.label}
              </span>
              {(place.city || distance != null) && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={16} aria-hidden="true" />
                  {[place.city, distance != null && `${formatDistance(distance)} ממך`].filter(Boolean).join(' · ')}
                </span>
              )}
              {place.rating && (
                <span className="inline-flex items-center gap-1">
                  <Star size={16} className="fill-yellow-400 text-yellow-400" aria-hidden="true" />
                  {place.rating.toFixed(1)}
                </span>
              )}
            </p>
            <h1 className="text-3xl font-bold leading-tight tracking-tight text-foreground md:text-4xl">{place.name}</h1>
            <div className="mt-2 flex flex-wrap gap-2 empty:hidden">
              <OpenBadge place={place} />
              <KosherBadge place={place} />
            </div>
          </header>

          <PlaceActions place={place} isFavorite={isFavorite} onFavoriteToggle={handleFavoriteToggle} />

          {text && <p className="max-w-[65ch] text-base leading-relaxed text-foreground">{text}</p>}

          <WaterSafetyNote place={place} />

          {(place.opening_schedule || place.opening_hours) && (
            <div className="rounded-2xl border border-border/60 bg-card p-4">
              <PlaceHours place={place} />
            </div>
          )}

          {(place.kosher === 'kosher' || place.kosher === 'not_kosher') && (
            <div className="rounded-2xl border border-border/60 bg-card p-4">
              <PlaceKosher place={place} />
            </div>
          )}

          {getPlaceAmenities(place).length > 0 && (
            <div className="rounded-2xl border border-border/60 bg-card p-4">
              <PlaceAmenities place={place} />
            </div>
          )}

          {place.address && place.address !== place.city && (
            <p className="flex items-center gap-2 text-sm text-foreground">
              <MapPin size={18} className="shrink-0 text-green-700 dark:text-green-400" aria-hidden="true" />
              {place.address}
            </p>
          )}

          <PlaceLinks place={place} />
          <PlaceLandingLinks place={place} />
        </div>
      </div>

      <div className="mx-auto max-w-3xl space-y-10 px-4 pb-12 md:pt-8">
        {images.length > 1 && (
          <section aria-label="גלריית תמונות">
            <h2 className="mb-4 text-xl font-bold">תמונות</h2>
            <ImageCarousel images={images} title={place.name} credits={place.image_credits} placeholder={illustration} />
          </section>
        )}

        <section className="border-t border-border pt-8">
          <h2 className="mb-4 text-2xl font-bold tracking-tight">טיפים מהקהילה</h2>

          {tips.length > 0 && (
            <ul className="mb-6 space-y-3">
              {tips.map((tip) => (
                <li key={tip.id} className="rounded-2xl border border-border/60 bg-card p-4">
                  <p className="whitespace-pre-line leading-relaxed text-foreground">{tip.content}</p>
                  <p className="mt-2 text-xs text-muted-foreground">{formatTipDate(tip.created_at)}</p>
                </li>
              ))}
            </ul>
          )}

          <div className="rounded-2xl border border-green-200 bg-green-50 p-4 dark:border-green-800 dark:bg-green-950/40">
            <label htmlFor="new-tip" className="mb-2 block font-semibold text-foreground">
              {tips.length > 0 ? 'יש לך טיפ להוסיף?' : 'היית כאן? הטיפ שלך יהיה הראשון'}
            </label>
            <textarea
              id="new-tip"
              value={newTipText}
              onChange={(e) => setNewTipText(e.target.value)}
              placeholder="חניה, שעה טובה להגיע, מה כדאי להביא..."
              className="mb-3 w-full resize-none rounded-xl border border-green-300 bg-card p-3 text-right focus:outline-none focus:ring-2 focus:ring-green-600 dark:border-green-800"
              rows={3}
              maxLength={2000}
            />
            {tipNotice && (
              <p role="status" className="mb-3 text-sm text-green-800 dark:text-green-300">{tipNotice}</p>
            )}
            <button
              type="button"
              onClick={handleAddTip}
              disabled={submittingTip || !newTipText.trim()}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-green-700 px-4 font-medium text-white transition-colors hover:bg-green-800 disabled:opacity-50"
            >
              {submittingTip ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <Sparkles size={18} aria-hidden="true" />}
              {submittingTip ? 'שולח...' : 'שליחת טיפ'}
            </button>
          </div>
        </section>

        <div className="mx-auto max-w-md">
          <ClaimPlace place={place} onPlaceUpdated={setPlace} />
          <SuggestEdit place={place} className="mt-3" />
          <PlaceLegalNote place={place} className="mt-4" />
        </div>
      </div>
    </div>
  );
}

/** Links to the city page and the category page this place appears on (see src/lib/landings.js). */
function PlaceLandingLinks({ place }) {
  const cityPage = LANDINGS.find((l) => l.kind === 'city' && l.match.cities.includes(place.city));
  const categoryPage = LANDINGS.find((l) => l.kind === 'category' && landingMatches(l, place));
  const links = [
    cityPage && { to: landingPath(cityPage), label: `עוד מקומות ב${cityPage.name}` },
    categoryPage && { to: landingPath(categoryPage), label: `עוד ${categoryPage.name}` },
  ].filter(Boolean);
  if (!links.length) return null;
  return (
    <nav aria-label="עוד מקומות דומים" className="flex flex-wrap gap-2">
      {links.map((l) => (
        <Link
          key={l.to}
          to={l.to}
          className="inline-flex rounded-full border border-primary text-primary px-4 py-1.5 text-sm font-medium hover:bg-primary/10 transition-colors"
        >
          {l.label} ←
        </Link>
      ))}
    </nav>
  );
}
