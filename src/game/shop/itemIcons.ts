/** Emblems for collectible cards (rendered with the system emoji font, no remote assets). */
export const COLLECTIBLE_EMBLEMS: Record<string, string> = {
  'card-sakura-village': '🌸',
  'card-whispering-forest': '🌲',
  'card-ancient-temple': '⛩️',
  'card-mountain-echoes': '🏔️',
  'card-kyoto': '🏯',
  'card-omamori': '🧧',
  'card-paper-crane': '🕊️',
  'card-bamboo-flute': '🎋',
  'card-firefly-jar': '✨',
  'card-temple-bell': '🔔',
  'card-ema': '🪧',
  'card-echo-stone': '🪨',
  'card-onigiri': '🍙',
  'card-paper-lantern': '🏮',
  'card-folding-fan': '🪭',
  'card-fuji-print': '🗻',
  'card-tanuki-statue': '🦝',
  'card-golden-koi': '🐟',
};

export const emblemFor = (id: string) => COLLECTIBLE_EMBLEMS[id] ?? '🎴';
