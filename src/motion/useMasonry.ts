import { useLayoutEffect, type RefObject } from 'react';

/**
 * Packs a CSS grid's children like a masonry wall: each child spans as many
 * small grid rows as its height needs, so short cards don't leave holes under
 * them. Order stays left to right, and children keep their own transforms.
 * The grid needs `grid-auto-rows: <ROW>px` and a row gap of 0 (the gap is
 * added to each span instead); see `.masonry` in dashboard.css.
 */
/** `ready` re-runs it once the grid is actually rendered (pages often show a loader first). */
export function useMasonry(ref: RefObject<HTMLElement | null>, ready: unknown, gap = 16, row = 4) {
  useLayoutEffect(() => {
    const grid = ref.current;
    if (!grid) return;
    const fit = (el: HTMLElement) => {
      // offsetHeight ignores transforms (entrance and tilt animations).
      el.style.gridRowEnd = `span ${Math.ceil((el.offsetHeight + gap) / row)}`;
    };
    const ro = new ResizeObserver((entries) => entries.forEach((e) => fit(e.target as HTMLElement)));
    const watch = () => {
      ro.disconnect();
      [...grid.children].forEach((c) => {
        fit(c as HTMLElement);
        ro.observe(c);
      });
    };
    watch();
    const mo = new MutationObserver(watch);
    mo.observe(grid, { childList: true });
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, [ref, ready, gap, row]);
}
