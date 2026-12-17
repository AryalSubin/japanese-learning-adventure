import type { DailyStepState } from '../../types/db';
import type { IconName } from '../../components/shared/Icon';

export const STEP_META: Record<DailyStepState['kind'], { label: string; icon: IconName }> = {
  review: { label: 'Review', icon: 'replay' },
  new: { label: 'New', icon: 'learn' },
  script: { label: 'Script', icon: 'brush' },
  sentence: { label: 'Sentence', icon: 'bulb' },
  conversation: { label: 'Conversation', icon: 'chat' },
  pet: { label: 'Pet challenge', icon: 'paw' },
};
