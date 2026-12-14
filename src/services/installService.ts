import { useSyncExternalStore } from 'react';

/**
 * Tracks whether the app can be installed (added to the home screen / desktop).
 *
 * Chromium browsers (Chrome, Edge, Samsung Internet, Android) fire
 * `beforeinstallprompt`, which we keep so a button can open the real install
 * dialog. iPhone/iPad browsers have no such event: installing is a manual
 * "Share → Add to Home Screen" (Safari, and other browsers since iOS 16.4),
 * so we only show instructions there. Other browsers (e.g. desktop Firefox)
 * can't install web apps and get nothing.
 *
 * Imported from main.tsx so the listener exists before React renders: the
 * event can fire very early and is not repeated.
 */

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type InstallState =
  /** Already running as an installed app. */
  | { kind: 'installed' }
  /** The browser offers an install dialog we can open. */
  | { kind: 'prompt' }
  /** iPhone/iPad: install by hand from the Share menu. */
  | { kind: 'ios'; safari: boolean }
  /** Not installable here (unsupported browser, or criteria not met yet). */
  | { kind: 'unavailable' };

let deferred: BeforeInstallPromptEvent | null = null;
let justInstalled = false;
const listeners = new Set<() => void>();
let snapshot: InstallState = { kind: 'unavailable' };

function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return iosStandalone || window.matchMedia?.('(display-mode: standalone)').matches === true;
}

/** null when not on iPhone/iPad; otherwise whether the browser is Safari. */
function iosBrowser(): { safari: boolean } | null {
  if (typeof navigator === 'undefined') return null;
  const ua = navigator.userAgent;
  // iPadOS reports a Mac user agent but has touch.
  const iosDevice = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (!iosDevice) return null;
  return { safari: /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua) };
}

function compute(): InstallState {
  if (justInstalled || isStandalone()) return { kind: 'installed' };
  if (deferred) return { kind: 'prompt' };
  const ios = iosBrowser();
  if (ios) return { kind: 'ios', safari: ios.safari };
  return { kind: 'unavailable' };
}

function update() {
  const next = compute();
  if (next.kind !== snapshot.kind) {
    snapshot = next;
    listeners.forEach((l) => l());
  }
}

if (typeof window !== 'undefined') {
  snapshot = compute();
  window.addEventListener('beforeinstallprompt', (event) => {
    // Stop Chrome's own mini-infobar; we show our own install card instead.
    event.preventDefault();
    deferred = event as BeforeInstallPromptEvent;
    update();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    justInstalled = true;
    update();
  });
}

/** Opens the browser's install dialog. Resolves to whether the user accepted. */
export async function promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  const event = deferred;
  if (!event) return 'unavailable';
  // An event can only be prompted once.
  deferred = null;
  await event.prompt();
  const { outcome } = await event.userChoice;
  update();
  return outcome;
}

export function useInstallState(): InstallState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => snapshot,
    () => snapshot,
  );
}

const DISMISS_KEY = 'kana-quest:install-card-dismissed';

/** "Not now" hides the card until the next time the app is opened. */
export function isInstallCardDismissed(): boolean {
  try {
    return sessionStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

export function dismissInstallCard(): void {
  try {
    sessionStorage.setItem(DISMISS_KEY, '1');
  } catch {
    // Storage blocked: the card just won't stay dismissed across reloads.
  }
}
