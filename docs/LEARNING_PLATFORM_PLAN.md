# Learning platform upgrade: implementation plan

## Existing architecture (audit)

- **Stack:** React 19, TypeScript, Vite 8, Dexie 4 (IndexedDB), Zustand (transient UI only), Motion, React Router 8, vite-plugin-pwa. Static, offline-first PWA on GitHub Pages. No backend (project rule).
- **Curriculum is code:** `src/curriculum/*` modules (`hiragana`, `vocabulary`) export typed items, lessons and chapters, found through `curriculum/registry.ts`. Items are `KanaItem | WordItem` with stable IDs that all progress records reference.
- **Progress:** Dexie schema v2 (`database/migrations.ts`). `characterProgress` (per-item stats), `reviewItems` (Leitner boxes 0–5), `lessonProgress`, `quizAttempts`, `activityLog`, game tables. Every learning write goes through `runGameTransaction`, which also applies streaks, missions, achievements and idempotent rewards (`rewardLedger`).
- **Engines (pure, tested):** `srs.ts`, `quizEngine.ts` (adaptive multiple choice), `progression.ts` (lesson/chapter locks), `evaluateWriting.ts`.
- **UI:** `features/*` pages, design tokens in `styles/variables.css` (washi/sumi/shu palette), Noto Sans JP + Klee One bundled (kana subsets only).
- **Companions:** 7 original companions, all drawn on one round body (`CompanionAvatar`); lines only react to quiz answers; `affection` is never incremented.
- **Reference reader** (`猫は猫です`): a 12-chapter natural-method graded reader. Each chapter: short narrated text with margin pictures, comic dialogue between recurring characters, a まとめ (pattern summary), れんしゅう (fill-in exercises with three options) and comprehension questions. Grammar order: は/です → の/これ → います/あります/に → adjectives → を+ます → へ/で/に/から/まで → past → 好き/ほしい/たい → て-form → counters/prices → casual forms → と言う/と思う. No licence is stated, so it is used **only as structural inspiration**; all content here is original.

## Reused as is
Dexie + migrations, `runGameTransaction`, reward ledger, achievements, missions, streaks, Leitner SRS, adaptive quiz engine, `QuizRunner`, kana lesson flow (`LessonPage`, `KanaCard`, `MatchPairs`), stroke animation and writing evaluator (now fed with katakana and kanji templates), speech service, backup/restore.

## New
| Area | What |
| --- | --- |
| Kana utilities | Hepburn romaniser for hiragana + katakana (incl. ー, ッ, ファ/ティ…), furigana markup parser with okurigana alignment, answer normaliser for typed answers |
| Katakana | New `katakana` module: 46 basic, voiced, yōon, extended loanword sounds, small ッ and ー rules, loanword lessons, look-alike comparisons. Uses the existing lesson/quiz/SRS/writing flow |
| Kanji | New `kanji` module and `KanjiItem` kind: meanings, on/kun readings, KanjiVG stroke data and components, stroke player (play, step, replay, components), mnemonics kept separate from real origins, vocabulary, example sentences, kanji question types |
| Vocabulary | ~250 words in 20 categories with natural spelling (kana or kanji), examples; readable-gating by known kana/kanji |
| Flashcards | 7 modes (JP→EN, EN→JP, romaji→JP, katakana, kanji, listening, mixed), choose or type, self-grading, graded SRS (again/hard/good/easy ≈ same session/1d/3d/7d), persistent `reviewLog` |
| Grammar | `grammar` module of short lessons (explain → breakdown → use), exercise engine |
| Reading | Recurring cast (Hana, Ren, Mika, Sora, Mori-sensei), conversations polite and casual, 10 exercise types, independent display toggles, Hard Mode |
| Pets | 11 distinct-silhouette SVG pets with personalities, specialty mini-challenges, friendship, milestone unlocks, reactions everywhere, opt-out settings |
| Stages | Performance-based learner stage 1–5 controls default assistance; per-kanji furigana fading |
| Dashboard / Daily | Prioritised dashboard and a 10–20 minute daily session |

## Data structures
- `ModuleId` gains `katakana`, `kanji`, `grammar`. `LearningItem` gains `KanjiItem`. `WordItem` gains `written`, `example`, `stage`.
- Lessons gain types `kanji` and `grammar`. Chapters unlock per module (track), after a module's `unlockAfter` chapters.
- Dexie **v3**: `skillProgress` (grammar points and conversations: attempts, accuracy, Leitner box), `reviewLog` (every flashcard/exercise answer), `dailySessions`. New settings fields are back-filled by the v3 upgrade. Existing data is untouched.

## Conflicts handled
- `BASIC_KANA_IDS`, achievement stats and "46 basic hiragana" counters stay hiragana-only.
- Quiz pools filter by item kind so kanji never become word distractors; kana distractors stay within one script.
- Progression changed from one global chain to per-track chains; hiragana/vocabulary locks are unchanged, so existing tests and progress still hold.
- Companion IDs are kept (owned pets and the active pet survive); only art and personality change.

## Phases
A audit/plan → B foundation (kana utils, stroke data, katakana, schema v3, tracks) → C vocabulary + flashcards → D kanji → E grammar, reading, exercise engine, display settings → F pets → G stages, dashboard, daily session → H tests, e2e, build, browser verification.
