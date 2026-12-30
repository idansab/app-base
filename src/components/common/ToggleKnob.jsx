import React from 'react';

/** The drawing of an on/off switch. Right to left: off rests on the right, on slides to the left and turns green. */
export default function ToggleKnob({ on }) {
  return (
    <span
      aria-hidden="true"
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 ${on ? 'bg-primary' : 'bg-muted-foreground/40'}`}
    >
      <span
        className={`absolute right-0.5 top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform duration-200 motion-reduce:transition-none ${on ? '-translate-x-5' : 'translate-x-0'}`}
      />
    </span>
  );
}
