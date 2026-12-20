import { JOKES, type Joke, type JokeTopic } from './jokes';

/**
 * Picks the pet's next joke:
 *  - never one heard recently (remembered across visits, on this device);
 *  - preferably about what the learner is studying now, and about
 *    characters they already know (a joke about a kana you haven't met yet
 *    isn't funny, it's homework);
 *  - when every joke has been told, the book starts over, keeping the most
 *    recent ones out so the same joke never comes back straight away.
 */

const KEY = 'kq-pet-jokes-heard';
const KEEP_OUT_AFTER_RESET = 20;

function heard(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function remember(list: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* Private mode or full storage: the pet just forgets. */
  }
}

export function pickJoke(opts: { topic?: JokeTopic; known?: ReadonlySet<string>; rng?: () => number; jokes?: readonly Joke[] } = {}): Joke {
  const { topic, known, rng = Math.random, jokes = JOKES } = opts;
  let past = heard();
  let fresh = jokes.filter((j) => !past.includes(j.id));
  if (fresh.length === 0) {
    past = past.slice(-KEEP_OUT_AFTER_RESET);
    fresh = jokes.filter((j) => !past.includes(j.id));
  }

  // On-topic jokes lead. One whose kanji you haven't met yet still counts as
  // on-topic (the furigana carries it), just a little less.
  const weight = (j: Joke) => {
    const knowsChars = !j.chars || !known || [...j.chars].every((c) => known.has(c));
    if (topic && j.topic === topic) return knowsChars ? (j.chars ? 10 : 8) : 4;
    if (j.chars && !knowsChars) return 0.15;
    if (j.topic === 'any') return 2;
    return 0.6;
  };
  const total = fresh.reduce((a, j) => a + weight(j), 0);
  let r = rng() * total;
  let chosen = fresh[fresh.length - 1]!;
  for (const j of fresh) {
    r -= weight(j);
    if (r <= 0) {
      chosen = j;
      break;
    }
  }
  remember([...past.filter((id) => id !== chosen.id), chosen.id]);
  return chosen;
}

/** Forget what's been heard (tests). */
export function resetHeardJokes() {
  remember([]);
}
