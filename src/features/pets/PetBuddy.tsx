import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { CompanionAvatar } from '../../components/companion/CompanionAvatar';
import { Icon } from '../../components/shared/Icon';
import { useActiveCompanion, useCompletedLessons, useLearnerStats, useSettings } from '../../hooks/useLiveData';
import { useUiStore, type CompanionMood } from '../../stores/uiStore';
import { getItem, getLesson } from '../../curriculum/registry';
import { recommendedLesson } from '../../services/progression';
import { getCompanion } from '../../game/companions/definitions';
import { pickJoke } from '../../game/companions/jokePicker';
import type { Joke, JokeTopic } from '../../game/companions/jokes';
import { useCurtainClear } from '../../motion/InkCurtain';
import { gsap, motionLevel, blur } from '../../motion/gsap';
import { PetBubble } from './PetBubble';
import './pets.css';

/**
 * The small pet that lives along the edge of the screen. It crawls along the
 * bottom, round the corner and up the right-hand side, stops wherever it
 * likes, and now and then tells a joke (Japanese, with English underneath,
 * often about what you're studying), then laughs at it. It cries when you
 * miss an answer, gets surprised, sleepy and soppy. Tap it for a joke; a joke
 * stays while you hover over it. It steps aside while an exercise has its
 * own pet in the corner.
 */

const FIRST_JOKE_MS = 25_000;
/** A new joke on its own only once the last one is five minutes old; tap or "Another" any time. */
const JOKE_GAP_MS = 5 * 60_000;
const SLEEPY_AFTER_MS = 120_000;
/** Crawling speed, px per second. */
const SPEED = 85;
const SIZE = 64;
const SIZE_MOBILE = 52;

type Said = { joke?: Joke; line?: { ja?: string; en: string }; asked: boolean; n: number };

/** What the learner is studying right now, from the page they are on or their next lesson. */
function useTopic(): JokeTopic | undefined {
  const { pathname } = useLocation();
  const completed = useCompletedLessons();
  return useMemo(() => {
    const lessonId = pathname.match(/^\/learn\/([^/]+)/)?.[1];
    const lesson = lessonId ? getLesson(lessonId) : completed ? recommendedLesson(completed) : undefined;
    if (pathname.startsWith('/read')) return Math.random() < 0.5 ? 'vocabulary' : 'grammar';
    return lesson?.moduleId ?? 'hiragana';
  }, [pathname, completed]);
}

/**
 * The pet's track round the screen edge, as one line measured in pixels:
 * along the bottom (left to right), a short turn at the corner, then up the
 * right-hand side. `at(t)` gives where its feet are and which way is down.
 */
function track(size: number) {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const mobile = W <= 760;
  const rail = document.querySelector('.app-rail')?.getBoundingClientRect();
  const nav = mobile ? document.querySelector('.bottom-nav')?.getBoundingClientRect() : undefined;
  const top = document.querySelector('.app-topbar')?.getBoundingClientRect();
  const floor = (nav && nav.top > H / 2 ? nav.top : H) - 6;
  const left = Math.max(rail && rail.right < W / 2 ? rail.right : 0, 0) + size * 0.7;
  const wall = W - 6;
  const ceiling = (top?.bottom ?? 60) + size * 2.2;
  const cornerA = { x: wall - size * 0.55, y: floor };
  const cornerB = { x: wall, y: floor - size * 0.55 };
  const bottomLen = Math.max(0, cornerA.x - left);
  const turnLen = size * 0.8;
  const wallLen = Math.max(0, cornerB.y - ceiling);
  const length = bottomLen + turnLen + wallLen;
  const at = (t: number) => {
    t = Math.max(0, Math.min(length, t));
    if (t <= bottomLen) return { x: left + t, y: floor, rot: 0, edge: 'bottom' as const };
    if (t <= bottomLen + turnLen) {
      const k = (t - bottomLen) / turnLen;
      return { x: cornerA.x + (cornerB.x - cornerA.x) * k, y: cornerA.y + (cornerB.y - cornerA.y) * k, rot: -90 * k, edge: k < 0.5 ? ('bottom' as const) : ('right' as const) };
    }
    return { x: wall, y: cornerB.y - (t - bottomLen - turnLen), rot: -90, edge: 'right' as const };
  };
  // Where it rests by default: the bottom right, just before the corner.
  return { at, length, home: Math.max(0, bottomLen - size * 0.3), W };
}

/** Nudge a speech bubble so all of it is on screen (under the top bar, above the bottom nav). */
function fitBubble(el: HTMLElement | null) {
    if (!el) return;
    el.style.translate = '';
    const keep = el.style.transform;
    el.style.transform = 'none';
    const r = el.getBoundingClientRect();
    el.style.transform = keep;
    const top = (document.querySelector('.app-topbar')?.getBoundingClientRect().bottom ?? 0) + 8;
    const nav = document.querySelector('.bottom-nav')?.getBoundingClientRect();
    const bottom = (nav && nav.top > window.innerHeight / 2 && nav.height ? nav.top : window.innerHeight) - 8;
    const dx = r.left < 8 ? 8 - r.left : r.right > window.innerWidth - 8 ? window.innerWidth - 8 - r.right : 0;
    const dy = r.top < top ? top - r.top : r.bottom > bottom ? bottom - r.bottom : 0;
    if (dx || dy) el.style.translate = `${Math.round(dx)}px ${Math.round(dy)}px`;
    // Its tail can't point at the pet once nudged a long way.
    if (Math.abs(dx) > 40 || Math.abs(dy) > 40) el.dataset.nudged = '';
    else delete el.dataset.nudged;
}

export function PetBuddy() {
  const settings = useSettings();
  const record = useActiveCompanion();
  const stats = useLearnerStats();
  const storeMood = useUiStore((s) => s.companionMood);
  const storeLine = useUiStore((s) => s.companionLine);
  const corners = useUiStore((s) => s.petCorners);
  const focusMode = useUiStore((s) => s.focusMode);
  const { pathname } = useLocation();
  const topic = useTopic();
  const clear = useCurtainClear();

  const [mood, setMood] = useState<CompanionMood>('idle');
  const [said, setSaid] = useState<Said | null>(null);
  const taps = useRef<number[]>([]);
  const lastActive = useRef(Date.now());
  const lastJoke = useRef(Date.now() - JOKE_GAP_MS + FIRST_JOKE_MS);
  /** The edge track, measured once (per walk and on resize), never per frame. */
  const trackRef = useRef<ReturnType<typeof track> | null>(null);
  const measure = () => (trackRef.current = track(window.innerWidth <= 760 ? SIZE_MOBILE : SIZE));
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const hideTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hovering = useRef(false);
  /** A joke is on screen (it stays, and the pet stays put, until it's closed). */
  const jokeOpen = useRef(false);
  const lastJokeSeen = useRef<Joke | null>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const saying = useRef(false);
  saying.current = said !== null;

  const rootRef = useRef<HTMLDivElement>(null);
  const pos = useRef({ t: -1 });
  const walk = useRef<gsap.core.Tween | null>(null);
  /** Stops a crawl and lets the life loop carry on from wherever it got to. */
  const halt = useRef<() => void>(() => walk.current?.kill());

  const known = useMemo(() => {
    const set = new Set<string>();
    stats?.learnedItemIds.forEach((id) => {
      const k = getItem(id)?.kana;
      if (k) [...k].forEach((c) => set.add(c));
    });
    return set;
  }, [stats]);

  const def = record ? getCompanion(record.companionId) : undefined;
  // On the map your pet is already standing at your stop.
  const visible = Boolean(settings.petEnabled && settings.petBuddy && record && def && corners === 0 && !pathname.startsWith('/adventure'));

  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));
  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  /**
   * Close a short line after `ms`, unless you're reading it (hovering or focused).
   * Jokes never close by themselves: they stay until you close them.
   */
  const hideIn = useCallback((ms: number) => {
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      if (hovering.current || jokeOpen.current) return;
      setSaid(null);
    }, ms);
  }, []);



  /**
   * Tell a joke. `fresh`: a new one ("Another", or the last is over five
   * minutes old); otherwise the last joke again, so there's time to get it.
   */
  const tellJoke = useCallback(
    (asked: boolean, fresh = true) => {
      clearTimers();
      halt.current();
      const again = !fresh && lastJokeSeen.current;
      const joke = again ? lastJokeSeen.current! : pickJoke({ topic, known });
      if (!again) lastJoke.current = Date.now();
      lastJokeSeen.current = joke;
      jokeOpen.current = true;
      setSaid((s) => ({ joke, asked, n: (s?.n ?? 0) + 1 }));
      setMood('thinking');
      const punch = again ? 400 : Math.min(1600 + joke.en.length * 22, 3200);
      later(() => setMood('laugh'), punch);
      later(() => setMood('happy'), punch + 1600);
      later(() => setMood('idle'), punch + 3000);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [topic, known],
  );
  const closeJoke = () => {
    jokeOpen.current = false;
    hovering.current = false;
    setSaid(null);
  };

  /** Put the pet at track position t (no re-render: straight to the DOM). */
  const place = useCallback((t: number, facing?: 1 | -1) => {
    const el = rootRef.current;
    if (!el) return;
    const tr = trackRef.current ?? measure();
    pos.current.t = Math.max(0, Math.min(tr.length, t));
    const p = tr.at(pos.current.t);
    el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
    el.style.setProperty('--rot', `${p.rot}deg`);
    el.dataset.edge = p.edge;
    // Speech goes towards the middle of the screen.
    el.dataset.side = p.edge === 'right' || p.x > tr.W / 2 ? 'right' : 'left';
    // High on the wall, speech hangs down instead of up.
    el.dataset.vert = p.y < window.innerHeight / 2 ? 'top' : 'bottom';
    if (facing) el.style.setProperty('--face', String(facing));
    // Moved with something open (tucked away for a lesson, a resize): keep it on screen.
    if (bubbleRef.current) fitBubble(bubbleRef.current);
  }, []);

  // Answers and events elsewhere: mirror the store's mood, with feeling.
  useEffect(() => {
    if (!visible) return;
    const map: Partial<Record<CompanionMood, CompanionMood>> = { sad: 'cry', cheer: 'cheer', happy: 'happy' };
    const m = map[storeMood];
    if (!m) return;
    setMood(m);
    const t = setTimeout(() => setMood('idle'), m === 'cry' ? 2400 : 1600);
    return () => clearTimeout(t);
  }, [storeMood, visible]);
  useEffect(() => {
    if (!visible || !storeLine || jokeOpen.current) return;
    setSaid((s) => ({ line: storeLine, asked: false, n: (s?.n ?? 0) + 1 }));
    hideIn(5000);
  }, [storeLine, visible, hideIn]);

  // A little start of surprise on each new page.
  useEffect(() => {
    if (!visible) return;
    setMood((m) => (m === 'idle' || m === 'sleepy' ? 'surprised' : m));
    const t = setTimeout(() => setMood((m) => (m === 'surprised' ? 'idle' : m)), 700);
    return () => clearTimeout(t);
  }, [pathname, visible]);

  // Place it on first show, and keep it on the edge when the window changes size.
  useEffect(() => {
    if (!visible) return;
    const tr = measure();
    if (pos.current.t < 0) pos.current.t = tr.home;
    place(pos.current.t, 1);
    const onResize = () => {
      measure();
      place(pos.current.t);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [visible, place]);

  // Life: crawl somewhere, stop, maybe tell a joke, rest, crawl again. Sleepy when left alone.
  useEffect(() => {
    if (!visible) return;
    const wake = () => {
      lastActive.current = Date.now();
      setMood((m) => (m === 'sleepy' ? 'surprised' : m));
    };
    window.addEventListener('pointerdown', wake, { passive: true });
    window.addEventListener('keydown', wake);

    const still = focusMode || motionLevel() !== 'full';
    let next: ReturnType<typeof setTimeout>;
    const busy = () => document.hidden || !clear || document.querySelector('[role="dialog"][aria-modal="true"]') || (document.activeElement as HTMLElement | null)?.matches('input, textarea');

    const rest = (ms: number) => {
      next = setTimeout(step, ms);
    };
    const step = () => {
      if (Date.now() - lastActive.current > SLEEPY_AFTER_MS) {
        setMood('sleepy');
        return rest(5000);
      }
      // Don't wander off mid-sentence, or while you're reading it.
      if (saying.current || hovering.current) return rest(2500);
      const wantsJoke = settings.petJokes && !busy() && Date.now() - lastJoke.current > JOKE_GAP_MS && Math.random() < 0.45;
      if (wantsJoke) {
        tellJoke(false);
        return rest(4000);
      }
      if (still) return rest(6000);
      // Crawl a little way, mostly; sometimes a long trek.
      const tr = measure();
      const from = pos.current.t;
      const reach = Math.random() < 0.25 ? tr.length : 380;
      const to = Math.max(0, Math.min(tr.length, from + (Math.random() - 0.5) * 2 * reach));
      if (Math.abs(to - from) < 60) return rest(3000);
      const el = rootRef.current;
      el?.classList.add('is-walking');
      const facing = to > from ? 1 : -1;
      walk.current?.kill();
      walk.current = gsap.to(pos.current, {
        t: to,
        duration: Math.abs(to - from) / SPEED,
        ease: 'none',
        onUpdate: () => place(pos.current.t, facing),
        onComplete: () => {
          el?.classList.remove('is-walking');
          rest(6000 + Math.random() * 14000);
        },
      });
    };
    halt.current = () => {
      if (!walk.current?.isActive()) return;
      walk.current.kill();
      rootRef.current?.classList.remove('is-walking');
      clearTimeout(next);
      rest(4000);
    };
    rest(4000 + Math.random() * 4000);

    return () => {
      clearTimeout(next);
      walk.current?.kill();
      rootRef.current?.classList.remove('is-walking');
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
    };
  }, [visible, focusMode, clear, settings.petJokes, tellJoke, place]);

  // In focus mode, tuck it back to its corner so it's out of the way.
  useEffect(() => {
    if (!visible || !focusMode) return;
    const home = measure().home;
    walk.current?.kill();
    walk.current = gsap.to(pos.current, { t: home, duration: 0.6, ease: 'power2.inOut', onUpdate: () => place(pos.current.t) });
  }, [focusMode, visible, place]);

  useEffect(
    () => () => {
      clearTimers();
      clearTimeout(hideTimer.current);
    },
    [],
  );
  // Tapping anywhere outside the bubble (except the pet, which handles itself) puts it away.
  const open = said !== null;
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Element | null;
      if (!t || t.closest('.pet-buddy-bubble, .pet-buddy-avatar')) return;
      jokeOpen.current = false;
      hovering.current = false;
      setSaid(null);
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  }, [open]);

  // Keep the speech bubble fully on screen, whichever corner the pet is in.
  useLayoutEffect(() => fitBubble(bubbleRef.current), [said?.n]);

  useEffect(() => {
    document.documentElement.classList.toggle('has-buddy', visible);
    return () => document.documentElement.classList.remove('has-buddy');
  }, [visible]);

  if (!visible || !record) return null;

  const onTap = () => {
    const now = Date.now();
    taps.current = [...taps.current.filter((t) => now - t < 1200), now];
    // Three quick pats: it loves you.
    if (taps.current.length >= 3) {
      taps.current = [];
      clearTimers();
      setMood('love');
      // Hearts, but an open joke stays where it is.
      if (!jokeOpen.current) {
        setSaid((s) => ({ line: { ja: 'だいすき ！', en: 'Love you!' }, asked: true, n: (s?.n ?? 0) + 1 }));
        hideIn(3500);
      }
      later(() => setMood('idle'), 2200);
      return;
    }
    if (settings.petJokes) {
      // A joke on screen: tapping the pet puts it away. No joke: the last one
      // again, or a new one once the last is five minutes old.
      if (jokeOpen.current) closeJoke();
      else tellJoke(true, !lastJokeSeen.current || Date.now() - lastJoke.current > JOKE_GAP_MS);
    } else {
      setMood('happy');
      later(() => setMood('idle'), 1200);
    }
  };

  const enter = () => {
    hovering.current = true;
    clearTimeout(hideTimer.current);
  };
  const leave = () => {
    hovering.current = false;
    hideIn(2500);
  };

  const name = record.nickname || def?.name || 'Pet';
  const shown = said?.joke ?? said?.line;

  return (
    <div ref={rootRef} className={`pet-buddy ${focusMode ? 'in-focus' : ''}`} data-edge="bottom" data-side="right">
      <AnimatePresence>
        {shown && (
          <motion.div
            key={said!.n}
            ref={bubbleRef}
            className="pet-buddy-bubble"
            role={said!.asked ? 'status' : undefined}
            onPointerEnter={enter}
            onPointerLeave={leave}
            onFocus={enter}
            onBlur={leave}
            initial={{ opacity: 0, y: 14, scale: 0.85, filter: blur(4) }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: blur(0), transition: { type: 'spring', stiffness: 320, damping: 22 } }}
            exit={{ opacity: 0, y: 8, scale: 0.9, filter: blur(4), transition: { duration: 0.22 } }}
          >
            <PetBubble line={{ ja: shown.ja, en: shown.en }} />
            {said!.joke && (
              <div className="pet-buddy-actions">
                <button type="button" className="pet-buddy-more" onClick={() => tellJoke(true)}>
                  <span lang="ja">もう いっこ</span> · Another
                </button>
                <button
                  type="button"
                  className="pet-buddy-close"
                  onClick={closeJoke}
                  aria-label="Close"
                >
                  <Icon name="close" size={14} />
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <div className="pet-buddy-body">
        <div className="pet-buddy-gait">
        {/* Keyed on the page: a little hop whenever you move. */}
        <motion.button
          key={pathname}
          type="button"
          className="pet-buddy-avatar"
          onClick={onTap}
          aria-label={settings.petJokes ? `${name}: tap for a joke` : `Pat ${name}`}
          initial={{ y: 0 }}
          animate={{ y: [0, -16, 0, -5, 0], transition: { duration: 0.7, ease: 'easeOut' } }}
        >
          <CompanionAvatar companionId={record.companionId} outfitId={record.outfitId} accessoryId={record.accessoryId} mood={mood} size={64} />
        </motion.button>
        </div>
      </div>
    </div>
  );
}
