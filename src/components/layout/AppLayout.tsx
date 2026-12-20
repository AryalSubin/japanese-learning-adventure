import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useOutlet } from 'react-router';
import { AnimatePresence } from 'motion/react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Icon } from '../shared/Icon';
import { Coins, Loading, ProgressBar } from '../shared/Bits';
import { Dialog } from '../shared/Dialog';
import { ErrorBoundary } from '../shared/ErrorBoundary';
import { CelebrationLayer, ToastLayer } from '../rewards/CelebrationLayer';
import { useGameState, useLevel, useSettingsLoaded } from '../../hooks/useLiveData';
import { useUiStore } from '../../stores/uiStore';
import { audioService, moodForPath } from '../../services/audioService';
import { InstallCard } from './InstallCard';
import { SoundToggle } from './SoundToggle';
import { UnlockNote, WelcomeGuide } from './Guide';
import { FEATURES, SECTIONS, featureForHubPath, featuresIn, sectionForPath } from '../../app/features';
import { featureActions, useFeatures } from '../../hooks/useFeatures';
import { gsap, motionLevel } from '../../motion/gsap';
import { useGlide } from '../../motion/useGlide';
import { PageShell, navFx } from '../../motion/PageShell';
import { InkCurtain } from '../../motion/InkCurtain';
import { InteractionFX } from '../../motion/InteractionFX';
import { PaperBackdrop } from '../../motion/PaperBackdrop';
import { KeyboardLayer } from '../../motion/Keyboard';
import { PetBuddy } from '../../features/pets/PetBuddy';

const INTRO = { ja: 'かなのたび', en: 'Kana Quest' };
import { preloadPages } from '../../app/preload';
import './layout.css';

/** Pages that share this key are the same screen (a lesson id, a reading id…). */
const pageKey = (pathname: string) => pathname.split('/').slice(0, 3).join('/');

/**
 * Keeps the page an exiting wrapper was created with. Without this the
 * router renders the *next* page inside the wrapper that is fading out, so
 * the new page flashes, vanishes, then enters again.
 */
function FrozenOutlet() {
  const outlet = useOutlet();
  const [frozen] = useState(outlet);
  return frozen;
}

export function AppLayout() {
  const location = useLocation();
  const focusMode = useUiStore((s) => s.focusMode);
  // The path of the page actually on screen. It trails `location` while the
  // previous page fades out, so things around the page change with it.
  const [shownPath, setShownPath] = useState(location.pathname);
  const latestPath = useRef(location.pathname);
  // Decide how this page change should look before the old page starts leaving.
  if (pageKey(latestPath.current) !== pageKey(location.pathname)) navFx.plan(latestPath.current, location.pathname);
  latestPath.current = location.pathname;

  useEffect(() => {
    // Same screen, different detail (no exit animation runs).
    if (pageKey(location.pathname) === pageKey(shownPath)) setShownPath(location.pathname);
  }, [location.pathname, shownPath]);

  useEffect(() => preloadPages(), []);

  // The page's colour wash follows the section on screen.
  useEffect(() => {
    document.documentElement.dataset.section = sectionForPath(shownPath);
  }, [shownPath]);

  const onPageExited = () => {
    // Scroll and focus move once the old page is gone, never while it is still visible.
    window.scrollTo(0, 0);
    document.getElementById('main')?.focus({ preventScroll: true });
    setShownPath(latestPath.current);
  };

  return (
    <div className={`app-shell ${focusMode ? 'focus-mode' : ''}`}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <PaperBackdrop />
      <AudioSync />
      <FeatureSync />
      {/* Always mounted so it can slide away during lessons instead of vanishing. */}
      <Rail hidden={focusMode} />
      <TopBar />
      <main id="main" className="app-main" tabIndex={-1}>
        {!focusMode && <SectionTabs path={shownPath} />}
        <ErrorBoundary resetKey={location.pathname}>
          <AnimatePresence mode="wait" initial={false} onExitComplete={onPageExited}>
            <PageShell key={pageKey(location.pathname)}>
              <Suspense fallback={<Loading />}>
                <FrozenOutlet />
              </Suspense>
            </PageShell>
          </AnimatePresence>
        </ErrorBoundary>
      </main>
      <InkCurtain intro={INTRO} />
      <InteractionFX />
      <KeyboardLayer />
      <PetBuddy />
      <BottomNav hidden={focusMode} />
      <WelcomeGuide />
      <UnlockNote />
      <CelebrationLayer />
      <ToastLayer />
      <InstallCard />
      <UpdatePrompt />
    </div>
  );
}

function useSectionNav() {
  const features = useFeatures();
  const location = useLocation();
  const current = sectionForPath(location.pathname);
  const items = SECTIONS.filter((s) => features.isSectionVisible(s.id)).map((s) => ({
    ...s,
    href: features.sectionHome(s.id) ?? '/',
    active: s.id === current,
    hasNew: features.sectionHasNew(s.id),
  }));
  return items;
}

function NewDot() {
  return (
    <span className="nav-new-dot" aria-label="new">
      <span aria-hidden="true" />
    </span>
  );
}

function Rail({ hidden }: { hidden: boolean }) {
  const items = useSectionNav();
  const listRef = useRef<HTMLUListElement>(null);
  const glideRef = useRef<HTMLSpanElement>(null);
  const active = items.find((n) => n.active)?.id ?? '';
  useGlide(listRef, glideRef, '.rail-item.active', `${active}|${items.length}`);
  useNavEntrance(listRef, items.map((n) => n.id));
  return (
    <nav className="app-rail" aria-label="Main" inert={hidden}>
      <Link to="/" className="rail-logo" aria-label="Kana Quest home">
        <span className="kana" aria-hidden="true">
          か
        </span>
      </Link>
      <ul ref={listRef} data-roving="y">
        <span ref={glideRef} className="rail-glide" aria-hidden="true" />
        {items.map((n) => (
          <li key={n.id} data-nav={n.id}>
            <Link to={n.href} className={`rail-item ${n.active ? 'active' : ''}`} aria-current={n.active ? 'page' : undefined} data-section={n.id}>
              <span className="rail-icon">
                <Icon name={n.icon} />
                {n.hasNew && <NewDot />}
              </span>
              <span className="rail-label">{n.label}</span>
              <span className="rail-ja kana" lang="ja" aria-hidden="true">
                {n.ja}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function BottomNav({ hidden }: { hidden: boolean }) {
  const items = useSectionNav();
  const navRef = useRef<HTMLElement>(null);
  const glideRef = useRef<HTMLSpanElement>(null);
  const active = items.find((n) => n.active)?.id ?? '';
  useGlide(navRef, glideRef, '.bottom-nav-item.active .rail-icon', `${active}|${items.length}`, { padX: 16, padY: 5 });
  useNavEntrance(navRef, items.map((n) => n.id));
  return (
    <nav className="bottom-nav" aria-label="Main" ref={navRef} inert={hidden} data-roving="x">
      <span ref={glideRef} className="bottom-glide" aria-hidden="true" />
      {items.map((n) => (
        <Link key={n.id} to={n.href} className={`bottom-nav-item ${n.active ? 'active' : ''}`} aria-current={n.active ? 'page' : undefined} data-section={n.id} data-nav={n.id}>
          <span className="rail-icon">
            <Icon name={n.icon} />
            {n.hasNew && <NewDot />}
          </span>
          <span>{n.label}</span>
        </Link>
      ))}
    </nav>
  );
}

/** A section that opens while the app is running grows into the nav instead of popping in. */
function useNavEntrance(containerRef: React.RefObject<HTMLElement | null>, ids: string[]) {
  const known = useRef<Set<string> | null>(null);
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (known.current && motionLevel() !== 'minimal') {
      const added = ids.filter((id) => !known.current!.has(id));
      added.forEach((id, i) => {
        const node = el.querySelector(`[data-nav="${id}"]`);
        if (!node) return;
        if (motionLevel() === 'full') {
          gsap.fromTo(node, { opacity: 0, scale: 0.4, filter: 'blur(6px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.7, delay: 0.15 + i * 0.08, ease: 'back.out(2.2)', clearProps: 'filter,transform' });
        } else {
          gsap.fromTo(node, { opacity: 0 }, { opacity: 1, duration: 0.3 });
        }
      });
    }
    known.current = new Set(ids);
  }, [containerRef, ids.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** The pages inside the current section, plus what will open here next. */
/**
 * The section tabs stay at the top of the screen: they tuck away while you
 * scroll down to read, and glide back the moment you scroll up.
 */
function useHeadroom(ref: React.RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    const el = ref.current;
    if (!active || !el) return;
    let lastY = window.scrollY;
    let travel = 0;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const dy = y - lastY;
      lastY = y;
      // A little travel in one direction before reacting, so small jiggles don't flicker it.
      travel = Math.sign(dy) === Math.sign(travel) ? travel + dy : dy;
      el.classList.toggle('is-stuck', y > 24);
      if (y < 80 || travel < -10) el.classList.remove('is-tucked');
      else if (travel > 24) el.classList.add('is-tucked');
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    // Tabbing to a tab brings the bar back.
    const onFocus = () => el.classList.remove('is-tucked');
    window.addEventListener('scroll', onScroll, { passive: true });
    el.addEventListener('focusin', onFocus);
    update();
    return () => {
      window.removeEventListener('scroll', onScroll);
      el.removeEventListener('focusin', onFocus);
      cancelAnimationFrame(frame);
      el.classList.remove('is-tucked', 'is-stuck');
    };
  }, [ref, active]);
}

function SectionTabs({ path }: { path: string }) {
  const features = useFeatures();
  const navRef = useRef<HTMLElement>(null);
  const glideRef = useRef<HTMLSpanElement>(null);
  const isHub = Boolean(featureForHubPath(path)) || path.startsWith('/writing');
  const section = sectionForPath(path);
  const show = isHub && featuresIn(section).length >= 2 && features.loaded;
  useGlide(navRef, glideRef, '.section-tab.active', `${path}|${features.unlocked.size}|${show}`, { resetKey: section });
  useHeadroom(navRef, show);
  if (!show) return null;
  // Open pages first, then what will open here later.
  const all = featuresIn(section).sort((a, b) => Number(features.unlocked.has(b.id)) - Number(features.unlocked.has(a.id)));
  const sectionInfo = SECTIONS.find((s) => s.id === section)!;
  return (
    <nav className="section-tabs" aria-label={`${sectionInfo.label} pages`} ref={navRef} data-roving="x">
      <span ref={glideRef} className="section-glide" aria-hidden="true" />
      {all.map((f) =>
        features.unlocked.has(f.id) ? (
          <NavLink key={f.id} to={f.to} end={f.to !== '/writing'} className="section-tab">
            <Icon name={f.icon} size={18} />
            <span>{f.label}</span>
            {features.fresh.has(f.id) && <span className="section-tab-new">New</span>}
          </NavLink>
        ) : (
          <span key={f.id} className="section-tab is-locked" title={`Opens after ${f.unlockAt} lesson${f.unlockAt === 1 ? '' : 's'}`}>
            <span className="section-tab-lock">
              <Icon name="lock" size={16} />
            </span>
            <span>{f.label}</span>
            <span className="section-tab-when">
              {f.unlockAt - features.lessonsCompleted} lesson{f.unlockAt - features.lessonsCompleted === 1 ? '' : 's'} to go
            </span>
          </span>
        ),
      )}
    </nav>
  );
}

/** Starts unlock tracking and clears a feature's "New" dot once it is opened. */
function FeatureSync() {
  const features = useFeatures();
  const location = useLocation();
  const tracking = useSettingsLoaded();
  const ready = features.loaded && tracking?.featuresSeen && tracking.featuresAnnounced;

  useEffect(() => {
    if (features.loaded && tracking && !(tracking.featuresSeen && tracking.featuresAnnounced)) {
      void featureActions.initialise(features.unlocked, features.lessonsCompleted);
    }
  }, [features.loaded, features.unlocked, features.lessonsCompleted, tracking]);

  useEffect(() => {
    if (!ready) return;
    const first = '/' + (location.pathname.split('/')[1] ?? '');
    const opened = FEATURES.filter((f) => f.to === first && features.fresh.has(f.id)).map((f) => f.id);
    if (opened.length > 0) void featureActions.markSeen(opened);
  }, [location.pathname, ready, features.fresh]);

  return null;
}

function TopBar() {
  const level = useLevel();
  const state = useGameState();
  const focusMode = useUiStore((s) => s.focusMode);
  const online = useOnline();
  // Coins are spent on pets, so they appear with the Pets page.
  const showCoins = useFeatures().unlocked.has('pets');
  return (
    <header className="app-topbar">
      <span className={`topbar-title kana ${focusMode ? 'is-hidden' : ''}`} lang="ja" title="kana no tabi: the kana journey" aria-hidden={focusMode}>
        かなのたび
      </span>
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
        {state && showCoins && <Coins amount={state.coins} />}
        <SoundToggle />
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
