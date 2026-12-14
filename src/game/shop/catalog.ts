import type { CatalogCategory, CatalogItem, Rarity } from '../../types/game';
import { COMPANIONS } from '../companions/definitions';

/**
 * Cosmetic catalog. Everything here is cosmetic: no item ever gates or speeds
 * up learning. There are no random loot boxes; every item has a fixed price
 * and/or an explicit unlock condition.
 */

const item = (
  id: string,
  name: string,
  category: Exclude<CatalogCategory, 'companion'>,
  rarity: Rarity,
  description: string,
  opts: { price?: number; unlocks?: CatalogItem['unlocks'] } = {},
): CatalogItem => ({
  id,
  name,
  category,
  rarity,
  description,
  ...(opts.price !== undefined ? { price: opts.price } : {}),
  unlocks: opts.unlocks ?? (opts.price !== undefined ? [{ type: 'shop' }] : []),
});

export const OUTFITS: readonly CatalogItem[] = [
  item('outfit-scarf', 'Cosy scarf', 'outfit', 'common', 'A warm knitted scarf in sakura pink.', { price: 150 }),
  item('outfit-happi', 'Festival happi', 'outfit', 'common', 'A short festival coat with a bold red collar.', { price: 200 }),
  item('outfit-yukata', 'Indigo yukata', 'outfit', 'uncommon', 'A light summer robe dyed deep indigo.', { price: 350 }),
  item('outfit-ninja', 'Shadow garb', 'outfit', 'rare', 'Quiet, dark clothing for very fast readers.', {
    price: 600,
    unlocks: [{ type: 'achievement', achievementId: 'speed-star' }, { type: 'shop' }],
  }),
  item('outfit-scholar', 'Scholar\'s haori', 'outfit', 'epic', 'A formal jacket awarded to those who finish the Kyoto Reading District.', {
    unlocks: [{ type: 'chapter', chapterId: 'ch5-kyoto-reading' }],
  }),
];

export const ACCESSORIES: readonly CatalogItem[] = [
  item('acc-sakura-pin', 'Sakura hairpin', 'accessory', 'common', 'A single cherry blossom to wear with pride.', { price: 100 }),
  item('acc-bell', 'Bell ribbon', 'accessory', 'common', 'A red ribbon with a tiny bell that jingles when you\'re right.', { price: 120 }),
  item('acc-hachimaki', 'Study headband', 'accessory', 'common', 'A headband worn for focus and effort.', { price: 150 }),
  item('acc-glasses', 'Reading glasses', 'accessory', 'uncommon', 'Round glasses for serious readers.', {
    price: 200,
    unlocks: [{ type: 'achievement', achievementId: 'reading-rookie' }, { type: 'shop' }],
  }),
  item('acc-straw-hat', 'Straw hat', 'accessory', 'uncommon', 'A wide hat for long summer journeys.', { price: 250 }),
  item('acc-leaf-crown', 'Forest leaf crown', 'accessory', 'rare', 'Woven from leaves of the Whispering Forest.', {
    unlocks: [{ type: 'chapter', chapterId: 'ch2-whispering-forest' }],
  }),
  item('acc-fox-mask', 'Festival fox mask', 'accessory', 'rare', 'A painted mask from a summer festival stall.', { price: 400 }),
];

export const ENVIRONMENTS: readonly CatalogItem[] = [
  item('env-spring', 'Spring blossoms', 'environment', 'common', 'Cherry trees in full bloom.', { unlocks: [{ type: 'starter' }] }),
  item('env-summer', 'Summer festival', 'environment', 'uncommon', 'Warm evening light and festival lanterns.', { price: 300 }),
  item('env-autumn', 'Autumn maples', 'environment', 'uncommon', 'Red and gold maple leaves drifting down.', { price: 300 }),
  item('env-winter', 'Winter snow', 'environment', 'rare', 'Quiet snowfall over the rooftops.', {
    price: 500,
    unlocks: [{ type: 'chapter', chapterId: 'ch4-mountain-of-echoes' }, { type: 'shop' }],
  }),
  item('env-night', 'Lantern night', 'environment', 'epic', 'A deep blue night lit by paper lanterns.', { price: 800 }),
];

export const DECORATIONS: readonly CatalogItem[] = [
  item('deco-wind-chime', 'Wind chime', 'decoration', 'common', 'A glass fūrin that rings in the breeze.', { price: 150 }),
  item('deco-daruma', 'Daruma doll', 'decoration', 'common', 'A round wishing doll. Fill in one eye when you set a goal.', { price: 180 }),
  item('deco-tea-set', 'Tea set', 'decoration', 'uncommon', 'A small pot and cups for study breaks.', { price: 220 }),
  item('deco-stone-lantern', 'Stone lantern', 'decoration', 'uncommon', 'A garden lantern from Sakura Village.', {
    price: 200,
    unlocks: [{ type: 'chapter', chapterId: 'ch1-sakura-village' }, { type: 'shop' }],
  }),
  item('deco-bonsai', 'Bonsai pine', 'decoration', 'rare', 'A patient little tree from the temple garden.', {
    price: 250,
    unlocks: [{ type: 'chapter', chapterId: 'ch3-ancient-temple' }, { type: 'shop' }],
  }),
  item('deco-koi-pond', 'Koi pond', 'decoration', 'rare', 'A tiny pond with two lazy koi.', { price: 400 }),
  item('deco-torii', 'Little torii', 'decoration', 'epic', 'A miniature vermilion gate.', { price: 600 }),
];

export const COLLECTIBLES: readonly CatalogItem[] = [
  // Chapter cards
  item('card-sakura-village', 'Sakura Village', 'collectible', 'rare', 'Chapter card: you learned all 46 basic hiragana.', { unlocks: [{ type: 'chapter', chapterId: 'ch1-sakura-village' }] }),
  item('card-whispering-forest', 'Whispering Forest', 'collectible', 'rare', 'Chapter card: you mastered voiced sounds.', { unlocks: [{ type: 'chapter', chapterId: 'ch2-whispering-forest' }] }),
  item('card-ancient-temple', 'Ancient Temple', 'collectible', 'epic', 'Chapter card: you learned every yōon combination.', { unlocks: [{ type: 'chapter', chapterId: 'ch3-ancient-temple' }] }),
  item('card-mountain-echoes', 'Mountain of Echoes', 'collectible', 'epic', 'Chapter card: you learned the pronunciation rules.', { unlocks: [{ type: 'chapter', chapterId: 'ch4-mountain-of-echoes' }] }),
  item('card-kyoto', 'Kyoto Reading District', 'collectible', 'legendary', 'Chapter card: you read your first Japanese sentences.', { unlocks: [{ type: 'chapter', chapterId: 'ch5-kyoto-reading' }] }),
  // Found on the adventure map
  item('card-omamori', 'Omamori charm', 'collectible', 'common', 'A small cloth charm for good luck in study.', { unlocks: [{ type: 'map', chapterId: 'ch1-sakura-village', afterLessonId: 'h1-h' }] }),
  item('card-paper-crane', 'Paper crane', 'collectible', 'uncommon', 'An origami crane, folded from a practice sheet.', { unlocks: [{ type: 'map', chapterId: 'ch1-sakura-village', afterLessonId: 'h1-r' }] }),
  item('card-bamboo-flute', 'Bamboo flute', 'collectible', 'uncommon', 'It plays a different note for every voiced sound.', { unlocks: [{ type: 'map', chapterId: 'ch2-whispering-forest', afterLessonId: 'h2-z' }] }),
  item('card-firefly-jar', 'Firefly jar', 'collectible', 'rare', 'A jar of gentle forest light.', { unlocks: [{ type: 'map', chapterId: 'ch2-whispering-forest', afterLessonId: 'h2-b' }] }),
  item('card-temple-bell', 'Temple bell', 'collectible', 'rare', 'Its sound lingers like a long vowel.', { unlocks: [{ type: 'map', chapterId: 'ch3-ancient-temple', afterLessonId: 'h3-ch-ny' }] }),
  item('card-ema', 'Ema plaque', 'collectible', 'uncommon', 'A wooden plaque where visitors write their wishes.', { unlocks: [{ type: 'map', chapterId: 'ch3-ancient-temple', afterLessonId: 'h3-ry-gy' }] }),
  item('card-echo-stone', 'Echo stone', 'collectible', 'rare', 'Speak to it and it answers twice as long.', { unlocks: [{ type: 'map', chapterId: 'ch4-mountain-of-echoes', afterLessonId: 'h4-long' }] }),
  item('card-onigiri', 'Hiker\'s onigiri', 'collectible', 'common', 'A rice ball for the mountain path.', { unlocks: [{ type: 'map', chapterId: 'ch4-mountain-of-echoes', afterLessonId: 'h4-particles' }] }),
  item('card-paper-lantern', 'Paper lantern', 'collectible', 'uncommon', 'It lights up the signs you can now read.', { unlocks: [{ type: 'map', chapterId: 'ch5-kyoto-reading', afterLessonId: 'v5-food' }] }),
  item('card-folding-fan', 'Folding fan', 'collectible', 'rare', 'Painted with your favourite greeting.', { unlocks: [{ type: 'map', chapterId: 'ch5-kyoto-reading', afterLessonId: 'v5-greetings' }] }),
  // Shop cards
  item('card-fuji-print', 'Mountain print', 'collectible', 'uncommon', 'A woodblock-style print of a snowy peak.', { price: 250 }),
  item('card-tanuki-statue', 'Tanuki statue', 'collectible', 'rare', 'A cheerful clay tanuki for the shop counter.', { price: 350 }),
  item('card-golden-koi', 'Golden koi', 'collectible', 'legendary', 'A rare golden fish card for dedicated collectors.', { price: 1200 }),
];

export const CATALOG: readonly CatalogItem[] = [
  ...COMPANIONS,
  ...OUTFITS,
  ...ACCESSORIES,
  ...ENVIRONMENTS,
  ...DECORATIONS,
  ...COLLECTIBLES,
];

const catalogMap = new Map(CATALOG.map((i) => [i.id, i]));

export function getCatalogItem(id: string): CatalogItem | undefined {
  return catalogMap.get(id);
}

export const RARITY_ORDER: readonly Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

export const STARTER_ITEM_IDS = ['env-spring'] as const;

export const MAP_COLLECTIBLES = COLLECTIBLES.flatMap((c) =>
  c.unlocks.filter((u): u is Extract<typeof u, { type: 'map' }> => u.type === 'map').map((u) => ({ item: c, ...u })),
);
