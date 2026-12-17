import { useMemo } from 'react';
import { useActiveCompanion, useSettings } from '../../hooks/useLiveData';
import { useUiStore, type CompanionMood } from '../../stores/uiStore';
import { friendshipLevel, getCompanion, pickLine } from '../../game/companions/definitions';
import type { CompanionDefinition, PetLine } from '../../types/game';
import type { CompanionRecord } from '../../types/db';

export type PetEvent = 'correct' | 'incorrect' | 'greet' | 'encourage' | 'levelUp' | 'idle' | 'challengeIntro';

const MOOD: Record<PetEvent, CompanionMood> = {
  correct: 'happy',
  incorrect: 'sad',
  greet: 'happy',
  encourage: 'thinking',
  levelUp: 'cheer',
  idle: 'idle',
  challengeIntro: 'thinking',
};

// Session memory: special item lines are said once per session, and a run of
// mistakes triggers encouragement instead of another "wrong" line.
const saidItemLines = new Set<string>();
let missesInARow = 0;

/** Chooses what the pet says for an event (pure apart from the session memory above). */
export function chooseLine(def: CompanionDefinition, event: PetEvent, friendship: number, itemId?: string, rng: () => number = Math.random): PetLine | null {
  if (event === 'correct') missesInARow = 0;
  if (event === 'incorrect') missesInARow++;
  if (event === 'correct' && itemId && def.itemLines?.[itemId] && !saidItemLines.has(itemId)) {
    saidItemLines.add(itemId);
    return def.itemLines[itemId]!;
  }
  if (event === 'incorrect' && missesInARow >= 2) {
    missesInARow = 0;
    return pickLine(def.lines.encourage, friendship, rng) ?? null;
  }
  // Keep chatter light: not every answer gets a line.
  if (event === 'correct' && rng() > 0.45) return null;
  if (event === 'incorrect' && rng() > 0.7) return null;
  return pickLine(def.lines[event], friendship, rng) ?? null;
}

export interface PetHandle {
  enabled: boolean;
  inExercises: boolean;
  compact: boolean;
  def: CompanionDefinition | undefined;
  record: CompanionRecord | undefined;
  friendship: number;
  name: string;
  reactTo: (event: PetEvent, opts?: { itemId?: string; ms?: number }) => void;
}

/** The active pet, its settings and a way to make it react. Learning never depends on it. */
export function usePet(): PetHandle {
  const settings = useSettings();
  const record = useActiveCompanion();
  const react = useUiStore((s) => s.react);
  return useMemo(() => {
    const def = record ? getCompanion(record.companionId) : undefined;
    const friendship = friendshipLevel(record?.affection ?? 0);
    return {
      enabled: settings.petEnabled,
      inExercises: settings.petEnabled && settings.petInExercises,
      compact: settings.petCompact,
      def,
      record,
      friendship,
      name: record?.nickname || def?.name || 'Pet',
      reactTo: (event, opts = {}) => {
        if (!settings.petEnabled || !def) return;
        const line = chooseLine(def, event, friendship, opts.itemId);
        react(MOOD[event], line, opts.ms ?? (line ? 2600 : 1400));
      },
    };
  }, [settings.petEnabled, settings.petInExercises, settings.petCompact, record, react]);
}
