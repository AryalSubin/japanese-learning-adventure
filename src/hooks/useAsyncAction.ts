import { useCallback, useRef, useState } from 'react';
import { useUiStore } from '../stores/uiStore';

/**
 * Wraps an async action with pending state and explicit error reporting, and
 * blocks re-entry while it runs (prevents double submissions).
 */
export function useAsyncAction<A extends unknown[], R>(action: (...args: A) => Promise<R>) {
  const [pending, setPending] = useState(false);
  const running = useRef(false);
  const toast = useUiStore((s) => s.toast);

  const run = useCallback(
    async (...args: A): Promise<R | undefined> => {
      if (running.current) return undefined;
      running.current = true;
      setPending(true);
      try {
        return await action(...args);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong.';
        toast(message, { tone: 'error' });
        console.error(error);
        return undefined;
      } finally {
        running.current = false;
        setPending(false);
      }
    },
    [action, toast],
  );

  return { run, pending };
}
