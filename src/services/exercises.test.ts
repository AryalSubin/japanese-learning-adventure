import { describe, expect, it } from 'vitest';
import { GRAMMAR_POINTS } from '../curriculum/grammar/points';
import { exerciseMarkup, markupProblems } from '../curriculum/markupCheck';
import { choiceJa, match, mistake, order } from '../curriculum/exerciseBuilders';
import { correctedSentence, gradeExercise, isCorrectOrder, matchScore, scrambledOrder, sessionAccuracy, validateExercise } from './exerciseEngine';
import { LESSONS_IN_ORDER } from '../curriculum/registry';
import { jpPlain } from '../utils/furigana';

describe('exercise engine', () => {
  const ord = order('t-o', 'I eat bread.', ['私|わたし', 'は', 'パン', 'を', '食べます|たべます', '。'], 'x');
  it('grades choices by index', () => {
    const c = choiceJa('t-c', 'particle', 'p', { jp: 'A ＿ B' }, ['は', 'を'], 'because');
    expect(gradeExercise(c, { kind: 'choice', choice: 0 }).correct).toBe(true);
    expect(gradeExercise(c, { kind: 'choice', choice: 1 }).correct).toBe(false);
  });
  it('accepts the target order and listed alternatives only', () => {
    expect(isCorrectOrder(ord, [0, 1, 2, 3, 4, 5])).toBe(true);
    expect(isCorrectOrder(ord, [2, 3, 0, 1, 4, 5])).toBe(false);
    const alt = order('t-a', 'x', ['今日|きょう', '私|わたし', 'は', '行きます|いきます'], 'x', [[1, 2, 0, 3]]);
    expect(isCorrectOrder(alt, [1, 2, 0, 3])).toBe(true);
    expect(isCorrectOrder(ord, [0, 1, 2, 3, 4])).toBe(false);
    expect(isCorrectOrder(ord, [0, 0, 2, 3, 4, 5])).toBe(false);
  });
  it('treats identical tokens as interchangeable', () => {
    const dup = order('t-d', 'x', ['ねこ', 'と', 'ねこ', 'です'], 'x');
    expect(isCorrectOrder(dup, [2, 1, 0, 3])).toBe(true);
  });
  it('never hands out an already solved scramble', () => {
    for (let i = 0; i < 30; i++) expect(isCorrectOrder(ord, scrambledOrder(ord))).toBe(false);
  });
  it('requires the right token and the right fix for mistakes', () => {
    const m = mistake('t-m', '私|わたし を ハナ です 。', 'を', ['は', 'に'], 'I am Hana.', 'x');
    expect(m.wrongIndex).toBe(1);
    expect(gradeExercise(m, { kind: 'mistake', tapped: 1, fix: 0 }).correct).toBe(true);
    expect(gradeExercise(m, { kind: 'mistake', tapped: 1, fix: 1 }).correct).toBe(false);
    expect(gradeExercise(m, { kind: 'mistake', tapped: 2, fix: 0 }).correct).toBe(false);
    expect(correctedSentence(m)).toBe('私はハナです。');
    expect(() => mistake('t-x', 'ねこ です', 'を', ['は'], 'x', 'x')).toThrow();
  });
  it('scores matching partially', () => {
    const mt = match('t-mt', [['はい', 'yes'], ['いいえ', 'no'], ['ねこ', 'cat']]);
    expect(matchScore(mt, [0, 1, 2])).toBe(1);
    const r = gradeExercise(mt, { kind: 'match', mapping: [1, 0, 2] });
    expect(r.correct).toBe(false);
    expect(r.score).toBeCloseTo(1 / 3);
    expect(sessionAccuracy([r, { exerciseId: 'a', correct: true, score: 1 }])).toBeCloseTo(2 / 3);
  });
});

describe('grammar content', () => {
  it('has a grammar lesson for every point, in order', () => {
    const lessons = LESSONS_IN_ORDER.filter((l) => l.type === 'grammar');
    expect(lessons.map((l) => l.grammarId)).toEqual(GRAMMAR_POINTS.map((p) => p.id));
  });
  it('keeps every exercise valid and every id unique', () => {
    const ids = new Set<string>();
    for (const p of GRAMMAR_POINTS) {
      expect(p.exercises.length, p.id).toBeGreaterThanOrEqual(4);
      for (const ex of p.exercises) {
        expect(ids.has(ex.id), ex.id).toBe(false);
        ids.add(ex.id);
        expect(validateExercise(ex)).toEqual([]);
      }
    }
  });
  it('gives every kanji a reading that lines up', () => {
    const problems: string[] = [];
    for (const p of GRAMMAR_POINTS) {
      problems.push(...markupProblems(p.breakdown.ja, `${p.id} breakdown`));
      p.breakdown.parts.forEach((part, i) => problems.push(...markupProblems(part.jp, `${p.id} part ${i}`)));
      p.examples.forEach((e, i) => problems.push(...markupProblems(e.ja, `${p.id} example ${i}`)));
      for (const ex of p.exercises) for (const m of exerciseMarkup(ex)) problems.push(...markupProblems(m, ex.id));
    }
    expect(problems).toEqual([]);
  });
  it('builds the breakdown from the model sentence', () => {
    for (const p of GRAMMAR_POINTS) {
      const parts = p.breakdown.parts.map((x) => jpPlain(x.jp)).join('');
      expect(jpPlain(p.breakdown.ja).startsWith(parts), p.id).toBe(true);
    }
  });
  it('makes every mistake exercise actually change the sentence', () => {
    for (const p of GRAMMAR_POINTS)
      for (const ex of p.exercises) if (ex.kind === 'mistake') expect(correctedSentence(ex), ex.id).not.toBe(jpPlain(ex.jp));
  });
});

import { CONVERSATIONS } from '../curriculum/conversations/data';
import { CAST } from '../curriculum/conversations/cast';
import { getGrammarPoint } from '../curriculum/grammar/points';

describe('conversation content', () => {
  it('has unique ids, known speakers and grammar, and enough practice', () => {
    const ids = new Set<string>();
    for (const c of CONVERSATIONS) {
      expect(ids.has(c.id), c.id).toBe(false);
      ids.add(c.id);
      expect(c.lines.length, c.id).toBeGreaterThanOrEqual(5);
      expect(c.exercises.length, c.id).toBeGreaterThanOrEqual(4);
      for (const l of c.lines) expect(CAST[l.speaker], `${c.id} ${l.speaker}`).toBeDefined();
      for (const g of c.grammar) expect(getGrammarPoint(g), `${c.id} ${g}`).toBeDefined();
      for (const ex of c.exercises) {
        expect(ids.has(ex.id), ex.id).toBe(false);
        ids.add(ex.id);
        expect(ex.id.startsWith(`${c.id}-`), ex.id).toBe(true);
        expect(validateExercise(ex)).toEqual([]);
        if (ex.kind === 'choice' && ex.speaker) expect(CAST[ex.speaker as keyof typeof CAST], ex.id).toBeDefined();
      }
    }
  });
  it('covers the core everyday scenarios, polite and casual', () => {
    expect(CONVERSATIONS.length).toBeGreaterThanOrEqual(15);
    const registers = new Set(CONVERSATIONS.map((c) => c.register));
    expect(registers.has('polite') && registers.has('casual')).toBe(true);
    for (const who of ['hana', 'ren', 'mika', 'sora'] as const) expect(CONVERSATIONS.filter((c) => c.lines.some((l) => l.speaker === who)).length, who).toBeGreaterThanOrEqual(5);
  });
  it('gives every kanji a reading that lines up', () => {
    const problems: string[] = [];
    for (const m of Object.values(CAST)) problems.push(...markupProblems(m.ja, `cast ${m.id}`));
    for (const c of CONVERSATIONS) {
      problems.push(...markupProblems(c.titleJa, `${c.id} title`));
      c.lines.forEach((l, i) => {
        problems.push(...markupProblems(l.ja, `${c.id} line ${i}`));
        for (const [v] of l.vocab ?? []) problems.push(...markupProblems(v, `${c.id} line ${i} vocab`));
      });
      for (const ex of c.exercises) for (const m of exerciseMarkup(ex)) problems.push(...markupProblems(m, ex.id));
    }
    expect(problems).toEqual([]);
  });
  it('only glosses words that appear in the line', () => {
    const missing: string[] = [];
    for (const c of CONVERSATIONS)
      c.lines.forEach((l, i) => {
        const line = jpPlain(l.ja);
        for (const [v] of l.vocab ?? []) if (!line.includes(jpPlain(v))) missing.push(`${c.id} line ${i}: ${jpPlain(v)}`);
      });
    expect(missing).toEqual([]);
  });
});
