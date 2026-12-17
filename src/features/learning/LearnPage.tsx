import { Link, useSearchParams } from 'react-router';
import { MODULES, chaptersOf, getItem, getLesson } from '../../curriculum/registry';
import type { ModuleId } from '../../types/curriculum';
import { computeChapterStates, computeLessonStates, recommendedLessonIn, trackPrerequisites } from '../../services/progression';
import { useCompletedLessons, useLessonProgress } from '../../hooks/useLiveData';
import { Icon } from '../../components/shared/Icon';
import { Loading, PageHeader, Seal } from '../../components/shared/Bits';
import './learning.css';

const TYPE_LABEL = { kana: 'Characters', rule: 'Pronunciation rule', vocab: 'Vocabulary', reading: 'Reading', review: 'Chapter review', kanji: 'Kanji', grammar: 'Grammar' } as const;

function lessonGlyph(itemId: string): string {
  const item = getItem(itemId);
  if (!item) return '';
  const text = item.kind === 'word' && item.written && item.moduleId !== 'vocabulary' ? item.written : item.kana;
  return [...text].slice(0, 3).join('');
}

/** Learning tracks in the order they are shown. */
export const TRACK_ORDER: readonly ModuleId[] = ['hiragana', 'katakana', 'vocabulary', 'kanji', 'grammar'];
const TRACK_JA: Record<ModuleId, string> = { hiragana: 'ひらがな', katakana: 'カタカナ', vocabulary: 'ことば', kanji: 'かんじ', grammar: 'ぶんぽう' };

export default function LearnPage() {
  const completed = useCompletedLessons();
  const progress = useLessonProgress();
  const [params, setParams] = useSearchParams();
  if (!completed || !progress) return <Loading />;

  const tracks = TRACK_ORDER.map((id) => MODULES.find((m) => m.id === id)).filter((m) => m !== undefined);
  const lessonStates = computeLessonStates(completed);
  const chapterStates = computeChapterStates(completed);
  const requested = params.get('track') as ModuleId | null;
  // Default: the first track with something to do, so returning learners land where they left off.
  const fallback = tracks.find((m) => recommendedLessonIn(m.id, completed))?.id ?? 'hiragana';
  const trackId: ModuleId = requested && tracks.some((m) => m.id === requested) ? requested : fallback;
  const track = tracks.find((m) => m.id === trackId)!;
  const next = recommendedLessonIn(trackId, completed);
  const best = new Map(progress.map((p) => [p.lessonId, p]));
  const prereq = trackPrerequisites(trackId, completed);

  return (
    <div className="page">
      <PageHeader title="Lessons" ja="まなぶ">
        Five tracks that grow together. Lessons in a track open in order: pass each quiz with 80% or more to open the next. Writing practice is always optional.
      </PageHeader>

      <div className="track-tabs" role="tablist" aria-label="Learning tracks">
        {tracks.map((m) => {
          const ids = chaptersOf(m.id).flatMap((c) => c.lessonIds);
          const done = ids.filter((id) => completed.has(id)).length;
          const locked = trackPrerequisites(m.id, completed).length > 0;
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={m.id === trackId}
              className={`track-tab ${m.id === trackId ? 'is-on' : ''} ${locked ? 'is-locked' : ''}`}
              onClick={() => setParams({ track: m.id }, { replace: true })}
            >
              <span className="track-ja" lang="ja" aria-hidden="true">{TRACK_JA[m.id]}</span>
              <strong>{m.trackLabel ?? m.title}</strong>
              <span className="small text-soft">
                {locked ? (
                  <>
                    <Icon name="lock" size={12} /> Locked
                  </>
                ) : (
                  `${done}/${ids.length}`
                )}
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-soft track-desc">{track.description}</p>
      {prereq.length > 0 && (
        <p className="notice info">
          <Icon name="lock" size={16} /> Opens after you finish {prereq.map((c) => `${c.title} (${c.region})`).join(' and ')}.
        </p>
      )}

      <div className="chapter-list" role="tabpanel" aria-label={track.title}>
        {chaptersOf(trackId).map((chapter, chapterIndex) => {
          const state = chapterStates.get(chapter.id);
          const done = chapter.lessonIds.filter((id) => completed.has(id)).length;
          return (
            <section key={chapter.id} className={`chapter-block ${state}`} aria-labelledby={`${chapter.id}-h`}>
              <header className="chapter-head">
                <span className="chapter-num" aria-hidden="true">
                  {chapterIndex + 1}
                </span>
                <div>
                  <h2 id={`${chapter.id}-h`}>
                    {chapter.title}
                    <span className="text-soft chapter-region">
                      {chapter.region} <span lang="ja">{chapter.regionJa}</span>
                    </span>
                  </h2>
                  <p className="text-soft small">{chapter.description}</p>
                </div>
                <span className="chip" style={{ marginLeft: 'auto' }}>
                  {state === 'locked' ? (
                    <>
                      <Icon name="lock" size={14} /> Locked
                    </>
                  ) : (
                    `${done}/${chapter.lessonIds.length}`
                  )}
                </span>
              </header>
              <ol className="lesson-list">
                {chapter.lessonIds.map((id) => {
                  const lesson = getLesson(id)!;
                  const ls = lessonStates.get(id) ?? 'locked';
                  const record = best.get(id);
                  const kana = lesson.type === 'kana' || lesson.type === 'kanji' ? lesson.itemIds.map((i) => getItem(i)?.kana).join(' ') : undefined;
                  const content = (
                    <>
                      <span className="lesson-kana kana" lang="ja" aria-hidden="true">
                        {kana ?? (lesson.type === 'review' ? 'まとめ' : lessonGlyph(lesson.itemIds[0]!))}
                      </span>
                      <span className="lesson-info">
                        <strong>{lesson.title}</strong>
                        <span className="small text-soft">
                          {TYPE_LABEL[lesson.type]}
                          {record && record.attempts > 0 ? ` · best ${Math.round(record.bestAccuracy * 100)}%` : ''}
                        </span>
                      </span>
                      <span className="lesson-status">
                        {ls === 'completed' ? (
                          <Seal size={36} label="Completed" />
                        ) : ls === 'locked' ? (
                          <Icon name="lock" size={18} aria-label="Locked" />
                        ) : next?.id === id ? (
                          <span className="chip chip-shu">Next</span>
                        ) : (
                          <Icon name="arrowRight" size={18} />
                        )}
                      </span>
                    </>
                  );
                  return (
                    <li key={id}>
                      {ls === 'locked' ? (
                        <div className="lesson-row locked" aria-disabled="true">
                          {content}
                        </div>
                      ) : (
                        <Link to={`/learn/${id}`} className={`lesson-row ${ls} ${next?.id === id ? 'is-next' : ''}`}>
                          {content}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>
    </div>
  );
}
