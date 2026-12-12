import type { Transition, Variants } from 'motion/react';

/**
 * Shared motion presets so every animation in the app feels like one system.
 * Enter is a soft spring; exit is quicker than enter so the UI never feels sluggish.
 */
export const spring: Transition = { type: 'spring', stiffness: 380, damping: 30, mass: 0.8 };
export const softSpring: Transition = { type: 'spring', stiffness: 260, damping: 26 };
export const quickExit: Transition = { duration: 0.15, ease: 'easeIn' };

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: softSpring },
};

/** Parent variant that reveals its children one after another. */
export const stagger = (each = 0.06, delayChildren = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: each, delayChildren } },
});

export const popIn: Variants = {
  hidden: { opacity: 0, scale: 0.92, y: 16 },
  show: { opacity: 1, scale: 1, y: 0, transition: spring },
  exit: { opacity: 0, scale: 0.96, transition: quickExit },
};