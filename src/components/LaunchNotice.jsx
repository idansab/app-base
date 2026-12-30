import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Camera } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { PopupBackdrop, PopupPanel } from '@/components/common/Popup';
import useBodyScrollLock from '@/hooks/useBodyScrollLock';
import { acceptNotice, isNoticeAccepted, isNoticePath } from '@/lib/launchNotice';

function NoticeDialog({ onAccept }) {
  useBodyScrollLock();
  const buttonRef = useRef(null);

  useEffect(() => {
    buttonRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') onAccept();
      // the button is the only control, so focus stays on it
      if (e.key === 'Tab') {
        e.preventDefault();
        buttonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onAccept]);

  return (
    <PopupBackdrop
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="launch-notice-title"
      aria-describedby="launch-notice-text"
      dir="rtl"
    >
      <PopupPanel className="w-full max-w-sm max-h-[90dvh] overflow-y-auto rounded-3xl bg-card p-6 text-center text-foreground shadow-xl">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-primary">
          <Camera size={26} aria-hidden="true" />
        </div>
        <h2 id="launch-notice-title" className="text-xl font-bold">האתר בתקופת הרצה</h2>
        <div id="launch-notice-text" className="mt-3 space-y-2 text-sm leading-relaxed text-muted-foreground">
          <p>
            אנחנו עדיין אוספים תמונות אמיתיות מהמקומות. בינתיים, חלק מהתמונות הן להמחשה בלבד
            ואינן מציגות את המקום עצמו, וייתכן שחלק מהפרטים חסרים.
          </p>
          <p>ביקרת במקום וצילמת? נשמח שתוסיף תמונה מעמוד המקום.</p>
        </div>
        <button
          ref={buttonRef}
          type="button"
          onClick={onAccept}
          className="mt-6 w-full rounded-2xl bg-green-700 px-4 py-3 font-medium text-white hover:bg-green-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-700 focus-visible:ring-offset-2"
        >
          הבנתי, אפשר להמשיך
        </button>
      </PopupPanel>
    </PopupBackdrop>
  );
}

/** Shown once per browser, until the visitor approves it. */
export default function LaunchNotice() {
  const { pathname } = useLocation();
  const [accepted, setAccepted] = useState(() => isNoticeAccepted());

  return (
    <AnimatePresence>
      {!accepted && isNoticePath(pathname) && (
        <NoticeDialog
          onAccept={() => {
            acceptNotice();
            setAccepted(true);
          }}
        />
      )}
    </AnimatePresence>
  );
}
