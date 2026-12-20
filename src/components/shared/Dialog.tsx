import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { lastPointer } from '../../motion/InteractionFX';
import { gsap, motionLevel } from '../../motion/gsap';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { popIn } from './motionPresets';

interface DialogProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  actions?: ReactNode;
  /** Prevent closing via Escape / backdrop (for destructive confirmations in progress). */
  dismissible?: boolean;
  className?: string;
}

/** Accessible modal dialog: focus moves in, Escape closes, focus is restored on close. */
export function Dialog({ open, title, onClose, children, actions, dismissible = true, className }: DialogProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const [origin, setOrigin] = useState({ x: lastPointer.x, y: lastPointer.y });
  useLayoutEffect(() => {
    if (open) setOrigin({ x: lastPointer.x, y: lastPointer.y });
  }, [open]);

  // The panel's contents cascade in after it lands.
  useLayoutEffect(() => {
    if (!open || motionLevel() !== 'full') return;
    const panel = panelRef.current;
    if (!panel) return;
    const parts = [...panel.children];
    const tween = gsap.fromTo(parts, { y: 22, opacity: 0, filter: 'blur(6px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.7, stagger: 0.06, delay: 0.12, ease: 'silk', clearProps: 'transform,opacity,filter' });
    return () => void tween.revert();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const focusable = panel?.querySelector<HTMLElement>('[data-autofocus]') ?? panel?.querySelector<HTMLElement>('button, [href], input, select, textarea');
    (focusable ?? panel)?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && dismissible) {
        e.stopPropagation();
        onClose();
      }
      if (e.key === 'Tab' && panel) {
        const items = [...panel.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter(
          (el) => !el.hasAttribute('disabled'),
        );
        if (items.length === 0) return;
        const first = items[0]!;
        const last = items[items.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus?.({ preventScroll: true });
    };
  }, [open, dismissible, onClose]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="dialog-backdrop"
          // Ink spreads out from wherever the learner tapped, and drains back there.
          initial={{ clipPath: `circle(0px at ${origin.x}px ${origin.y}px)`, opacity: 0.6 }}
          animate={{ clipPath: `circle(150vmax at ${origin.x}px ${origin.y}px)`, opacity: 1, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] } }}
          exit={{ clipPath: `circle(0px at ${origin.x}px ${origin.y}px)`, opacity: 0.4, transition: { duration: 0.45, ease: [0.7, 0, 0.84, 0], delay: 0.06 } }}
          onMouseDown={(e) => {
            if (dismissible && e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            ref={panelRef}
            className={`dialog ${className ?? ''}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            variants={popIn}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            <h2 id={titleId}>{title}</h2>
            {children}
            {actions && <div className="dialog-actions">{actions}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
