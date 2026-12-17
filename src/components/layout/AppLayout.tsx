import { Suspense, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Icon, type IconName } from '../shared/Icon';
import { Coins, Loading, ProgressBar } from '../shared/Bits';
import { Dialog } from '../shared/Dialog';
import { ErrorBoundary } from '../shared/ErrorBoundary';
import { CelebrationLayer, ToastLayer } from '../rewards/CelebrationLayer';
import { useGameState, useLevel, useSettingsLoaded } from '../../hooks/useLiveData';
import { useUiStore } from '../../stores/uiStore';
import { audioService, moodForPath } from '../../services/audioService';
import { pageTransition } from '../shared/motionPresets';
import { InstallCard } from './InstallCard';
import './layout.css';

interface NavItem {
  to: string;
  label: string;
  ja: string;
  icon: IconName;
  primary: boolean;
}

/** Japanese subtitles use only kana the learner will be able to read. */
export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', label: 'Home', ja: 'いえ', icon: 'home', primary: true },
  { to: '/learn', label: 'Learn', ja: 'まなぶ', icon: 'learn', primary: true },
  { to: '/practice', label: 'Practice', ja: 'れんしゅう', icon: 'practice', primary: true },
  { to: '/read', label: 'Read', ja: 'よむ', icon: 'book', primary: true },
  { to: '/flashcards', label: 'Flashcards', ja: 'カード', icon: 'cards', primary: false },
  { to: '/daily', label: 'Daily', ja: 'まいにち', icon: 'sun', primary: false },
  { to: '/adventure', label: 'Map', ja: 'ちず', icon: 'map', primary: false },
  { to: '/writing', label: 'Writing', ja: 'かく', icon: 'brush', primary: false },
  { to: '/chart', label: 'Chart', ja: 'ひょう', icon: 'chart', primary: false },
  { to: '/progress', label: 'Progress', ja: 'きろく', icon: 'progress', primary: false },
  { to: '/collection', label: 'Pets & items', ja: 'なかま', icon: 'paw', primary: false },
  { to: '/settings', label: 'Settings', ja: 'せってい', icon: 'settings', primary: false },
];

export function AppLayout() {
  const location = useLocation();
  const focusMode = useUiStore((s) => s.focusMode);
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => setMoreOpen(false), [location.pathname]);
  useEffect(() => {
    document.getElementById('main')?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className={`app-shell ${focusMode ? 'focus-mode' : ''}`}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <AudioSync />
      {!focusMode && <Rail />}
      <TopBar />
      <main id="main" className="app-main" tabIndex={-1}>
        <ErrorBoundary resetKey={location.pathname}>
          <Suspense fallback={<Loading />}>
            <AnimatePresence mode="wait">
              <motion.div key={location.pathname.split('/').slice(0, 3).join('/')} variants={pageTransition} initial="initial" animate="animate" exit="exit">
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </Suspense>
        </ErrorBoundary>
      </main>
      <nav className="bottom-nav" aria-label="Main">
        {NAV_ITEMS.filter((n) => n.primary).map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === '/'} className="bottom-nav-item">
            <Icon name={n.icon} />
            <span>{n.label}</span>
          </NavLink>
        ))}
        <button type="button" className="bottom-nav-item" onClick={() => setMoreOpen(true)} aria-haspopup="dialog">
          <Icon name="more" />
          <span>More</span>
        </button>
      </nav>
      <Dialog open={moreOpen} title="More" onClose={() => setMoreOpen(false)}>
        <div className="more-grid">
          {NAV_ITEMS.filter((n) => !n.primary).map((n) => (
            <NavLink key={n.to} to={n.to} className="more-item">
              <Icon name={n.icon} size={26} />
              <span>{n.label}</span>
              <span className="kana small text-faint">{n.ja}</span>
            </NavLink>
          ))}
        </div>
      </Dialog>
      <CelebrationLayer />
      <ToastLayer />
      <InstallCard />
      <UpdatePrompt />
    </div>
  );
}

function Rail() {
  return (
    <nav className="app-rail" aria-label="Main">
      <NavLink to="/" className="rail-logo" aria-label="Kana Quest home">
        <span className="kana" aria-hidden="true">
          か
        </span>
      </NavLink>
      <ul>
        {NAV_ITEMS.map((n) => (
          <li key={n.to}>
            <NavLink to={n.to} end={n.to === '/'} className="rail-item">
              <Icon name={n.icon} />
              <span className="rail-label">{n.label}</span>
              <span className="rail-ja kana" lang="ja" aria-hidden="true">
                {n.ja}
              </span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function TopBar() {
  const level = useLevel();
  const state = useGameState();
  const focusMode = useUiStore((s) => s.focusMode);
  const online = useOnline();
  return (
    <header className="app-topbar">
      {focusMode ? <span /> : <span className="topbar-title kana" lang="ja" title="kana no tabi: the kana journey">かなのたび</span>}
      <div className="topbar-stats">
        {!online && (
          <span className="chip" title="You are offline. Everything still works and is saved on this device.">
            <Icon name="wifiOff" size={16} /> Offline
          </span>
        )}
        {state && state.streakCurrent > 0 && (
          <span className="chip chip-shu" title={`${state.streakCurrent}-day streak`}>
            <Icon name="flame" size={16} /> {state.streakCurrent}
          </span>
        )}
        {level && (
          <div className="topbar-level" title={`${level.intoLevel} / ${level.needed} XP to the next level`}>
            <span className="level-badge">Lv {level.level}</span>
            <div className="topbar-xp">
              <ProgressBar value={level.intoLevel} max={level.needed} variant="xp" label={`Level ${level.level} progress`} />
            </div>
          </div>
        )}
        {state && <Coins amount={state.coins} />}
      </div>
    </header>
  );
}

function useOnline(): boolean {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

/** Keeps the audio engine in sync with stored settings and the current page. */
function AudioSync() {
  const settings = useSettingsLoaded();
  const location = useLocation();

  useEffect(() => {
    const unlock = () => audioService.unlock();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    if (!settings) return;
    audioService.configure({
      masterMute: settings.masterMute,
      sfxVolume: settings.sfxVolume,
      musicVolume: settings.musicVolume,
      musicEnabled: settings.musicEnabled,
    });
    document.documentElement.dataset.animation = settings.animationLevel;
  }, [settings]);

  useEffect(() => {
    if (!settings) return;
    audioService.setMood(settings.musicMood === 'auto' ? moodForPath(location.pathname) : settings.musicMood);
  }, [location.pathname, settings]);

  return null;
}

/** Offers to reload when a new version of the app has been downloaded. */
function UpdatePrompt() {
  const toast = useUiStore((s) => s.toast);
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisterError: (error) => console.warn('Service worker registration failed', error),
  });

  useEffect(() => {
    if (offlineReady) {
      toast('Ready to work offline. Everything you need is saved on this device.');
      setOfflineReady(false);
    }
  }, [offlineReady, setOfflineReady, toast]);

  return (
    <Dialog
      open={needRefresh}
      title="Update available"
      onClose={() => setNeedRefresh(false)}
      actions={
        <>
          <button type="button" className="btn btn-secondary" onClick={() => setNeedRefresh(false)}>
            Later
          </button>
          <button type="button" className="btn btn-primary" onClick={() => void updateServiceWorker(true)}>
            Update now
          </button>
        </>
      }
    >
      <p>A new version of the app is ready. Your progress is stored separately and will not be affected.</p>
    </Dialog>
  );
}
