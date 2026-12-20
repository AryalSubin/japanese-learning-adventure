import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { CustomEase } from 'gsap/CustomEase';

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText, CustomEase);

/** Signature curves: a long, silky settle and a liquid in-out for the ink curtain. */
CustomEase.create('silk', 'M0,0 C0.16,1 0.3,1 1,1');
CustomEase.create('liquid', 'M0,0 C0.7,0 0.2,1 1,1');

/**
 * GSAP drives the authored moments (welcome brush, unlock stamps and flight,
 * gliding nav indicators, page entrances, Home's ink bubbles). Motion still
 * handles presence (mount/unmount) for dialogs, toasts and lesson steps.
 *
 * Every GSAP effect asks `motionLevel()` first:
 *   full     everything
 *   reduced  no travel, no loops: short fades and colour changes only
 *   minimal  nothing animates (the learner's setting)
 * The OS "reduce motion" preference counts as `reduced` at most.
 */
export type MotionLevel = 'full' | 'reduced' | 'minimal';

export function motionLevel(): MotionLevel {
  if (typeof document === 'undefined') return 'minimal';
  const setting = document.documentElement.dataset.animation;
  if (setting === 'minimal') return 'minimal';
  const osReduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (setting === 'reduced' || osReduced) return 'reduced';
  return 'full';
}

/**
 * Phones, tablets and low-powered machines get the light version of every
 * effect: the same choreography, built only from transform and opacity
 * (no blur, no SVG filters, no 3D, no blend modes) and shorter. Decided once
 * at start-up; CSS can follow it through `html[data-lite]`.
 */
export const LITE: boolean = (() => {
  if (typeof window === 'undefined' || typeof matchMedia !== 'function') return false;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const small = matchMedia('(max-width: 900px)').matches;
  const weak = (navigator.hardwareConcurrency ?? 8) <= 4 || ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 4;
  return coarse || small || weak;
})();
if (LITE && typeof document !== 'undefined') document.documentElement.dataset.lite = '';

/** A blur for motion values that costs nothing on light devices. `blur(0)` is the settled state. */
export const blur = (px: number) => (LITE ? 'none' : `blur(${px}px)`);

/** A confident deceleration, used for arrivals. */
export const EASE_ARRIVE = 'expo.out';
/** For anything that leaves: quicker, accelerating away. */
export const EASE_LEAVE = 'power2.in';

gsap.defaults({ ease: EASE_ARRIVE, duration: 0.45 });

export { gsap, useGSAP, ScrollTrigger, SplitText };
