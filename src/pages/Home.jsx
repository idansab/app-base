import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { Search, Map as MapIcon, X, SlidersHorizontal, ChevronDown, ChevronUp, Clock, Gift } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import LocationPicker from '@/components/LocationPicker';
import PlaceCard from '@/components/PlaceCard';
import VirtualPlaceGrid from '@/components/places/VirtualPlaceGrid';
import PlaceDetailsSheet from '@/components/places/PlaceDetailsSheet';
import PlacesMap from '@/components/places/PlacesMap';
import { OPEN_LOCATION_PICKER } from '@/lib/locationPickerEvent';
import { saveSearchArea } from '@/lib/searchArea';
import { haversineKm } from '@/lib/geo';
import { isOpenNow } from '@/lib/openingHours';
import useUserLocation from '@/hooks/useUserLocation';
import { isNoticeAccepted, onNoticeAccepted } from '@/lib/launchNotice';
import { useAuth } from '@/lib/AuthContext';
import { supabase } from '@/api/base44Client';
import { fetchFullPlace, fetchPlaceList, lastPlaceList } from '@/lib/placeList';
import { categoryIcon, normalizeCategory } from '@/lib/categories';
import { AMENITIES, hasAllAmenities, parseFeatureParam } from '@/lib/amenities';
import KosherIcon from '@/components/common/KosherIcon';
import ScrollStrip from '@/components/common/ScrollStrip';
import FilterSheet from '@/components/places/FilterSheet';
import { PlaceRow, RowsSkeleton, TopicHeader } from '@/components/places/HomeBrowse';
import { HOME_TOPICS, dailyMix, homeRows } from '@/lib/homeFeed';
import { landingMatches } from '@/lib/landings';

const MAP_MAX_KM = 100;

const CATEGORIES = [
  { id: 'all', label: 'הכל' },
  { id: 'carts', label: 'עגלות קפה ואוכל' },
  { id: 'food', label: 'אוכל' },
  { id: 'nature', label: 'טבע וטיולים' },
  { id: 'nightlife', label: 'חיי לילה' },
  { id: 'shopping', label: 'קניות ושווקים' },
  { id: 'culture', label: 'תרבות' },
  { id: 'attractions', label: 'אטרקציות' },
];

export default function Home() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [places, setPlaces] = useState(lastPlaceList);
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(() => lastPlaceList().length === 0);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'all');
  const [userLocation, setUserLocation] = useState(null);
  const [maxDistance, setMaxDistance] = useState(searchParams.get('distance') ? parseInt(searchParams.get('distance')) : null);
  // the picker is opened from the header button: by event when we are here, by ?picker=1 when it sent us here
  const [locationPickerOpen, setLocationPickerOpen] = useState(() => searchParams.get('picker') === '1');
  const [mapOpen, setMapOpen] = useState(false);
  useEffect(() => {
    const open = () => setLocationPickerOpen(true);
    window.addEventListener(OPEN_LOCATION_PICKER, open);
    return () => window.removeEventListener(OPEN_LOCATION_PICKER, open);
  }, []);
  const [sortBy, setSortBy] = useState(searchParams.get('sort') || 'distance');
  const [openNowOnly, setOpenNowOnly] = useState(searchParams.get('open') === '1');
  const [kosherOnly, setKosherOnly] = useState(searchParams.get('kosher') === '1');
  const [features, setFeatures] = useState(() => parseFeatureParam(searchParams.get('features')));
  const [freeOnly, setFreeOnly] = useState(searchParams.get('free') === '1');
  const [filterOpen, setFilterOpen] = useState(false);
  // "Now" is re-read every minute so open/closed badges and the filter never go stale
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);
  const [selectedPlace, setSelectedPlace] = useState(null);
  // the list carries only what cards need: show that at once and fill in the rest when it arrives
  const openPlace = (place) => {
    setSelectedPlace(place);
    fetchFullPlace(place.id)
      .then((full) => full && setSelectedPlace((current) => (current?.id === full.id ? full : current)))
      .catch(console.error);
  };

  // A topic list ("כל המעיינות") is the home page with ?topic=springs, so the phone's back button closes it
  const topic = HOME_TOPICS.find((t) => t.slug === searchParams.get('topic')) || null;
  const topicSlug = topic?.slug ?? null;
  const [showAll, setShowAll] = useState(() => searchParams.has('sort'));
  const openedTopicHere = useRef(false);
  const homeScroll = useRef(0);
  const openTopic = (slug) => {
    homeScroll.current = window.scrollY;
    openedTopicHere.current = true;
    setSearchParams((params) => { params.set('topic', slug); return params; });
  };
  const switchTopic = (slug) => {
    setSearchParams((params) => { params.set('topic', slug); return params; }, { replace: true });
    window.scrollTo(0, 0);
  };
  const closeTopic = () => {
    if (openedTopicHere.current) navigate(-1);
    else setSearchParams({}, { replace: true });
  };
  const wasInTopic = useRef(!!topicSlug);
  useLayoutEffect(() => {
    const inTopic = !!topicSlug;
    if (wasInTopic.current === inTopic) return;
    wasInTopic.current = inTopic;
    // a search or filter made inside a topic does not follow the visitor out of it, nor the other way round
    setSearchQuery('');
    setSelectedCategory('all');
    clearFilters();
    setSortBy('distance');
    if (!inTopic) openedTopicHere.current = false;
    window.scrollTo({ top: inTopic ? 0 : homeScroll.current, behavior: 'instant' });
  }, [topicSlug]);
  // on a first visit the browser's location question waits until the launch notice is approved
  const [noticeAccepted, setNoticeAccepted] = useState(() => isNoticeAccepted());
  useEffect(() => onNoticeAccepted(() => setNoticeAccepted(true)), []);
  const { location: autoLocation, request: requestLocation } = useUserLocation({ auto: noticeAccepted });

  // Sorting by distance: ask the browser; without an answer the visitor picks a place by hand
  const handleNearMe = async () => {
    setSortBy('distance');
    if (userLocation) {
      setLocationPickerOpen(true);
      return;
    }
    const found = await requestLocation(); // the effect below takes it from here
    if (!found) setLocationPickerOpen(true);
  };

  // Load places on mount
  useEffect(() => {
    const loadPlaces = async () => {
      try {
        setPlaces(await fetchPlaceList());
        setLoading(false); // the favorites below must not hold the list back

        // Load favorites
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data: favData, error: favError } = await supabase
            .from('favorites')
            .select('place_id')
            .eq('user_id', user.id);
          if (!favError && favData) {
            setFavorites(favData.map(f => f.place_id));
          }
        }
      } catch (e) {
        console.error(e);
        setError('שגיאה בטעינת המקומות');
      } finally {
        setLoading(false);
      }
    };

    loadPlaces();
  }, []);

  // Set user location and default distance if available
  useEffect(() => {
    if (autoLocation && !userLocation) {
      setUserLocation(autoLocation);
      // Set default 50km distance on first location detection
      if (!maxDistance) {
        setMaxDistance(50);
      }
    }
  }, [autoLocation, userLocation, maxDistance]);

  // the surprise page draws only from the area chosen here
  useEffect(() => {
    if (userLocation && maxDistance) saveSearchArea(userLocation, maxDistance);
  }, [userLocation, maxDistance]);

  // Sync state with URL params
  useEffect(() => {
    const params = new URLSearchParams();
    if (searchQuery) params.set('q', searchQuery);
    if (selectedCategory !== 'all') params.set('category', selectedCategory);
    if (maxDistance) params.set('distance', maxDistance.toString());
    if (sortBy !== 'distance') params.set('sort', sortBy);
    if (openNowOnly) params.set('open', '1');
    if (kosherOnly) params.set('kosher', '1');
    if (features.length > 0) params.set('features', features.join(','));
    if (freeOnly) params.set('free', '1');
    if (topicSlug) params.set('topic', topicSlug);

    setSearchParams(params, { replace: true });
  }, [searchQuery, selectedCategory, maxDistance, sortBy, openNowOnly, kosherOnly, features, freeOnly, topicSlug, setSearchParams]);

  // Arrow keys move between the categories while one of them has the focus
  const handleCategoryKeys = (e) => {
    const step = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; // right to left: the next one is on the left
    if (!step) return;
    e.preventDefault();
    const index = CATEGORIES.findIndex(c => c.id === selectedCategory);
    const next = (index + step + CATEGORIES.length) % CATEGORIES.length;
    setSelectedCategory(CATEGORIES[next].id);
    e.currentTarget.querySelectorAll('button')[next]?.focus();
  };

  // Toggle favorite
  const handleFavoriteToggle = async (placeId) => {
    const isFavorited = favorites.includes(placeId);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setError('יש להתחבר כדי לשמור מועדפים');
        return;
      }
      if (isFavorited) {
        const { error } = await supabase
          .from('favorites')
          .delete()
          .eq('user_id', user.id)
          .eq('place_id', placeId);
        if (error) throw error;
        setFavorites(prev => prev.filter(id => id !== placeId));
        console.log('✅ הסרת מהמועדפים');
      } else {
        // Check if already exists to avoid 409 conflict
        const { data: existing } = await supabase
          .from('favorites')
          .select('id')
          .eq('user_id', user.id)
          .eq('place_id', placeId)
          .single();

        if (existing) {
          // Already favorited, just update state
          setFavorites(prev => [...new Set([...prev, placeId])]);
          console.log('✅ כבר במועדפים');
          return;
        }

        const { error } = await supabase
          .from('favorites')
          .insert([{ user_id: user.id, place_id: placeId }]);

        // Handle 409 conflict gracefully
        if (error && error.code !== '409') {
          throw error;
        }

        setFavorites(prev => [...new Set([...prev, placeId])]);
        console.log('✅ נוסף למועדפים');
      }
    } catch (e) {
      console.error('Error toggling favorite:', e);
      setError('שגיאה בשמירת המועדף');
    }
  };

  // Filter and sort places
  const matchesSearchAndArea = (place) => {
    if (searchQuery && !place.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (userLocation && maxDistance != null) {
      const distance = haversineKm(userLocation.lat, userLocation.lng, place.lat, place.lng);
      if (distance > maxDistance) return false;
    }
    return true;
  };
  const baseFiltered = places
    .filter(place => selectedCategory === 'all' || normalizeCategory(place.category) === selectedCategory)
    .filter(place => !topic || landingMatches(topic, place))
    .filter(matchesSearchAndArea);

  // counts for the quick-filter chips reflect the other active filters
  const openCount = baseFiltered.filter(p => isOpenNow(p, now) === true).length;
  const kosherCount = baseFiltered.filter(p => p.kosher === 'kosher').length;
  // an amenity chip counts the places that have it on top of the other active filters
  const toggleFeature = (key) => setFeatures((list) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]));
  const featureCount = (key) => baseFiltered.filter(p => hasAllAmenities(p, [...features.filter(k => k !== key), key])).length;
  const unknownHoursCount = baseFiltered.filter(p => isOpenNow(p, now) === null).length;
  const freeCount = baseFiltered.filter(p => p.price_level === 'free').length;

  // Everything the filter sheet offers. An option that no place can match is not shown (unless it is on).
  const filterDefs = [
    { key: 'open', group: 'זמינות', label: 'פתוח עכשיו', icon: Clock, active: openNowOnly, toggle: () => setOpenNowOnly(v => !v), count: openCount, show: places.some(p => isOpenNow(p, now) !== null) },
    { key: 'free', group: 'מחיר', label: 'חינם', icon: Gift, active: freeOnly, toggle: () => setFreeOnly(v => !v), count: freeCount, show: places.some(p => p.price_level === 'free') },
    ...AMENITIES.map(a => ({
      key: a.key,
      group: a.group,
      label: a.filterLabel,
      icon: a.icon,
      active: features.includes(a.key),
      toggle: () => toggleFeature(a.key),
      count: featureCount(a.key),
      show: places.some(p => hasAllAmenities(p, [a.key])),
    })),
    { key: 'kosher', group: 'כשרות', label: 'כשר', icon: KosherIcon, active: kosherOnly, toggle: () => setKosherOnly(v => !v), count: kosherCount, show: true, hint: places.some(p => p.kosher === 'kosher') ? undefined : 'עדיין לא סומנו מקומות כשרים' },
  ].filter(f => f.active || f.show);
  const activeFilters = filterDefs.filter(f => f.active);
  const clearFilters = () => {
    setOpenNowOnly(false);
    setKosherOnly(false);
    setFreeOnly(false);
    setFeatures([]);
  };

  const matchesExtraFilters = (p) =>
    (!openNowOnly || isOpenNow(p, now) === true) &&
    (!kosherOnly || p.kosher === 'kosher') &&
    hasAllAmenities(p, features) &&
    (!freeOnly || p.price_level === 'free');

  const distanceOf = (p) => (userLocation ? haversineKm(userLocation.lat, userLocation.lng, p.lat, p.lng) : null);
  const matching = baseFiltered.filter(matchesExtraFilters);
  const suggested = userLocation ? [...matching].sort((a, b) => distanceOf(a) - distanceOf(b)) : dailyMix(matching, now.toDateString());
  let filteredPlaces = suggested;
  if (sortBy === 'name') filteredPlaces = [...matching].sort((a, b) => a.name.localeCompare(b.name, 'he', { ignorePunctuation: true }));
  else if (sortBy === 'rating') filteredPlaces = [...matching].sort((a, b) => (b.rating || 0) - (a.rating || 0));

  // The home page itself shows rows, and the full list only on request. A topic, search, category or filter goes
  // straight to the list, and so does an area with too few photos for rows.
  const browsing = !topic && !searchQuery && selectedCategory === 'all' && activeFilters.length === 0;
  const rows = browsing && !loading ? homeRows(suggested) : [];
  const listVisible = !browsing || showAll || (!loading && rows.length === 0);
  const sortOptions = [
    { id: 'distance', label: 'קרובים', active: sortBy === 'distance' && !!userLocation, onClick: () => (userLocation ? setSortBy('distance') : handleNearMe()) },
    places.some(p => p.rating) && { id: 'rating', label: 'דירוג', active: sortBy === 'rating', onClick: () => setSortBy('rating') },
    { id: 'name', label: 'לפי שם', active: sortBy === 'name', onClick: () => setSortBy(sortBy === 'name' ? 'distance' : 'name') },
  ].filter(Boolean);

  // the map never loads more than MAP_MAX_KM around the visitor, whatever the list radius is
  const inMapRange = (p) => !userLocation || haversineKm(userLocation.lat, userLocation.lng, p.lat, p.lng) <= MAP_MAX_KM;
  const mapPlaces = filteredPlaces.filter(inMapRange);

  // the map's category chips count what each category would show with every other filter kept
  const mapCategoryCounts = {};
  if (mapOpen) {
    for (const p of places) {
      if (!matchesSearchAndArea(p) || !matchesExtraFilters(p) || !inMapRange(p)) continue;
      const cat = normalizeCategory(p.category);
      mapCategoryCounts[cat] = (mapCategoryCounts[cat] || 0) + 1;
      mapCategoryCounts.all = (mapCategoryCounts.all || 0) + 1;
    }
  }

  return (
    <div className="min-h-screen pb-24">
      {error && (
        <div className="sticky top-[3.75rem] bg-red-50 text-red-700 p-4 text-center z-40 flex items-center justify-between px-4 dark:bg-red-950/40 dark:text-red-300">
          <button onClick={() => setError(null)} className="p-1">
            <X size={18} />
          </button>
          {error}
          <div className="w-6" />
        </div>
      )}

      {topic && <TopicHeader topic={topic} onBack={closeTopic} onSwitch={switchTopic} />}

      {/* Short hero, so the first places are already on the first phone screen */}
      {!topic && <div className="bg-gradient-to-b from-green-50 to-background pb-4 pt-6 dark:from-slate-900 md:pb-6 md:pt-10">
        <div className="mx-auto max-w-6xl px-4 text-center">
          <h1 className="text-2xl font-bold text-foreground md:text-4xl">לאן יוצאים היום?</h1>
          <p className="mt-1 text-sm text-muted-foreground md:text-lg">מעיינות, עגלות קפה, תצפיות ובילויים, עם טיפים מהקהילה</p>
        </div>
      </div>}

      {/* Search Bar */}
      <div className={`px-4 max-w-6xl mx-auto ${topic ? 'py-4' : ''}`}>
        <div className="flex gap-3 items-center">
          <div className="min-w-0 flex-1 flex items-center gap-3 min-h-14 px-5 bg-card border border-border rounded-2xl shadow-sm transition-shadow focus-within:ring-0 focus-within:border-border">
            <Search size={20} className="text-primary flex-shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={topic ? `חיפוש ב${topic.name}` : 'מה בא לך לעשות?'}
              className="home-search-input min-w-0 flex-1 outline-none focus:outline-none focus-visible:ring-0 text-right bg-transparent text-foreground placeholder:text-muted-foreground font-medium"
            />
          </div>
          <button
            onClick={() => setMapOpen(true)}
            className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl border border-border bg-card text-primary shadow-sm transition-colors hover:bg-secondary"
            aria-label="הצג על המפה"
            title="הצג על המפה"
          >
            <MapIcon size={24} />
          </button>
        </div>
      </div>

      {/* Categories: an icon and a name, the chosen one is underlined */}
      {!topic && <>
      <div className="mx-auto max-w-6xl">
        <ScrollStrip>
        <div role="group" aria-label="קטגוריות" onKeyDown={handleCategoryKeys} className="flex w-max gap-1 px-2 pt-4 md:w-full md:justify-between md:px-4">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            const Icon = categoryIcon(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                aria-pressed={active}
                className={`flex min-h-16 min-w-20 flex-col items-center justify-center gap-1.5 border-b-2 px-3 pb-2 text-sm transition-colors ${
                  active ? 'border-primary font-bold text-primary' : 'border-transparent font-medium text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon size={24} strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" />
                <span className="whitespace-nowrap">{cat.label}</span>
              </button>
            );
          })}
        </div>
        </ScrollStrip>
      </div>
      <div className="mb-4 border-t border-border" />
      </>}

      {browsing && (
        <div className="space-y-8 pb-8 pt-2">
          {loading && <RowsSkeleton />}
          {rows.map((row, i) => (
            <PlaceRow key={row.slug} row={row} distanceOf={distanceOf} onSelect={openPlace} onShowAll={openTopic} eager={i === 0} />
          ))}
          {rows.length > 0 && (
            <div className="mx-auto flex max-w-6xl flex-wrap gap-3 px-4">
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                aria-expanded={showAll}
                className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl border border-border bg-card px-4 font-medium text-foreground transition-colors hover:bg-secondary"
              >
                {showAll ? 'הסתרת הרשימה המלאה' : `כל המקומות (${filteredPlaces.length.toLocaleString('he')})`}
                {showAll ? <ChevronUp size={18} aria-hidden="true" /> : <ChevronDown size={18} aria-hidden="true" />}
              </button>
              {!showAll && (
                <button
                  type="button"
                  onClick={() => setFilterOpen(true)}
                  className="flex min-h-12 items-center gap-2 rounded-2xl border border-border bg-card px-5 font-medium text-foreground transition-colors hover:bg-secondary"
                >
                  <SlidersHorizontal size={18} aria-hidden="true" />
                  סינון
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Filters: one button, the options live in the sheet */}
      {listVisible && <div className="px-4 max-w-6xl mx-auto pt-1 flex flex-wrap gap-2 items-center" role="group" aria-label="סינון">
        <button
          type="button"
          onClick={() => setFilterOpen(true)}
          className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-foreground hover:bg-secondary transition-colors"
        >
          <SlidersHorizontal size={16} aria-hidden="true" />
          סינון
          {activeFilters.length > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground">
              {activeFilters.length}
            </span>
          )}
        </button>
        {activeFilters.map(f => (
          <button
            key={f.key}
            type="button"
            onClick={f.toggle}
            aria-label={`הסר סינון ${f.label}`}
            className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-2 text-sm text-secondary-foreground hover:bg-accent transition-colors"
          >
            {f.icon && <f.icon size={15} aria-hidden="true" />}
            {f.label}
            <X size={14} aria-hidden="true" />
          </button>
        ))}
        {openNowOnly && unknownHoursCount > 0 && (
          <span className="text-xs text-muted-foreground">
            לא כולל {unknownHoursCount} מקומות ללא שעות פתיחה מוגדרות
          </span>
        )}
      </div>}

      <AnimatePresence>
        {filterOpen && (
          <FilterSheet
            filters={filterDefs}
            resultCount={filteredPlaces.length}
            onClear={clearFilters}
            onClose={() => setFilterOpen(false)}
          />
        )}
      </AnimatePresence>

      {listVisible && <>
      {/* Sort Controls */}
      <div className="px-4 max-w-6xl mx-auto py-3 flex gap-2 items-center justify-between">
        <span className="text-sm font-medium text-muted-foreground" role="status">
          {loading ? 'טוען מקומות...' : `נמצאו ${filteredPlaces.length} מקומות${userLocation && maxDistance ? ` עד ${maxDistance} ק״מ ממך` : ''}`}
        </span>

        <div className="flex gap-1" role="group" aria-label="מיון">
          {sortOptions.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={option.onClick}
              aria-pressed={option.active}
              className={`min-h-10 rounded-full px-4 text-sm font-medium transition-colors ${
                option.active ? 'bg-primary text-white dark:bg-green-700' : 'bg-secondary text-foreground hover:bg-secondary/80'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Places Grid */}
      <div className="px-4 max-w-6xl mx-auto pb-8">
        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="h-80 rounded-2xl bg-secondary motion-safe:animate-pulse" />
            ))}
          </div>
        ) : filteredPlaces.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground mb-4">לא נמצאו מקומות שמתאימים לסינון</p>
            <button
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
                clearFilters();
              }}
              className="px-4 py-2 bg-green-600 text-white rounded-2xl hover:bg-green-700 transition-colors"
            >
              חזור לכל המקומות
            </button>
          </div>
        ) : (
          <VirtualPlaceGrid
            items={filteredPlaces}
            layoutKey={`${browsing}-${rows.length}-${topicSlug}`}
            getKey={(place) => place.id}
            renderItem={(place) => {
              return (
                <PlaceCard
                  place={place}
                  distance={distanceOf(place)}
                  isFavorite={favorites.includes(place.id)}
                  onFavoriteToggle={() => handleFavoriteToggle(place.id)}
                  onClick={() => openPlace(place)}
                />
              );
            }}
          />
        )}
      </div>
      </>}

      <AnimatePresence>
        {mapOpen && (
          <PlacesMap
            places={mapPlaces}
            userLocation={userLocation}
            categories={CATEGORIES}
            selectedCategory={selectedCategory}
            categoryCounts={mapCategoryCounts}
            onCategoryChange={setSelectedCategory}
            onSelect={openPlace}
            onClose={() => setMapOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Location Picker Modal */}
      <LocationPicker
        isOpen={locationPickerOpen}
        onClose={() => setLocationPickerOpen(false)}
        onLocationChange={(loc, dist) => {
          setUserLocation(loc);
          setMaxDistance(dist);
        }}
        currentLocation={userLocation}
        currentDistance={maxDistance}
      />

      {/* Place Details Sheet */}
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
