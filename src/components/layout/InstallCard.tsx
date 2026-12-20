import { blur } from '../../motion/gsap';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { dismissInstallCard, isInstallCardDismissed, promptInstall, useInstallState } from '../../services/installService';
import { useUiStore } from '../../stores/uiStore';

const ICON_SRC = `${import.meta.env.BASE_URL}icons/icon-192.png`;

/**
 * Offers to install the app as soon as it opens, wherever installing is
 * possible. Hidden in installed mode and during lessons/quizzes (focus mode).
 */
export function InstallCard() {
  const install = useInstallState();
  const focusMode = useUiStore((s) => s.focusMode);
  const toast = useUiStore((s) => s.toast);
  const [dismissed, setDismissed] = useState(isInstallCardDismissed);
  const [busy, setBusy] = useState(false);

  const visible = !dismissed && !focusMode && (install.kind === 'prompt' || install.kind === 'ios');
  const cardRef = useRef<HTMLElement>(null);

  // Reserve room at the end of the page so the fixed card never hides content.
  useEffect(() => {
    const card = cardRef.current;
    if (!visible || !card) return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() => root.style.setProperty('--install-card-space', `${card.offsetHeight + 24}px`));
    observer.observe(card);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--install-card-space');
    };
  }, [visible]);

  const close = () => {
    dismissInstallCard();
    setDismissed(true);
  };

  const onInstall = async () => {
    setBusy(true);
    try {
      const outcome = await promptInstall();
      if (outcome === 'accepted') toast('Installing Kana Quest. Open it from your home screen or app list.');
      else close();
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          ref={cardRef}
          className="install-card"
          aria-labelledby="install-card-title"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0, transition: { delay: 0.6, duration: 0.35, ease: 'easeOut' } }}
          exit={{ opacity: 0, y: 40, scale: 0.94, filter: blur(6), transition: { duration: 0.32, ease: [0.7, 0, 0.84, 0] } }}
        >
          <img className="install-card-icon" src={ICON_SRC} alt="" width={48} height={48} />
          <div className="install-card-text">
            <h2 id="install-card-title">Install Kana Quest</h2>
            {install.kind === 'ios' ? (
              <>
                <p>
                  {install.safari ? (
                    <>
                      Tap <strong>Share</strong> in Safari, then <strong>Add to Home Screen</strong>.
                    </>
                  ) : (
                    <>
                      Open this browser's <strong>Share</strong> menu, then choose <strong>Add to Home Screen</strong>.
                    </>
                  )}{' '}
                  It opens like an app and works offline.
                </p>
                <p className="install-card-note">The installed app starts fresh. To move your progress, export it in Settings, then import it there.</p>
              </>
            ) : (
              <p>Open it from your home screen or desktop like an app. It works offline, and your progress is less likely to be cleared.</p>
            )}
          </div>
          <div className="install-card-actions">
            {install.kind === 'ios' ? (
              <button type="button" className="btn btn-primary btn-sm" onClick={close}>
                Got it
              </button>
            ) : (
              <>
                <button type="button" className="btn btn-ghost btn-sm" onClick={close}>
                  Not now
                </button>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => void onInstall()} disabled={busy}>
                  Install
                </button>
              </>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
