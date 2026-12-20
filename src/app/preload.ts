import { createElement, lazy, type ComponentType } from 'react';

type PageModule = { default: ComponentType };
const preloaders: Array<() => Promise<unknown>> = [];

/**
 * Like React.lazy, but once the page's code has been loaded (by preloadPages
 * or a previous visit) it renders the page directly. Plain React.lazy always
 * suspends on its first render, even for code that is already loaded, and
 * React then holds the empty fallback for ~300 ms: a visible blank between
 * pages.
 */
export function lazyPage(factory: () => Promise<PageModule>): ComponentType {
  let loaded: ComponentType | undefined;
  const load = () =>
    factory().then((m) => {
      loaded = m.default;
      return m;
    });
  const Lazy = lazy(load);
  preloaders.push(load);
  function Page() {
    return createElement(loaded ?? Lazy);
  }
  return Page;
}

/** Loads every page's code once the app is idle. Returns a cancel function. */
export function preloadPages(): () => void {
  const run = () => preloaders.forEach((load) => void load().catch(() => undefined));
  if (typeof requestIdleCallback === 'function') {
    const id = requestIdleCallback(run, { timeout: 2000 });
    return () => cancelIdleCallback(id);
  }
  const t = setTimeout(run, 1200);
  return () => clearTimeout(t);
}
