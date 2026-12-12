import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { MotionGlobalConfig } from 'motion';
import { afterEach, vi } from 'vitest';

// Animations are visual only; finishing them instantly keeps tests fast and deterministic.
MotionGlobalConfig.skipAnimations = true;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});