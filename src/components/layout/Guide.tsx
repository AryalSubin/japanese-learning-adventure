import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Dialog } from '../shared/Dialog';
import { Icon } from '../shared/Icon';
import { useFeatures, featureActions } from '../../hooks/useFeatures';
import { useCompletedLessons } from '../../hooks/useLiveData';
import { recommendedLesson } from '../../services/progression';
import { SECTIONS, featureForHubPath, getSection } from '../../app/features';
import { useUiStore } from '../../stores/uiStore';
import { InkWord } from '../../motion/InkWord';
import { gsap, motionLevel, useGSAP } from '../../motion/gsap';
import { flyToNav } from '../../motion/flight';
import { useCurtainClear } from '../../motion/InkCurtain';
import './guide.css';

/** Pages where a pop-up is welcome: hubs, never in the middle of a lesson or quiz. */
function useOnHubPage(): boolean {
  const { pathname } = useLocation();
  const focusMode = useUiStore((s) => s.focusMode);
  return !focusMode && (pathname === '/' || Boolean(featureForHubPath(pathname)));
}

interface Step {
  title: string;
  body: React.ReactNode;
}

function GrowStep() {
  const features = useFeatures();
  return (
    <>
      <p>Start with Home and Learn. Practice, Read and more open as you finish lessons, so nothing appears before you are ready for it.</p>
      <ul className="guide-sections">
        {SECTIONS.map((s) => {
          const open = features.isSectionVisible(s.id);
          return (
            <li key={s.id} className={open ? 'is-open' : ''}>
              <span className="guide-section-icon">
                <Icon name={open ? s.icon : 'lock'} />
              </span>
              <span>{s.label}</span>
            </li>
          );
        })}
      </ul>
      <p className="small text-soft">
        When something new opens, it gets a <span className="guide-new-sample">New</span> dot so you know where to find it.
      </p>
    </>
  );
}

const STEPS: Step[] = [
  {
    title: 'Welcome to Kana Quest',
    body: (
      <>
        <InkWord text="ようこそ" seal="はじめ" />
        <p>
          You will learn to read Japanese from zero. No experience needed: your first lesson teaches five characters, <span lang="ja">あいうえお</span>, in about five minutes.
        </p>
      </>
    ),
  },
  {
    title: 'How a lesson works',
    body: (
      <>
        <ol className="guide-steps">
          <li>
            <span className="guide-step-icon">
              <Icon name="eye" />
            </span>
            <span>
              <strong>Meet</strong> a few characters, hear them and see a memory hint.
            </span>
          </li>
          <li>
            <span className="guide-step-icon">
              <Icon name="shuffle" />
            </span>
            <span>
              <strong>Match</strong> them up to warm up.
            </span>
          </li>
          <li>
            <span className="guide-step-icon">
              <Icon name="check" />
            </span>
            <span>
              <strong>Quiz</strong>: get 80% to open the next lesson. You can retry as often as you like.
            </span>
          </li>
        </ol>
      </>
    ),
  },
  { title: 'The app grows with you', body: <GrowStep /> },
  {
    title: 'Saved on this device',
    body: (
      <p>
        No account and no sign-in. Your progress is saved in this browser and everything works offline. You can export a backup any time from <strong>You → Settings</strong>.
      </p>
    ),
  },
];

/** Each step slides in from the side it was reached from; lists inside it follow one by one. */
function GuideBody({ children, direction, first }: { children: React.ReactNode; direction: number; first: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const level = motionLevel();
      if (level === 'minimal') return;
      const blocks = gsap.utils.toArray<HTMLElement>(':scope > *:not(.ink-word)', ref.current);
      if (level === 'reduced') {
        gsap.fromTo(blocks, { opacity: 0 }, { opacity: 1, duration: 0.25 });
        return;
      }
      const tl = gsap.timeline();
      tl.fromTo(blocks, { x: 36 * direction, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, stagger: 0.06, ease: 'expo.out', delay: first ? 0.15 : 0 });
      const items = ref.current?.querySelectorAll('.guide-steps li, .guide-sections li');
      if (items?.length) {
        tl.fromTo(items, { y: 14, opacity: 0, scale: 0.9 }, { y: 0, opacity: 1, scale: 1, duration: 0.55, stagger: 0.07, ease: 'back.out(1.8)' }, 0.12);
        const locks = ref.current?.querySelectorAll('.guide-sections li:not(.is-open) .guide-section-icon svg');
        if (locks?.length) tl.to(locks, { keyframes: { rotate: [0, -16, 12, -6, 0] }, duration: 0.6, stagger: 0.08, ease: 'none' }, '-=0.1');
      }
    },
    { scope: ref },
  );
  return (
    <div className="guide-body" ref={ref}>
      {children}
    </div>
  );
}

/** A short tour, shown once, the first time someone opens the app. */
export function WelcomeGuide() {
  const features = useFeatures();
  const onHub = useOnHubPage();
  const completed = useCompletedLessons();
  const navigate = useNavigate();
  const [step, setStepRaw] = useState(0);
  const direction = useRef(1);
  const setStep = (n: number) => {
    direction.current = n >= step ? 1 : -1;
    setStepRaw(n);
  };
  // Closes the moment it is dismissed; the save catches up in the background.
  const [closed, setClosed] = useState(false);
  // Wait for the ink curtain to drain so the curtain and the guide don't compete.
  const stageClear = useCurtainClear();
  const open = features.loaded && !features.onboardingDone && onHub && !closed && stageClear;
  const last = step === STEPS.length - 1;

  // Once saved as done, get ready for "Show the welcome guide again".
  useEffect(() => {
    if (features.onboardingDone && closed) {
      setClosed(false);
      setStepRaw(0);
    }
  }, [features.onboardingDone, closed]);

  const finish = (start: boolean) => {
    setClosed(true);
    void featureActions.finishOnboarding();
    if (start && completed) {
      const lesson = recommendedLesson(completed);
      if (lesson) navigate(`/learn/${lesson.id}`);
    }
  };

  const current = STEPS[step]!;
  return (
    <Dialog
      open={open}
      title={current.title}
      onClose={() => finish(false)}
      className="guide-dialog"
      actions={
        <>
          {step > 0 ? (
            <button type="button" className="btn btn-ghost" onClick={() => setStep(step - 1)} data-hotkey="ArrowLeft" data-hint="←">
              Back
            </button>
          ) : (
            <button type="button" className="btn btn-ghost" onClick={() => finish(false)}>
              Skip
            </button>
          )}
          <span className="guide-dots" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
            {STEPS.map((_, i) => (
              <span key={i} className={i === step ? 'is-on' : ''} />
            ))}
          </span>
          {last ? (
            <button type="button" className="btn btn-primary" data-autofocus onClick={() => finish(true)}>
              <Icon name="play" size={16} /> {features.lessonsCompleted > 0 ? 'Continue learning' : 'Start lesson 1'}
            </button>
          ) : (
            <button type="button" className="btn btn-primary" data-autofocus onClick={() => setStep(step + 1)} data-hotkey="ArrowRight" data-hint="→">
              Next
            </button>
          )}
        </>
      }
    >
      <GuideBody key={step} direction={direction.current} first={step === 0}>
        {current.body}
      </GuideBody>
    </Dialog>
  );
}

/** Tells the learner what just opened and where it lives. */
export function UnlockNote() {
  const features = useFeatures();
  const onHub = useOnHubPage();
  const celebrating = useUiStore((s) => s.celebrations.length > 0);
  const navigate = useNavigate();
  const items = features.unannounced;
  const ids = items.map((f) => f.id);
  // Closes the moment it is dismissed; the save catches up in the background.
  const [dismissedKey, setDismissedKey] = useState('');
  const stageClear = useCurtainClear();
  const open = features.loaded && features.onboardingDone && onHub && !celebrating && stageClear && items.length > 0 && dismissedKey !== ids.join('|');
  const listRef = useRef<HTMLUListElement>(null);
  const dismiss = () => {
    // Measure before the dialog leaves, then let each icon fly to its section.
    const sources = items
      .map((f) => ({ el: listRef.current?.querySelector<HTMLElement>(`[data-feature="${f.id}"]`), section: f.section }))
      .filter((s): s is { el: HTMLElement; section: typeof s.section } => Boolean(s.el));
    flyToNav(sources);
    setDismissedKey(ids.join('|'));
    void featureActions.markAnnounced(ids);
  };

  useGSAP(
    () => {
      if (!open) return;
      const level = motionLevel();
      if (level === 'minimal') return;
      // Wait one frame for the dialog's portal to mount the list.
      const id = requestAnimationFrame(() => {
        const list = listRef.current;
        if (!list) return;
        const icons = list.querySelectorAll('.unlock-icon');
        const texts = list.querySelectorAll('.unlock-text');
        if (level === 'reduced') {
          gsap.fromTo([...icons, ...texts], { opacity: 0 }, { opacity: 1, duration: 0.3, stagger: 0.04 });
          return;
        }
        const tl = gsap.timeline({ delay: 0.12 });
        icons.forEach((icon, i) => {
          const at = i * 0.16;
          tl.fromTo(icon, { opacity: 0, scale: 1.8, rotate: -18 }, { opacity: 1, scale: 0.9, rotate: -3, duration: 0.2, ease: 'power3.in' }, at);
          tl.to(icon, { scale: 1, rotate: 0, duration: 0.55, ease: 'elastic.out(1, 0.45)' }, at + 0.2);
          const ring = icon.querySelector('.unlock-ripple');
          if (ring) tl.fromTo(ring, { scale: 0.7, opacity: 0.6 }, { scale: 1.9, opacity: 0, duration: 0.7, ease: 'expo.out', immediateRender: false }, at + 0.2);
          tl.fromTo(texts[i]!, { x: 14, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5, ease: 'expo.out' }, at + 0.12);
        });
      });
      return () => cancelAnimationFrame(id);
    },
    { dependencies: [open, ids.join('|')] },
  );

  return (
    <Dialog
      open={open}
      title={items.length === 1 ? `New: ${items[0]!.label}` : `${items.length} new things to explore`}
      onClose={dismiss}
      className="unlock-dialog"
      actions={
        items.length === 1 ? (
          <>
            <button type="button" className="btn btn-ghost" onClick={dismiss}>
              Later
            </button>
            <button
              type="button"
              className="btn btn-primary"
              data-autofocus
              onClick={() => {
                dismiss();
                navigate(items[0]!.to);
              }}
            >
              Open {items[0]!.label}
            </button>
          </>
        ) : (
          <button type="button" className="btn btn-primary" data-autofocus onClick={dismiss}>
            Got it
          </button>
        )
      }
    >
      <p className="small text-soft">You unlocked {items.length === 1 ? 'this' : 'these'} by finishing lessons.</p>
      <ul className="unlock-list" ref={listRef}>
        {items.map((f) => (
          <li key={f.id}>
            <button
              type="button"
              className="unlock-item"
              onClick={() => {
                dismiss();
                navigate(f.to);
              }}
            >
              <span className="unlock-icon" data-feature={f.id}>
                <span className="unlock-ripple" aria-hidden="true" />
                <Icon name={f.icon} size={24} />
              </span>
              <span className="unlock-text">
                <strong>{f.label}</strong>
                <span className="small text-soft">{f.blurb}</span>
                <span className="unlock-where small">
                  Find it in <strong>{getSection(f.section).label}</strong>
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
