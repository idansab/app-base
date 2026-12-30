import React from 'react';

/** Shown next to opening hours that have no known source (places.hours_unverified). */
export default function HoursNotice({ place, className = '' }) {
  if (!place?.hours_unverified || !(place.opening_hours || place.opening_schedule)) return null;
  return (
    <p className={`text-right text-xs font-medium text-amber-800 dark:text-amber-300 ${className}`}>
      שעות לא מאומתות. כדאי לבדוק עם המקום לפני שיוצאים.
    </p>
  );
}
