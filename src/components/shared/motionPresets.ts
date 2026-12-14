import type { TargetAndTransition, Transition, Variants } from 'motion/react';

/**
 * Shared Motion presets so animations stay consistent and are tuned in one
 * place. <MotionConfig reducedMotion> (see AppProviders) automatically
 * removes transform/layout animation when the learner prefers reduced motion.
 */
export const spring: Transition = { type: 'spring', stiffness: 380, damping: 28 };
export const softSpring: Transition = { type: 'spring', stiffness: 180, damping: 20 };
export const easeOut: Transition = { duration: 0.32, ease: [0.22, 1, 0.36, 1] };

export const pageTransition: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: easeOut },
  exit: { opacity: 0, y: -6, transition: { duration: 0.15 } },
};

export const stepTransition: Variants = {
  initial: { opacity: 0, x: 24 },
  animate: { opacity: 1, x: 0, transition: easeOut },
  exit: { opacity: 0, x: -24, transition: { duration: 0.16 } },
};

/** The single orchestrated moment: a new character appearing in a lesson. */
export const characterReveal: Variants = {
  initial: { opacity: 0, scale: 0.6, rotate: -6, filter: 'blur(6px)' },
  animate: {
    opacity: 1,
    scale: 1,
    rotate: 0,
    filter: 'blur(0px)',
    transition: { type: 'spring', stiffness: 160, damping: 14, mass: 0.9 },
  },
};

export const popIn: Variants = {
  initial: { opacity: 0, scale: 0.85 },
  animate: { opacity: 1, scale: 1, transition: spring },
  exit: { opacity: 0, scale: 0.9, transition: { duration: 0.12 } },
};

export const rewardBurst: Variants = {
  initial: { opacity: 0, y: 16, scale: 0.9 },
  animate: (i: number = 0) => ({ opacity: 1, y: 0, scale: 1, transition: { ...spring, delay: 0.15 + i * 0.08 } }),
};

export const companionMoods: Record<'idle' | 'happy' | 'cheer' | 'thinking' | 'sad' | 'sleepy', TargetAndTransition> = {
  idle: { y: [0, -5, 0], transition: { duration: 3.6, repeat: Infinity, ease: 'easeInOut' } },
  happy: { y: [0, -14, 0, -8, 0], transition: { duration: 0.8 } },
  cheer: { y: [0, -22, 0], rotate: [0, -6, 6, 0], transition: { duration: 0.7 } },
  thinking: { rotate: [0, -4, 0], transition: { duration: 1.2 } },
  sad: { y: [0, 3, 0], scaleY: [1, 0.96, 1], transition: { duration: 0.6 } },
  sleepy: { y: [0, 2, 0], transition: { duration: 4, repeat: Infinity, ease: 'easeInOut' } },
};
