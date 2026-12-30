import React, { useEffect, useState } from 'react';
import { ImagePlus, Loader2, MapPin, X } from 'lucide-react';
import { PopupBackdrop, PopupPanel } from '@/components/common/Popup';
import { supabase } from '@/api/base44Client';
import VideoFilePicker from '@/components/discover/VideoFilePicker';
import { imageToJpeg, saveAdminVideo } from '@/lib/discoverApi';
import { VIDEO_SPEC, formatBytes, validateVideoText } from '@/lib/videoSpec';

const FIELD = 'w-full rounded-xl border border-border bg-background px-3 py-2 text-right';

/** Optional link to a place: the feed then shows its details, navigation and favorites. */
function PlacePicker({ place, onChange }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);

  useEffect(() => {
    const term = query.trim().replace(/[%_\\]/g, '\\$&');
    setResults(null);
    if (term.length < 2) return undefined;
    let active = true;
    const timer = setTimeout(async () => {
      const { data } = await supabase.from('places').select('id, name, city').eq('status', 'approved').ilike('name', `%${term}%`).order('name').limit(8);
      if (active) setResults(data || []);
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  if (place) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-xl border border-border px-3 py-2">
        <span className="flex min-w-0 items-center gap-1.5"><MapPin size={16} className="shrink-0" /> <span className="truncate">{place.name}</span></span>
        <button type="button" onClick={() => onChange(null)} className="shrink-0 text-xs font-medium text-red-700 dark:text-red-300">הסר קישור</button>
      </div>
    );
  }
  return (
    <div>
      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="חפש מקום לפי שם" aria-label="חיפוש מקום" className={FIELD} />
      {results && (
        <ul className="mt-1 overflow-hidden rounded-xl border border-border">
          {results.length === 0 && <li className="px-3 py-2 text-xs text-muted-foreground">לא נמצא מקום בשם הזה</li>}
          {results.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => { onChange({ id: p.id, name: p.name }); setQuery(''); }} className="w-full px-3 py-2 text-right hover:bg-secondary">
                {p.name}{p.city && <span className="text-xs text-muted-foreground"> · {p.city}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Admin: upload a new Discover video (no `video`) or edit every part of an existing one. */
export default function VideoEditorDialog({ video, firstOrder, onClose, onSaved }) {
  const [title, setTitle] = useState(video?.title || '');
  const [description, setDescription] = useState(video?.description || '');
  const [place, setPlace] = useState(video?.places || null);
  const [upload, setUpload] = useState(null);
  const [videoNotReady, setVideoNotReady] = useState(false);
  const [readingPoster, setReadingPoster] = useState(false);
  const [poster, setPoster] = useState(null);
  const [posterUrl, setPosterUrl] = useState(video?.poster_url || null);
  const [hidden, setHidden] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // preview: the chosen cover, else the frame taken from the new video, else the current cover
  const previewBlob = poster || upload?.inspected.poster || null;
  useEffect(() => {
    if (!previewBlob) {
      setPosterUrl(video?.poster_url || null);
      return undefined;
    }
    const url = URL.createObjectURL(previewBlob);
    setPosterUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [previewBlob, video?.poster_url]);

  const pickPoster = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setReadingPoster(true);
    try {
      setPoster(await imageToJpeg(file));
    } catch (err) {
      setError(err.message);
    } finally {
      setReadingPoster(false);
    }
  };

  const textErrors = validateVideoText({ title, description });
  const ready = (video || upload) && !videoNotReady && !readingPoster && Object.keys(textErrors).length === 0;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const status = hidden ? 'hidden' : 'approved';
      const saved = await saveAdminVideo({ video, title, description, placeId: place?.id ?? null, upload, poster, ...(video ? {} : { status, sortOrder: firstOrder }) });
      onSaved(saved);
    } catch (err) {
      setError(err.message || 'השמירה נכשלה');
      setBusy(false);
    }
  };

  return (
    <PopupBackdrop className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center" role="dialog" aria-modal="true" aria-label={video ? 'עריכת סרטון' : 'העלאת סרטון'}>
      <PopupPanel as="form" onSubmit={submit} className="max-h-[92dvh] w-full max-w-lg space-y-4 overflow-y-auto rounded-t-3xl bg-card p-5 text-right text-sm text-foreground sm:rounded-3xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">{video ? 'עריכת סרטון' : 'סרטון חדש ל"גלה"'}</h2>
          <button type="button" disabled={busy} onClick={onClose} aria-label="סגור" className="rounded-full p-1.5 hover:bg-secondary disabled:opacity-50"><X size={20} /></button>
        </div>

        <div>
          <VideoFilePicker onChange={(next, notReady) => { setUpload(next); setVideoNotReady(notReady); }} label={video ? 'החלף את קובץ הסרטון (לא חובה)' : 'בחר קובץ וידאו'} />
          <p className="mt-1 text-xs text-muted-foreground">
            סרטון לאורך, {VIDEO_SPEC.minSeconds}–{VIDEO_SPEC.maxSeconds} שניות, עד {formatBytes(VIDEO_SPEC.maxBytes)}. עדיף MP4.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {posterUrl ? <img src={posterUrl} alt="תמונת השער" className="h-28 w-16 shrink-0 rounded-lg bg-black object-cover" /> : <div className="h-28 w-16 shrink-0 rounded-lg bg-secondary" />}
          <div>
            <p className="font-medium">תמונת שער</p>
            <p className="mb-2 text-xs text-muted-foreground">מוצגת עד שהסרטון מתחיל. נלקחת מהסרטון, ואפשר להחליף.</p>
            <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-border px-3 py-1.5 text-xs font-medium focus-within:ring-2 focus-within:ring-primary hover:bg-secondary">
              <ImagePlus size={14} /> בחר תמונה
              <input type="file" accept="image/*" onChange={pickPoster} className="sr-only" />
            </label>
          </div>
        </div>

        <label className="block">
          <span className="mb-1 flex justify-between font-medium">כותרת <span className="text-xs text-muted-foreground">{title.length}/{VIDEO_SPEC.maxTitle}</span></span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={VIDEO_SPEC.maxTitle} className={FIELD} />
        </label>
        <label className="block">
          <span className="mb-1 flex justify-between font-medium">תיאור (לא חובה) <span className="text-xs text-muted-foreground">{description.length}/{VIDEO_SPEC.maxDescription}</span></span>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={VIDEO_SPEC.maxDescription} rows={3} className={FIELD} />
        </label>

        <div>
          <p className="mb-1 font-medium">קישור למקום באתר (לא חובה)</p>
          <PlacePicker place={place} onChange={setPlace} />
        </div>

        {!video && (
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} />
            לשמור מוסתר, ולהציג מאוחר יותר
          </label>
        )}

        {error && <p role="alert" className="text-red-600">{error}</p>}

        <button type="submit" disabled={!ready || busy} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-green-600 px-4 py-3 font-medium text-white hover:bg-green-700 disabled:opacity-50">
          {busy && <Loader2 size={18} className="animate-spin" />}
          {busy ? 'שומר… אל תסגור את הדף' : video ? 'שמור שינויים' : hidden ? 'העלה ושמור מוסתר' : 'העלה והצג באתר'}
        </button>
      </PopupPanel>
    </PopupBackdrop>
  );
}
