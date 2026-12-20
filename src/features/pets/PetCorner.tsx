import { blur } from '../../motion/gsap';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CompanionAvatar } from '../../components/companion/CompanionAvatar';
import { useUiStore } from '../../stores/uiStore';
import { Icon } from '../../components/shared/Icon';
import { usePet } from './usePet';
import { PetBubble } from './PetBubble';
import './pets.css';

let hiddenThisSession = false;

/**
 * The pet's small corner during exercises: reacts to answers, can be tapped
 * for encouragement and dismissed. Hidden when pets are off in Settings.
 */
export function PetCorner({ context }: { context: string }) {
  const pet = usePet();
  const mood = useUiStore((s) => s.companionMood);
  const line = useUiStore((s) => s.companionLine);
  const [hidden, setHidden] = useState(hiddenThisSession);
  const shown = Boolean(pet.inExercises && pet.record && pet.def && !hidden);
  const setPetCorner = useUiStore((s) => s.setPetCorner);
  useEffect(() => {
    if (!shown) return;
    setPetCorner(1);
    return () => setPetCorner(-1);
  }, [shown, setPetCorner]);
  if (!pet.inExercises || !pet.record || !pet.def || hidden) return null;
  const size = pet.compact ? 64 : 92;

  return (
    <aside className={`pet-corner ${pet.compact ? 'is-compact' : ''}`} aria-label={`${pet.name}, your study pet`} data-context={context}>
      <AnimatePresence>
        {line && (
          <motion.div
            key={(line.ja ?? '') + line.en}
            className="pet-corner-bubble"
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6, y: 20, filter: blur(4), transition: { duration: 0.3, ease: [0.7, 0, 0.84, 0] } }}
            role="status"
          >
            <PetBubble line={line} />
          </motion.div>
        )}
      </AnimatePresence>
      <button type="button" className="pet-corner-avatar" onClick={() => pet.reactTo('encourage')} aria-label={`Talk to ${pet.name}`}>
        <CompanionAvatar companionId={pet.record.companionId} outfitId={pet.record.outfitId} accessoryId={pet.record.accessoryId} mood={mood} size={size} />
      </button>
      <button
        type="button"
        className="pet-corner-close"
        aria-label={`Hide ${pet.name} for this session`}
        onClick={() => {
          hiddenThisSession = true;
          setHidden(true);
        }}
      >
        <Icon name="close" size={14} />
      </button>
    </aside>
  );
}
