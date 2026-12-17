import { Link } from 'react-router';
import { CHAPTERS, getItem, getLesson } from '../../curriculum/registry';
import { computeChapterStates, computeLessonStates, recommendedLesson } from '../../services/progression';
import { useCompletedLessons, useLessonProgress } from '../../hooks/useLiveData';
import { Icon } from '../../components/shared/Icon';
import { Loading, PageHeader, Seal } from '../../components/shared/Bits';
import './learning.css';

const TYPE_LABEL = { kana: 'Characters', rule: 'Pronunciation rule', vocab: 'Vocabulary', reading: 'Reading', review: 'Chapter review', kanji: 'Kanji', grammar: 'Grammar' } as const;

export default function LearnPage() {
  const completed = useCompletedLessons();
  const progress = useLessonProgress();
  if (!completed || !progress) return <Loading />;

  const lessonStates = computeLessonStates(completed);
  const chapterStates = computeChapterStates(completed);
  const next = recommendedLesson(completed);
  const best = new Map(progress.map((p) => [p.lessonId, p]));

  return (
    <div className="page">
      <PageHeader title="Lessons" ja="まなぶ">
        Lessons unlock in order. Pass each lesson's quiz with 80% or more to open the next one. Writing practice is always optional.
      </PageHeader>

      <div className="chapter-list">
        {CHAPTERS.map((chapter) => {
          const state = chapterStates.get(chapter.id);
          const done = chapter.lessonIds.filter((id) => completed.has(id)).length;
          return (
            <section key={chapter.id} className={`chapter-block ${state}`} aria-labelledby={`${chapter.id}-h`}>
              <header className="chapter-head">
                <span className="chapter-num" aria-hidden="true">
                  {chapter.order}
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
                  const kana = lesson.type === 'kana' ? lesson.itemIds.map((i) => getItem(i)?.kana).join(' ') : undefined;
                  const content = (
                    <>
                      <span className="lesson-kana kana" lang="ja" aria-hidden="true">
                        {kana ?? (lesson.type === 'review' ? 'まとめ' : getItem(lesson.itemIds[0]!)?.kana.slice(0, 3))}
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
