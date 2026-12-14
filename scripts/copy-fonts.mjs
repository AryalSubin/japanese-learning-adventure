// Copies only the font subsets the app needs (kana, Japanese punctuation, Latin
// and Latin Extended for Hepburn macrons) out of the @fontsource packages so the
// offline precache stays small. Run with: node scripts/copy-fonts.mjs
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'src/assets/fonts');
mkdirSync(out, { recursive: true });

const plan = {
  'noto-sans-jp': { weights: [400, 500, 700], subsets: ['latin', 'latin-ext', '119', '117'] },
  'klee-one': { weights: [400, 600], subsets: ['latin', 'latin-ext', '119', '117'] },
};

for (const [family, { weights, subsets }] of Object.entries(plan)) {
  for (const weight of weights) {
    for (const subset of subsets) {
      const name = `${family}-${subset}-${weight}-normal.woff2`;
      copyFileSync(join(root, 'node_modules/@fontsource', family, 'files', name), join(out, name));
      console.log('copied', name);
    }
  }
}
