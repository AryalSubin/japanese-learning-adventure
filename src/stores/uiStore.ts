import { create } from 'zustand';
import type { PetLine, RewardSummary } from '../types/game';
import { hasRewards } from '../game/rewards/rewardService';

/**
 * Transient, cross-cutting UI state only. Nothing here is persisted:
 * learning and game data live in IndexedDB and are read with live queries.
 */

export type CompanionMood = 'idle' | 'happy' | 'cheer' | 'thinking' | 'sad' | 'sleepy' | 'laugh' | 'cry' | 'surprised' | 'love';

export interface Toast {
  id: number;
  message: string;
  tone?: 'default' | 'error';
  action?: { label: string; run: () => void };
}

interface UiState {
  /** Reward summaries waiting to be celebrated, oldest first. */
  celebrations: RewardSummary[];
  toasts: Toast[];
  companionMood: CompanionMood;
  companionLine: PetLine | null;
  /** Hides navigation during lessons and quizzes to reduce distraction. */
  focusMode: boolean;
  /** How many exercise pet corners are on screen (the follower pet steps aside for them). */
  petCorners: number;
  setPetCorner: (delta: 1 | -1) => void;

  celebrate: (summary: RewardSummary) => void;
  dismissCelebration: () => void;
  toast: (message: string, opts?: Omit<Toast, 'id' | 'message'>) => void;
  dismissToast: (id: number) => void;
  react: (mood: CompanionMood, line?: PetLine | string | null, ms?: number) => void;
  setFocusMode: (on: boolean) => void;
}

let toastId = 0;
let moodTimer: ReturnType<typeof setTimeout> | undefined;

export const useUiStore = create<UiState>((set, get) => ({
  celebrations: [],
  toasts: [],
  companionMood: 'idle',
  companionLine: null,
  focusMode: false,
  petCorners: 0,
  setPetCorner: (delta) => set({ petCorners: Math.max(0, get().petCorners + delta) }),

  celebrate: (summary) => {
    if (!hasRewards(summary)) return;
    set({ celebrations: [...get().celebrations, summary] });
  },
  dismissCelebration: () => set({ celebrations: get().celebrations.slice(1) }),

  toast: (message, opts = {}) => {
    const id = ++toastId;
    set({ toasts: [...get().toasts, { id, message, ...opts }].slice(-4) });
    setTimeout(() => get().dismissToast(id), opts.action ? 8000 : 4500);
  },
  dismissToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),

  react: (mood, line = null, ms = 2200) => {
    if (moodTimer) clearTimeout(moodTimer);
    set({ companionMood: mood, companionLine: typeof line === 'string' ? { en: line } : line });
    if (mood !== 'idle') {
      moodTimer = setTimeout(() => set({ companionMood: 'idle', companionLine: null }), ms);
    }
  },
  setFocusMode: (on) => set({ focusMode: on }),
}));
