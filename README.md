# Japanese Learning Adventure (かなのたび)

An offline-first web app for learning Japanese from zero. It starts with hiragana, then moves on to voiced sounds, combinations, pronunciation rules and your first words and sentences. Lessons, spaced-repetition revision and optional writing practice are wrapped in a gentle adventure with a companion, a map, collectibles and daily missions.

The app is a **frontend-only** React + TypeScript application. There is no server, account, database service or cloud sync. Your progress is stored in your browser (IndexedDB), and the built app is a folder of static files that works offline once loaded.

## Quick start

Requires Node.js 20 or newer (tested with Node 24). Node and npm are used **only as development and build tools**; nothing runs on a server at runtime.

```bash
npm install        # install dependencies
npm run dev        # start the Vite dev server at http://localhost:5173
npm run build      # type-check and build static files into dist/
npm run preview    # serve dist/ at http://localhost:4173 to test the real build
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server with hot reload. The service worker is disabled in dev. |
| `npm run build` | Type-checks, then writes the production build and service worker to `dist/`. |
| `npm run preview` | Serves `dist/` locally. Use it to test offline mode and installation. |
| `npm run typecheck` | Type-checks app and tooling code. |
| `npm test` | Unit and component tests (Vitest + React Testing Library + fake IndexedDB). |
| `npm run test:e2e` | Builds, then runs end-to-end tests (Playwright) against `vite preview`. |
| `npm run generate:strokes` | Rebuilds stroke-order data from KanjiVG (needs internet; cached afterwards). |
| `npm run generate:icons` | Re-renders the PWA icons in `public/icons/`. |
| `npm run copy:fonts` | Copies the needed font subsets from `@fontsource` into `src/assets/fonts/`. |

End-to-end tests use your installed Google Chrome by default. To use Playwright's own browser instead, run `npx playwright install chromium`, then `PW_CHANNEL=chromium npm run test:e2e`.

### Why Vite, not "Live Server"

Use `npm run dev` for development and `npm run preview` to check the production build. Don't open `index.html` directly or serve the project folder with a VS Code "Live Server"-style extension:

- The source is TypeScript and JSX. Browsers can't run it until Vite compiles it.
- Imports such as `react` or `dexie` are package names that Vite resolves. A plain static server can't.
- Routes like `/learn/h1-k` need a fallback to `index.html`. `vite preview` and the service worker provide it.
- The service worker and the virtual PWA modules only exist in the Vite build.

A static server is fine for the **built** `dist/` folder, as long as it serves `index.html` for unknown paths (see Deployment).

## Deployment

`npm run build` produces `dist/`, a self-contained static site. Host it on any static host (GitHub Pages, Netlify, Cloudflare Pages, an nginx folder, and so on). Two requirements:

1. **HTTPS.** Service workers, installation and persistent storage only work over HTTPS, or on `http://localhost` during development.
2. **SPA fallback.** Unknown paths must return `index.html`, so that deep links like `/practice/revision` work on first load. After the first load, the service worker handles this offline.

By default the app is built for the site root (`/`). To serve it from a subfolder, set `BASE_PATH` at build time (with leading and trailing slashes), for example `BASE_PATH=/kana/ npm run build`.

### GitHub Pages

[.github/workflows/deploy.yml](.github/workflows/deploy.yml) builds and publishes the site on every push to `main`. It runs the unit tests, builds with `BASE_PATH=/<repo-name>/`, and copies `index.html` to `404.html` because Pages has no SPA fallback. The site appears at `https://<user>.github.io/<repo-name>/`.

One-time setup: in the repository, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.

Progress is stored per origin, and every Pages project site of one account shares the origin `https://<user>.github.io`. The app's database has its own name, so other sites there won't overwrite it, but they could read it.

## Browser requirements and data

- **Supported browsers:** current Chrome, Edge, Firefox and Safari (desktop and mobile). The app needs IndexedDB. If the browser blocks it (some private modes), the app explains this instead of failing silently.
- **Where progress lives:** in IndexedDB, scoped to the site's origin (scheme + host + port). `localhost:5173` (dev) and `localhost:4173` (preview) are different origins, so they have **separate progress**. So does each deployed domain.
- **Clearing data:** clearing site data or browsing history, uninstalling the browser, or private-mode windows will **erase progress**. The app asks the browser for persistent storage, and you can request it again in Settings → Storage. Browsers may still evict data when the device runs very low on space.
- **Backups:** Settings → Your data → *Export backup* downloads `japanese-learning-backup.json`. *Import backup* works like this:
  1. It validates the file first; an invalid file changes nothing.
  2. It saves a recovery point of your current data.
  3. It asks for confirmation.
  4. It **replaces** your progress in a single transaction.

  *Reset progress* also saves a recovery point first. The last 10 recovery points can be restored from Settings.
- **Offline:** after the first visit, the whole app (code, fonts, icons, curriculum, stroke data) is cached by the service worker and works without a connection. When a new version is deployed, the app offers to reload.
- **Installation:** when the app opens, a card offers to install it (also in Settings → Install the app). In Chrome and Edge (desktop and Android) it opens the browser's install dialog. On iPhone and iPad, browsers can't show an install dialog, so the card explains *Share → Add to Home Screen*. On iPhone and iPad the home-screen app has **its own storage, separate from the browser**: move progress with Export/Import. Desktop Firefox can't install web apps, so no card appears there.
- **Pronunciation:** uses the Web Speech API with a Japanese (`ja-JP`) voice installed on your device. Availability varies:
  - Windows and macOS include Japanese voices (on Windows you may need to add the Japanese speech pack in *Settings → Time & language → Speech*).
  - Android uses Google TTS.
  - On Linux, Chrome may only offer online voices.

  If no Japanese voice exists, Settings says so and the rest of the app still works. Some online voices need a connection even when the app itself is offline.
- **Sound:** nothing plays until your first tap or click. Sound effects and the optional background music are synthesised live with the Web Audio API, so there are no audio files to download.

## How learning works

- **Five tracks**, each with its own lessons, opened by earlier progress (Learn page tabs):
  - **Hiragana:** the 46 basic characters in chart rows, then dakuten/handakuten, yōon and pronunciation rules (small っ, long vowels, particles は/へ/を, punctuation).
  - **Katakana** (after the first hiragana chapter): basic characters, look-alikes (シ/ツ, ソ/ン, ク/ケ/タ), dakuten, small ャュョ, small ッ, the long-vowel mark ー, combinations for foreign sounds (ファ, ティ…), loanwords and names.
  - **First words** (after hiragana): beginner vocabulary and short readings. Words are stored in kana but shown in their natural spelling (パン, 猫) once you can read it.
  - **Kanji** (after hiragana): 50 beginner kanji in packs of five, each with meaning, on/kun readings, stroke count, a step-by-step stroke player, parts, a memory aid kept separate from real etymology, words and example sentences with furigana.
  - **Grammar** (after the second hiragana chapter): 13 short lessons from A は B です to the て-form, each with a pattern, explanation, sentence breakdown, examples and explained exercises.

  Romanisation is modified Hepburn throughout. Every example word uses only characters already taught, and automated tests check romanisation, readings and furigana alignment.
- **Lessons** introduce each item, then a matching exercise and a quiz. **Scoring 80% or more passes a kana/word lesson** (70% for grammar) and unlocks the next one. Writing practice is always optional.
- **Conversations (Read):** 17 everyday scenes with a recurring cast (Hana, Ren, Mika, Sora and Mori-sensei) in polite and casual Japanese, with independent, remembered switches for romaji, furigana, English, word meanings, grammar hints and character notes. **Hard Mode** shows Japanese only until you answer. Each scene ends with comprehension, reply, particle, word-order, find-the-mistake and matching questions; every answer is explained, including why the other choices are wrong.
- **Flashcards:** seven modes (Japanese → meaning, English → Japanese, romaji → Japanese, katakana words, kanji, listening, mixed), 20 topics, flip/choose/type answers, Easy/Medium/Hard/Still-learning grading, missed cards repeated in the same session, and a review history.
- **Spaced repetition** (Leitner, six boxes: 10 minutes, 1, 3, 7, 14, 30 days) is shared by quizzes and flashcards. Hard keeps a card close (about a day), Good moves it on, Easy jumps ahead, a miss restarts it.
- **Learner stages** (1–5) fade help as you prove yourself: romaji first, then furigana for kanji you know, then translations until after you answer. Every setting can be overridden.
- **Daily session:** a 10, 15 or 20-minute plan (review, something new, script practice, a sentence pattern, a conversation and an optional pet challenge). Steps tick themselves off as you finish them and can be skipped.
- **Pets:** 11 original pets (Shiba, cat, fox, rabbit, tanuki, koi, dragon, penguin, owl, panda, capybara) with their own personalities and lines in Japanese with translations. Friendship grows as you study; new pets unlock through milestones (first katakana chapter, 30 words, first kanji pack, five conversations, a week's streak…) or coins. They never gate learning and can be turned off, shrunk or dismissed.
- **Game layer:** XP and levels, coins, achievements, a cosmetic shop (fixed prices, no random loot boxes), map collectibles, three daily missions, and a gentle streak with freezes. Every reward is recorded once in a reward ledger, so retries and double clicks can't grant duplicates.

## Architecture

```
src/
  app/            router (code-split pages) and providers (database gate, motion prefs)
  curriculum/     static, typed content + registry (hiragana, katakana, vocabulary,
                  kanji, grammar, conversations)
  database/       Dexie schema + versioned migrations, repositories, backup validation
  services/       pure engines (srs, quizEngine, progression) and app services
                  (learning, practice, backup, speech, audio, game transactions)
  game/           achievements, missions, rewards ledger, streaks, shop, companions, map
  features/       pages: dashboard, learning, grammar, reading, flashcards, daily,
                  exercises, pets, chart, quizzes, writing, progress, adventure,
                  collection, settings
  components/     shared UI (layout, companion art, celebrations, charts, dialogs)
  hooks/          live IndexedDB queries (dexie-react-hooks), speech, async actions
  stores/         Zustand store for transient UI state only (toasts, celebrations)
  styles/         design tokens, global styles, animations, responsive layout
e2e/              Playwright tests (lesson flow, persistence, backup, offline, writing, mobile)
scripts/          build-time helpers (stroke data, fonts, icons)
```

Key decisions:

- **IndexedDB is the single source of truth.** Pages read with live queries and never copy learning data into global state. Zustand holds only transient UI state.
- **Curriculum is code.** Lessons and items are typed TypeScript modules found through a registry. A new module (for example katakana) is a new folder registered in `curriculum/registry.ts`, with the same lesson, quiz and SRS engines.
- **Transactions everywhere progress changes.** Finishing a quiz saves the attempt, lesson progress, SRS state, rewards, missions, achievements and the activity log in one Dexie transaction (`runGameTransaction`). A failure rolls everything back.
- **Idempotent rewards.** Every grant has a stable key in the `rewardLedger` table (for example `lesson:h1-k`), so a reward can only be granted once.
- **Schema migrations.** `database/migrations.ts` holds every schema version with its upgrade function. Version 2 added the activity log and backfilled it from quiz history; version 3 added skill progress (grammar, conversations), the review log and daily sessions, and backfilled new settings, keeping all existing progress.
- **Engines are pure functions** (`srs.ts`, `quizEngine.ts`, `progression.ts`, `levels.ts`, `evaluateWriting.ts`), unit-tested without a browser.

## Tests

- `npm test`: 160 unit and component tests. They cover curriculum integrity (romanisation, examples only using taught characters, stroke data, kanji readings and stroke counts, furigana alignment in every sentence), grammar and conversation exercise data, SRS scheduling and grading, quiz and flashcard generation, stages, daily planning, pets, and the database (migrations v1→v3 keep progress, rollback on failure, idempotent rewards, flashcard/exercise/daily persistence, backup import/export/reset).
- `npm run test:e2e`: 12 browser tests against the production build: lesson flow and persistence, locked lessons, the new pages, answering a conversation, backup export/reset/import, invalid backups, offline reload, canvas drawing and the phone layout.

## Credits

See [ASSET_CREDITS.md](ASSET_CREDITS.md). In short:
- Stroke data comes from KanjiVG (CC BY-SA 3.0).
- The fonts are Noto Sans JP and Klee One (SIL Open Font License), bundled locally.
- All companions, scenery, sound effects and music are original to this project.
