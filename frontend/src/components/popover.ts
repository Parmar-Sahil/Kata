import { useEffect, useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react';

const GAP = 6;
const VIEWPORT_MARGIN = 8;

/**
 * Places a floating panel under its trigger (or above it when there isn't room below),
 * in viewport coordinates. The panel is rendered in a portal on <body>, so it is never
 * clipped by a scrolling dialog, and it follows the trigger on scroll and resize.
 */
export function useAnchoredPosition(
  open: boolean,
  anchorRef: RefObject<HTMLElement | null>,
  panelRef: RefObject<HTMLElement | null>,
  { matchWidth = false }: { matchWidth?: boolean } = {},
): CSSProperties {
  const [style, setStyle] = useState<CSSProperties>({ position: 'fixed', top: 0, left: 0 });

  useLayoutEffect(() => {
    if (!open) return;
    function place() {
      const anchor = anchorRef.current?.getBoundingClientRect();
      if (!anchor) return;
      const panelHeight = panelRef.current?.offsetHeight ?? 0;
      const panelWidth = matchWidth ? anchor.width : (panelRef.current?.offsetWidth ?? anchor.width);
      const below = window.innerHeight - anchor.bottom;
      const openUp = panelHeight > 0 && below < panelHeight + GAP + VIEWPORT_MARGIN && anchor.top > below;
      const left = Math.min(
        Math.max(anchor.left, VIEWPORT_MARGIN),
        Math.max(window.innerWidth - panelWidth - VIEWPORT_MARGIN, VIEWPORT_MARGIN),
      );
      setStyle({
        position: 'fixed',
        left,
        top: openUp ? Math.max(anchor.top - panelHeight - GAP, VIEWPORT_MARGIN) : anchor.bottom + GAP,
        width: matchWidth ? anchor.width : undefined,
        zIndex: 60,
      });
    }
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, anchorRef, panelRef, matchWidth]);

  return style;
}

/** Calls onOutside when the user presses down anywhere outside the given elements. */
export function useOutsidePress(
  open: boolean,
  refs: Array<RefObject<HTMLElement | null>>,
  onOutside: () => void,
) {
  useEffect(() => {
    if (!open) return;
    function handle(event: PointerEvent | MouseEvent) {
      const target = event.target as Node;
      if (refs.some((ref) => ref.current?.contains(target))) return;
      onOutside();
    }
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
    // refs are stable ref objects
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, onOutside]);
}
