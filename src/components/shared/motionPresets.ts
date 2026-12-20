import type { TargetAndTransition, Transition, Variants } from 'motion/react';
import { LITE, blur } from '../../motion/gsap';

/**
 * Shared Motion presets so animations stay consistent and are tuned in one
 * place. <MotionConfig reducedMotion> (see AppProviders) automatically
 * removes transform/layout animation when the learner prefers reduced motion.
 */
export const spring: Transition = { type: 'spring', stiffness: 380, damping: 28 };
export const softSpring: Transition = { type: 'spring', stiffness: 180, damping: 20 };
export const easeOut: Transition = { duration: 0.32, ease: [0.22, 1, 0.36, 1] };

/** Lesson steps and quiz cards turn like pages: in from the right with a slight 3D turn, out to the left. */
const stepFull: Variants = {
  initial: { transformPerspective: 1200, opacity: 0, x: 70, rotateY: -14, scale: 0.97, filter: 'blur(6px)' },
  animate: {
    transformPerspective: 1200,
    opacity: 1,
    x: 0,
    rotateY: 0,
    scale: 1,
    filter: 'blur(0px)',
    transition: { type: 'spring', stiffness: 170, damping: 22, opacity: { duration: 0.25 }, filter: { duration: 0.3 } },
    transitionEnd: { filter: 'none' },
  },
  exit: { transformPerspective: 1200, opacity: 0, x: -60, rotateY: 12, scale: 0.96, filter: 'blur(6px)', transition: { duration: 0.24, ease: [0.7, 0, 0.84, 0] } },
};
/** Light devices: the same page turn, flat (transform and opacity only). */
const stepLite: Variants = {
  initial: { opacity: 0, x: 48 },
  animate: { opacity: 1, x: 0, transition: { type: 'spring', stiffness: 260, damping: 28, opacity: { duration: 0.2 } } },
  exit: { opacity: 0, x: -36, transition: { duration: 0.16, ease: [0.7, 0, 0.84, 0] } },
};
export const stepTransition: Variants = LITE ? stepLite : stepFull;

/** The single orchestrated moment: a new character appearing in a lesson. */
export const characterReveal: Variants = {
  initial: { opacity: 0, scale: 0.6, rotate: -6, filter: blur(6) },
  animate: {
    opacity: 1,
    scale: 1,
    rotate: 0,
    filter: blur(0),
    transition: { type: 'spring', stiffness: 160, damping: 14, mass: 0.9 },
  },
};

/** Dialogs rise into focus: a little travel, a little blur clearing, a soft spring. */
export const popIn: Variants = LITE
  ? {
      initial: { opacity: 0, scale: 0.94, y: 24 },
      animate: { opacity: 1, scale: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 26, opacity: { duration: 0.2 } } },
      exit: { opacity: 0, scale: 0.96, y: 16, transition: { duration: 0.18, ease: [0.7, 0, 0.84, 0] } },
    }
  : {
  initial: { opacity: 0, scale: 0.86, y: 40, rotateX: 18, filter: 'blur(10px)' },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    rotateX: 0,
    filter: 'blur(0px)',
    transition: { type: 'spring', stiffness: 210, damping: 19, mass: 0.9, filter: { duration: 0.35 }, opacity: { duration: 0.25 } },
  },
  exit: { opacity: 0, scale: 0.9, y: 24, rotateX: -10, filter: 'blur(8px)', transition: { duration: 0.3, ease: [0.7, 0, 0.84, 0] } },
};

export const rewardBurst: Variants = {
  initial: { opacity: 0, y: 16, scale: 0.9 },
  animate: (i: number = 0) => ({ opacity: 1, y: 0, scale: 1, transition: { ...spring, delay: 0.15 + i * 0.08 } }),
};

export const companionMoods: Record<'idle' | 'happy' | 'cheer' | 'thinking' | 'sad' | 'sleepy' | 'laugh' | 'cry' | 'surprised' | 'love', TargetAndTransition> = {
  idle: { y: [0, -5, 0], transition: { duration: 3.6, repeat: Infinity, ease: 'easeInOut' } },
  happy: { y: [0, -14, 0, -8, 0], transition: { duration: 0.8 } },
  cheer: { y: [0, -22, 0], rotate: [0, -6, 6, 0], transition: { duration: 0.7 } },
  thinking: { rotate: [0, -4, 0], transition: { duration: 1.2 } },
  sad: { y: [0, 3, 0], scaleY: [1, 0.96, 1], transition: { duration: 0.6 } },
  sleepy: { y: [0, 2, 0], transition: { duration: 4, repeat: Infinity, ease: 'easeInOut' } },
  // Belly laugh: quick bounces with a wobble.
  laugh: { y: [0, -8, 0, -6, 0, -8, 0, -4, 0], rotate: [0, -5, 5, -4, 4, -3, 3, 0, 0], transition: { duration: 1.4, ease: 'easeInOut' } },
  // Sobbing: small shudders, shoulders down.
  cry: { y: [0, 3, 1, 3, 1, 3, 0], scaleY: [1, 0.95, 0.98, 0.95, 0.98, 0.95, 1], transition: { duration: 1.6, ease: 'easeInOut' } },
  surprised: { y: [0, -18, 0], scaleY: [1, 1.08, 1], transition: { duration: 0.5, ease: 'backOut' } },
  love: { scale: [1, 1.08, 1, 1.06, 1], transition: { duration: 1.2, ease: 'easeInOut' } },
};
