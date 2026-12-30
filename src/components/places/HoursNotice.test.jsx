import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import HoursNotice from './HoursNotice';

const html = (place) => renderToStaticMarkup(<HoursNotice place={place} />);

describe('HoursNotice', () => {
  it('warns when the hours have no source', () => {
    expect(html({ hours_unverified: true, opening_hours: '08:00-14:00' })).toContain('שעות לא מאומתות');
  });

  it('stays silent for verified hours, for places without hours and before the column exists', () => {
    expect(html({ hours_unverified: false, opening_hours: '08:00-14:00' })).toBe('');
    expect(html({ hours_unverified: true, opening_hours: null })).toBe('');
    expect(html({ opening_hours: '08:00-14:00' })).toBe('');
  });
});
