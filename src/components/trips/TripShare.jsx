import React, { useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import { shareText, tripUrl } from '@/lib/tripUtils';

/** Share a published trip: the phone's own share sheet (WhatsApp, Instagram and the rest), or the link is copied. */
export default function TripShare({ trip, stopNames, km, className }) {
  const [copied, setCopied] = useState(false);
  const url = tripUrl(window.location.origin, trip.id);

  const share = async () => {
    if (typeof navigator.share === 'function') {
      const text = shareText({ title: trip.title, stopNames, km, url }).replace(url, '').trim();
      try {
        await navigator.share({ title: trip.title, text, url });
        return;
      } catch (e) {
        if (e?.name === 'AbortError') return; // closed by the user
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('העתק את הקישור:', url);
    }
  };

  return (
    <button type="button" onClick={share} className={className}>
      {copied ? <Check size={22} aria-hidden="true" className="text-primary" /> : <Share2 size={22} aria-hidden="true" />}
      <span aria-live="polite">{copied ? 'הקישור הועתק' : 'שתף'}</span>
    </button>
  );
}
