import { blur } from '../../motion/gsap';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo } from 'react';
import { CompanionAvatar } from './CompanionAvatar';
import { DecorationArt, EnvironmentBackdrop, ENVIRONMENT_THEMES } from './SceneArt';
import { useUiStore } from '../../stores/uiStore';
import { useActiveCompanion, useGameState, useSettings } from '../../hooks/useLiveData';
import { getCompanion } from '../../game/companions/definitions';
import type { PetLine } from '../../types/game';
import { PetBubble } from '../../features/pets/PetBubble';
import './companion.css';

const DECOR_SLOTS = ['8%', '70%', '84%'];

/** The active companion in its chosen environment, with placed decorations. */
export function CompanionScene({ height = 260, greeting }: { height?: number; greeting?: PetLine | undefined }) {
  const state = useGameState();
  const companion = useActiveCompanion();
  const settings = useSettings();
  const mood = useUiStore((s) => s.companionMood);
  const line = useUiStore((s) => s.companionLine);
  const environmentId = state?.environmentId ?? 'env-spring';
  const theme = ENVIRONMENT_THEMES[environmentId];
  const def = companion ? getCompanion(companion.companionId) : undefined;
  const showParticles = theme?.particle && settings.animationLevel === 'full';
  const petals = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => ({
        left: `${(i * 37) % 100}%`,
        delay: `${(i * 1.7) % 9}s`,
        duration: `${8 + ((i * 13) % 6)}s`,
        drift: `${((i * 23) % 80) - 20}px`,
      })),
    [],
  );
  const bubble = settings.petEnabled ? (line ?? greeting) : null;

  return (
    <div className="scene" style={{ height }}>
      <EnvironmentBackdrop environmentId={environmentId} className="scene-backdrop" />
      {showParticles && (
        <div className="scene-petals" aria-hidden="true">
          {petals.map((p, i) => (
            <span
              key={i}
              className="scene-petal"
              style={{
                left: p.left,
                animationDelay: p.delay,
                animationDuration: p.duration,
                ['--drift' as string]: p.drift,
                ['--petal' as string]: theme!.particle!,
                borderRadius: environmentId === 'env-winter' ? '50%' : undefined,
              }}
            />
          ))}
        </div>
      )}
      {state?.decorationIds.map((id, i) => (
        <div key={id} className="scene-decor" style={{ left: DECOR_SLOTS[i] }}>
          <DecorationArt id={id} size={Math.round(height * 0.24)} />
        </div>
      ))}
      <div style={{ position: 'absolute', left: '50%', bottom: '4%', transform: 'translateX(-50%)', zIndex: 2 }}>
        {companion && (
          <CompanionAvatar
            companionId={companion.companionId}
            outfitId={companion.outfitId}
            accessoryId={companion.accessoryId}
            mood={mood}
            size={Math.round(height * 0.62)}
            {...(companion.nickname && def ? { title: `${companion.nickname} the ${def.species.toLowerCase()}` } : {})}
          />
        )}
      </div>
      <AnimatePresence>
        {bubble && (
          <motion.div
            key={(bubble.ja ?? '') + bubble.en}
            className="companion-bubble"
            style={{ position: 'absolute', left: 'calc(50% + 4%)', top: '6%', zIndex: 3 }}
            initial={{ opacity: 0, y: 6, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9, filter: blur(4), transition: { duration: 0.28 } }}
            aria-live="polite"
          >
            <PetBubble line={bubble} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
