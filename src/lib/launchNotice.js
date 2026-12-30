// One-time "the site is still in its launch period" notice. The approval is kept in this browser only.
// Bump the version in the key to show a new text to everyone again.
const KEY = 'launch-notice-v1';
const ACCEPTED_EVENT = 'launch-notice-accepted';

// Visitors must be able to read these (or sign in) without approving anything first.
const SKIPPED = /^\/(terms|privacy|accessibility|cookies|login|register|signup|admin|admin-login|forgot-password|reset-password)(\/|$)/;

export const isNoticePath = (pathname) => !SKIPPED.test(pathname);

export function isNoticeAccepted(store = globalThis.localStorage) {
  try {
    return store.getItem(KEY) !== null;
  } catch {
    return false;
  }
}

export function acceptNotice(store = globalThis.localStorage) {
  try {
    store.setItem(KEY, new Date().toISOString());
  } catch {
    // storage is blocked: the notice stays closed for this visit only
  }
  globalThis.window?.dispatchEvent(new Event(ACCEPTED_EVENT));
}

/** Calls back when the visitor approves the notice; returns the unsubscribe function. */
export function onNoticeAccepted(callback) {
  window.addEventListener(ACCEPTED_EVENT, callback);
  return () => window.removeEventListener(ACCEPTED_EVENT, callback);
}
