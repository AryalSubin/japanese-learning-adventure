import { blur } from '../../motion/gsap';
import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useUiStore } from '../../stores/uiStore';
import { getAchievement } from '../../game/achievements/definitions';
import { getCatalogItem } from '../../game/shop/catalog';
import { getChapter } from '../../curriculum/registry';
import { MISSIONS } from '../../game/missions/definitions';
import { audioService } from '../../services/audioService';
import { useActiveCompanion } from '../../hooks/useLiveData';
import { CompanionAvatar } from '../companion/CompanionAvatar';
import { getCompanion } from '../../game/companions/definitions';
import { RarityLabel } from '../shared/Bits';
import { rewardBurst } from '../shared/motionPresets';
import './rewards.css';

/**
 * Shows queued reward summaries one at a time: XP and coins, level-ups,
 * achievements, unlocked items and chapter completions. The data shown is
 * exactly what the database transaction granted.
 */
export function CelebrationLayer() {
  const summary = useUiStore((s) => s.celebrations[0]);
  const dismiss = useUiStore((s) => s.dismissCelebration);
  const react = useUiStore((s) => s.react);
  const companion = useActiveCompanion();
  const buttonRef = useRef<HTMLButtonElement>(null);

  const levelUp = summary ? summary.levelAfter > summary.levelBefore : false;
  const big = summary ? levelUp || summary.achievementIds.length > 0 || summary.chapterIds.length > 0 || summary.itemIds.length > 0 : false;

  useEffect(() => {
    if (!summary) return;
    if (summary.chapterIds.length > 0) audioService.play('chapter');
    else if (levelUp) audioService.play('levelUp');
    else if (summary.achievementIds.length > 0) audioService.play('achievement');
    else if (summary.itemIds.length > 0) audioService.play('unlock');
    else if (summary.coins > 0) audioService.play('coin');
    if (big) {
      const def = companion ? getCompanion(companion.companionId) : undefined;
      react('cheer', levelUp ? (def?.lines.levelUp[0] ?? { en: 'Level up!' }) : null, 3000);
    }
  }, [summary, levelUp, big, companion, react]);

  // Small rewards appear as a brief toast-like banner; big ones as a modal.
  useEffect(() => {
    if (!summary || big) return;
    const t = setTimeout(dismiss, 2600);
    return () => clearTimeout(t);
  }, [summary, big, dismiss]);

  useEffect(() => {
    if (summary && big) buttonRef.current?.focus();
  }, [summary, big]);

  return (
    <AnimatePresence mode="wait">
      {summary && !big && (
        <motion.div
          key={`small-${summary.reasons.join()}`}
          className="reward-banner"
          role="status"
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16, scale: 0.94, filter: blur(6), transition: { duration: 0.28, ease: [0.7, 0, 0.84, 0] } }}
        >
          {summary.xp > 0 && <span className="xp-pill">+{summary.xp} XP</span>}
          {summary.coins > 0 && <span className="coin">+{summary.coins}</span>}
          {summary.missionIds.length > 0 && <span>Mission complete!</span>}
        </motion.div>
      )}
      {summary && big && (
        <motion.div
          key={`big-${summary.reasons.join()}`}
          className="dialog-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.35, delay: 0.08 } }}
        >
          <motion.div
            className="celebration"
            role="dialog"
            aria-modal="true"
            aria-labelledby="celebration-title"
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.88, y: 30, rotateX: -12, opacity: 0, filter: blur(8), transition: { duration: 0.32, ease: [0.7, 0, 0.84, 0] } }}
            onKeyDown={(e) => e.key === 'Escape' && dismiss()}
          >
            <div className="celebration-rays" aria-hidden="true" />
            {companion && (
              <div className="celebration-companion">
                <CompanionAvatar companionId={companion.companionId} outfitId={companion.outfitId} accessoryId={companion.accessoryId} mood="cheer" size={110} />
              </div>
            )}
            <h2 id="celebration-title">
              {summary.chapterIds.length > 0
                ? `${getChapter(summary.chapterIds[0]!)?.region ?? 'Chapter'} complete!`
                : levelUp
                  ? `Level ${summary.levelAfter}!`
                  : summary.achievementIds.length > 0
                    ? 'Achievement unlocked'
                    : 'New reward'}
            </h2>

            <div className="celebration-totals">
              {summary.xp > 0 && (
                <motion.span className="xp-pill big" variants={rewardBurst} initial="initial" animate="animate" custom={0}>
                  +{summary.xp} XP
                </motion.span>
              )}
              {summary.coins > 0 && (
                <motion.span className="coin big" variants={rewardBurst} initial="initial" animate="animate" custom={1}>
                  +{summary.coins}
                </motion.span>
              )}
            </div>

            <ul className="celebration-list">
              {summary.achievementIds.map((id, i) => {
                const a = getAchievement(id);
                return a ? (
                  <motion.li key={id} variants={rewardBurst} initial="initial" animate="animate" custom={i + 2}>
                    <span className="badge-icon" aria-hidden="true">{a.icon}</span>
                    <span>
                      <strong>{a.title}</strong>
                      <span className="small text-soft"> {a.description}</span>
                    </span>
                  </motion.li>
                ) : null;
              })}
              {summary.itemIds.map((id, i) => {
                const item = getCatalogItem(id);
                return item ? (
                  <motion.li key={id} variants={rewardBurst} initial="initial" animate="animate" custom={i + 3}>
                    <span className="badge-icon" aria-hidden="true">🎁</span>
                    <span>
                      <strong>{item.name}</strong> <RarityLabel rarity={item.rarity} />
                      <span className="small text-soft"> added to your collection</span>
                    </span>
                  </motion.li>
                ) : null;
              })}
              {summary.missionIds.map((id) => (
                <li key={id}>
                  <span className="badge-icon" aria-hidden="true">📜</span>
                  <span>Mission: {MISSIONS.find((m) => m.id === id)?.title ?? id}</span>
                </li>
              ))}
            </ul>

            <button ref={buttonRef} type="button" className="btn btn-primary btn-lg btn-block" onClick={dismiss}>
              Continue
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ToastLayer() {
  const toasts = useUiStore((s) => s.toasts);
  const dismiss = useUiStore((s) => s.dismissToast);
  return (
    <div className="toast-stack" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            className={`toast ${t.tone === 'error' ? 'error' : ''}`}
            role={t.tone === 'error' ? 'alert' : 'status'}
            layout
            initial={{ opacity: 0, y: 24, scale: 0.9, filter: blur(6) }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: blur(0), transition: { type: 'spring', stiffness: 260, damping: 22 } }}
            exit={{ opacity: 0, x: 60, scale: 0.92, filter: blur(6), transition: { duration: 0.28, ease: [0.7, 0, 0.84, 0] } }}
          >
            <span>{t.message}</span>
            {t.action ? (
              <button
                type="button"
                onClick={() => {
                  t.action!.run();
                  dismiss(t.id);
                }}
              >
                {t.action.label}
              </button>
            ) : (
              <button type="button" aria-label="Dismiss" onClick={() => dismiss(t.id)}>
                ✕
              </button>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
