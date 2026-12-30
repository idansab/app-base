import React from 'react';
import { commonsFilePage, licenseUrl } from '@/lib/commonsImages';

/** Attribution line for one photo. The Creative Commons licenses require it wherever the photo is shown in full. */
export default function PhotoCredit({ url, credit }) {
  if (!credit) return null;

  if (credit.source === 'user') {
    return (
      <p className="px-3 py-1.5 text-[11px] text-muted-foreground bg-muted/50 text-right" dir="rtl">
        צולם ע״י {credit.author}
      </p>
    );
  }

  const fileUrl = commonsFilePage(url);
  const licUrl = licenseUrl(credit.license);
  return (
    <p className="px-3 py-1.5 text-[11px] text-muted-foreground bg-muted/50" dir="ltr">
      Photo:{' '}
      {fileUrl ? <a href={fileUrl} target="_blank" rel="noopener noreferrer" className="underline">{credit.author}</a> : credit.author}
      {' · '}
      {licUrl ? <a href={licUrl} target="_blank" rel="noopener noreferrer" className="underline">{credit.license}</a> : credit.license}
      {' · Wikimedia Commons'}
    </p>
  );
}
