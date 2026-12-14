import { useEffect, useState, type ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { initDatabase, requestPersistentStorage, DatabaseUnavailableError } from '../database/init';
import { ErrorBoundary } from '../components/shared/ErrorBoundary';
import { Loading } from '../components/shared/Bits';
import { useSettingsLoaded } from '../hooks/useLiveData';
import { speechService } from '../services/speechService';

type DbState = { status: 'loading' } | { status: 'ready' } | { status: 'error'; error: Error };

/** Opens IndexedDB (running migrations) before any page renders. */
function DatabaseGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DbState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    initDatabase()
      .then(() => {
        if (cancelled) return;
        setState({ status: 'ready' });
        void requestPersistentStorage();
        speechService.init();
      })
      .catch((error: unknown) => {
        if (!cancelled) setState({ status: 'error', error: error instanceof Error ? error : new Error(String(error)) });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (state.status === 'loading') return <Loading label="Opening your learning journal…" />;
  if (state.status === 'error') {
    return (
      <div className="page">
        <div className="panel stack" role="alert">
          <h1>Progress storage is unavailable</h1>
          <p>
            {state.error instanceof DatabaseUnavailableError
              ? state.error.message
              : `The local database could not be opened: ${state.error.message}`}
          </p>
          <p className="text-soft">Nothing has been deleted. Close other tabs of this app and reload.</p>
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
            Reload
          </button>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}

/** Applies the animation preference to Motion (system setting is always respected too). */
function MotionPreferences({ children }: { children: ReactNode }) {
  const settings = useSettingsLoaded();
  const reduced = settings?.animationLevel === 'reduced' || settings?.animationLevel === 'minimal';
  return <MotionConfig reducedMotion={reduced ? 'always' : 'user'}>{children}</MotionConfig>;
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary title="The app ran into a problem">
      <DatabaseGate>
        <MotionPreferences>{children}</MotionPreferences>
      </DatabaseGate>
    </ErrorBoundary>
  );
}
