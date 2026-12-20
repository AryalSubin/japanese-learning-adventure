import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Dialog } from '../components/shared/Dialog';
import { useFeatures } from '../hooks/useFeatures';
import { SECTIONS, type SectionId } from '../app/features';
import { burst, lastPointer } from './InteractionFX';
import { gsap, motionLevel } from './gsap';
import { useUiStore } from '../stores/uiStore';
import './keyboard.css';

/**
 * Everything works from the keyboard.
 *
 *  - Any visible button or link can take a key with `data-hotkey="ArrowRight Enter"`
 *    (space-separated). The first visible, enabled match is clicked. Pages
 *    show the key on the button itself, but only while the keyboard is in use.
 *  - `g` then a letter goes to a section: h Home, l Learn, p Practice, r Read, y You.
 *  - `?` lists every shortcut.
 *  - Arrow keys move along the navigation (`data-roving="x" | "y"`).
 *  - Pressing Enter or Space on a control gives the same ink burst as a tap.
 */

const SECTION_KEYS: Record<string, SectionId> = { h: 'home', l: 'learn', p: 'practice', r: 'read', y: 'you' };

const isTyping = (el: Element | null) =>
  el instanceof HTMLInputElement
    ? !['checkbox', 'radio', 'range', 'button', 'submit'].includes(el.type)
    : el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement || (el as HTMLElement | null)?.isContentEditable === true;

const isControl = (el: Element | null) => Boolean(el?.closest('a[href], button, [role="button"], summary, input, select, textarea'));

const visible = (el: HTMLElement) => {
  if ((el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true' || el.closest('[inert]')) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
};

/** Normalise a key so `data-hotkey` can say "Enter", "ArrowRight", "1", "Space", "Escape". */
const keyName = (e: KeyboardEvent) => (e.key === ' ' ? 'Space' : e.key.length === 1 ? e.key.toLowerCase() : e.key);

/** A dialog that is really open: one that holds focus (a closing one has already given it back). */
function openDialog(): HTMLElement | null {
  const d = document.querySelector<HTMLElement>('[role="dialog"]');
  return d && d.contains(document.activeElement) ? d : null;
}

function findHotkey(key: string): HTMLElement | null {
  // Inside an open dialog only its own keys count.
  const scope = openDialog() ?? document;
  const all = [...scope.querySelectorAll<HTMLElement>('[data-hotkey]')];
  return all.find((el) => el.dataset.hotkey!.split(' ').some((k) => k.toLowerCase() === key.toLowerCase()) && visible(el)) ?? null;
}

function press(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  Object.assign(lastPointer, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
  if (motionLevel() === 'full') {
    gsap.fromTo(el, { scale: 0.94 }, { scale: 1, duration: 0.7, ease: 'elastic.out(1.2, 0.35)', clearProps: 'scale' });
    burst(r.left + r.width / 2, r.top + r.height / 2, el.matches('.btn-primary, .choice') ? 11 : 7);
  }
}

export function KeyboardLayer() {
  const navigate = useNavigate();
  const features = useFeatures();
  const [helpOpen, setHelpOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const pendingTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const goUntil = useRef(0);
  const latest = useRef({ features, navigate });
  latest.current = { features, navigate };

  useEffect(() => {
    const root = document.documentElement;
    const TIP_KEY = 'kq-keyboard-tip';
    const keyboardMode = (on: boolean) => {
      root.classList.toggle('using-keyboard', on);
      // The first time someone reaches for the keyboard, tell them about "?" once.
      if (on && !localStorage.getItem(TIP_KEY)) {
        localStorage.setItem(TIP_KEY, '1');
        useUiStore.getState().toast('Tip: press ? to see every keyboard shortcut.', {
          action: { label: 'Show', run: () => setHelpOpen(true) },
        });
      }
    };
    const endPending = () => {
      clearTimeout(pendingTimer.current);
      setPending(false);
    };

    const onPointer = () => keyboardMode(false);

    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const active = document.activeElement;
      const key = keyName(e);
      if (key === 'Tab' || key.startsWith('Arrow')) keyboardMode(true);
      if (isTyping(active)) return;

      // Enter / Space on a focused control: let the browser click it, and add the tactile response.
      if ((key === 'Enter' || key === 'Space') && isControl(active)) {
        keyboardMode(true);
        const control = active!.closest<HTMLElement>('a[href], button, [role="button"], summary');
        if (control && visible(control) && !e.repeat) press(control);
        return;
      }

      // Arrow keys walk along a navigation strip.
      const strip = active?.closest<HTMLElement>('[data-roving]');
      if (strip && key.startsWith('Arrow')) {
        const axis = strip.dataset.roving;
        const back = axis === 'y' ? 'ArrowUp' : 'ArrowLeft';
        const fwd = axis === 'y' ? 'ArrowDown' : 'ArrowRight';
        if (key === back || key === fwd) {
          const items = [...strip.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')].filter(visible);
          const i = items.indexOf(active as HTMLElement);
          const nextEl = items[(i + (key === fwd ? 1 : -1) + items.length) % items.length];
          if (nextEl) {
            e.preventDefault();
            nextEl.focus();
          }
          return;
        }
      }

      if (e.defaultPrevented) return;

      // g, then a section letter.
      if (performance.now() < goUntil.current) {
        goUntil.current = 0;
        endPending();
        const id = SECTION_KEYS[key];
        if (id) {
          e.preventDefault();
          const { features: f, navigate: go } = latest.current;
          const href = f.isSectionVisible(id) ? f.sectionHome(id) : undefined;
          if (href) go(href);
          return;
        }
      }
      if (key === 'g' && !openDialog()) {
        keyboardMode(true);
        goUntil.current = performance.now() + 1600;
        setPending(true);
        clearTimeout(pendingTimer.current);
        pendingTimer.current = setTimeout(endPending, 1600);
        return;
      }

      if (e.key === '?') {
        e.preventDefault();
        keyboardMode(true);
        setHelpOpen(true);
        return;
      }

      // Page keys declared with data-hotkey.
      const target = findHotkey(key);
      if (target) {
        if (key === 'Space') e.preventDefault();
        keyboardMode(true);
        e.preventDefault();
        press(target);
        target.click();
      }
    };

    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointer, { passive: true });
    const openHelp = () => setHelpOpen(true);
    window.addEventListener('keyboard:help', openHelp);
    return () => {
      window.removeEventListener('keyboard:help', openHelp);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointer);
      clearTimeout(pendingTimer.current);
    };
  }, []);

  return (
    <>
      <div className={`go-hint ${pending ? 'is-open' : ''}`} aria-live="polite" role="status">
        {pending && (
          <>
            <kbd>g</kbd>
            <span className="go-hint-arrow" aria-hidden="true">
              →
            </span>
            {SECTIONS.filter((s) => features.isSectionVisible(s.id)).map((s) => (
              <span key={s.id} className="go-hint-item">
                <kbd>{Object.keys(SECTION_KEYS).find((k) => SECTION_KEYS[k] === s.id)}</kbd> {s.label}
              </span>
            ))}
          </>
        )}
      </div>
      <ShortcutsDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
    </>
  );
}

const GROUPS: { title: string; rows: [string[], string][] }[] = [
  {
    title: 'Anywhere',
    rows: [
      [['Tab'], 'Move to the next control (Shift + Tab goes back)'],
      [['Enter'], 'Open or press what is focused'],
      [['g', 'h'], 'Go Home'],
      [['g', 'l'], 'Go to Learn'],
      [['g', 'p'], 'Go to Practice'],
      [['g', 'r'], 'Go to Read'],
      [['g', 'y'], 'Go to You'],
      [['↑', '↓', '←', '→'], 'Move along the menu you are in'],
      [['Esc'], 'Close a window'],
      [['?'], 'Show these shortcuts'],
    ],
  },
  {
    title: 'Lessons',
    rows: [
      [['→'], 'Next step'],
      [['←'], 'Previous step'],
      [['Enter'], 'Begin, continue or check'],
    ],
  },
  {
    title: 'Quizzes and exercises',
    rows: [
      [['1', '2', '3', '4'], 'Pick an answer'],
      [['Enter'], 'Check, then continue'],
    ],
  },
  {
    title: 'Flashcards',
    rows: [
      [['Space'], 'Flip the card'],
      [['1', '2', '3', '4'], 'Grade how well you knew it'],
      [['←', '→'], 'Previous or next card'],
    ],
  },
];

function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog
      open={open}
      title="Keyboard shortcuts"
      onClose={onClose}
      className="shortcuts-dialog"
      actions={
        <button type="button" className="btn btn-primary" data-autofocus onClick={onClose}>
          Close
        </button>
      }
    >
      <div className="shortcuts">
        {GROUPS.map((g) => (
          <section key={g.title}>
            <h3>{g.title}</h3>
            <dl>
              {g.rows.map(([keys, what]) => (
                <div key={what}>
                  <dt>
                    {keys.map((k, i) => (
                      <kbd key={i}>{k}</kbd>
                    ))}
                  </dt>
                  <dd>{what}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </Dialog>
  );
}
