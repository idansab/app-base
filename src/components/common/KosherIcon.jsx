import React from 'react';

/** The letter כ in a circle, drawn in the line style of the other icons. */
export default function KosherIcon({ size = 24, strokeWidth = 2, ...props }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="12" r="10" />
      <path d="M9 8h2.5a4 4 0 0 1 0 8H9" />
    </svg>
  );
}
