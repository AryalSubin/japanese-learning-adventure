import { Link } from 'react-router';
import { CHAPTERS, getLesson, getItem } from '../../curriculum/registry';
import type { Chapter } from '../../types/curriculum';
import { computeChapterStates, computeLessonStates, recommendedLesson, type LessonState } from '../../services/progression';
import { mapCollectibleState } from '../../game/adventure/chapterService';
import { getCatalogItem, MAP_COLLECTIBLES } from '../../game/shop/catalog';
import { emblemFor } from '../../game/shop/itemIcons';
import { pickUpMapCollectible } from '../../services/learningService';
import { useActiveCompanion, useCompletedLessons, useOwnedItemIds } from '../../hooks/useLiveData';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { useUiStore } from '../../stores/uiStore';
import { CompanionAvatar } from '../../components/companion/CompanionAvatar';
import { Icon } from '../../components/shared/Icon';
import { Loading, PageHeader, Seal } from '../../components/shared/Bits';
import { REGION_COLORS, RegionScenery } from './RegionScenery';
import './adventure.css';

const STEP = 112;
const PAD_TOP = 64;
const PAD_BOTTOM = 56;

function nodeX(index: number, chapterOrder: number): number {
  return 50 + 17 * Math.sin(index * 1.05 + chapterOrder * 1.7);
}

/** Smooth path through points (Catmull-Rom converted to cubic Béziers). */
function smoothPath(points: readonly [number, number][]): string {
  if (points.length < 2) return '';
  let d = `M${points[0]![0]},${points[0]![1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]!;
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const p3 = points[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
  }
  return d;
}

export default function AdventurePage() {
  const completed = useCompletedLessons();
  const owned = useOwnedItemIds();
  const companion = useActiveCompanion();
  if (!completed || !owned) return <Loading />;

  const chapterStates = computeChapterStates(completed);
  const lessonStates = computeLessonStates(completed);
  // The map is the main journey (hiragana, then words); other tracks live on the Learn page.
  const journey = CHAPTERS.filter((c) => c.moduleId === 'hiragana' || c.moduleId === 'vocabulary');
  const journeyIds = new Set(journey.flatMap((c) => c.lessonIds));
  const next = recommendedLesson(completed);
  const current = next && journeyIds.has(next.id) ? next : undefined;

  return (
    <div className="page adventure-page">
      <PageHeader title="Adventure map" ja="ちず">
        Every lesson moves you along the road. Finish a region to earn its reward, and look out for items left along the path.
      </PageHeader>
      <p className="small text-soft" style={{ marginTop: 'calc(-1 * var(--s-4))', marginBottom: 'var(--s-5)' }}>
        This road follows hiragana and your first words. Katakana, kanji and grammar have their own tracks on the <Link to="/learn">Learn</Link> page.
      </p>
      <div className="adventure-map">
        {journey.map((chapter) => (
          <Region
            key={chapter.id}
            chapter={chapter}
            state={chapterStates.get(chapter.id) ?? 'locked'}
            lessonStates={lessonStates}
            currentLessonId={current?.id}
            completed={completed}
            owned={owned}
            companion={companion}
          />
        ))}
      </div>
    </div>
  );
}

interface RegionProps {
  chapter: Chapter;
  state: 'locked' | 'available' | 'completed';
  lessonStates: Map<string, LessonState>;
  currentLessonId: string | undefined;
  completed: Set<string>;
  owned: Set<string>;
  companion: ReturnType<typeof useActiveCompanion>;
}

function Region({ chapter, state, lessonStates, currentLessonId, completed, owned, companion }: RegionProps) {
  const colors = REGION_COLORS[chapter.theme];
  const n = chapter.lessonIds.length;
  const height = PAD_TOP + (n - 1) * STEP + PAD_BOTTOM;
  const points = chapter.lessonIds.map((_, i) => [nodeX(i, chapter.order), PAD_TOP + i * STEP] as [number, number]);
  const fullPath = smoothPath([[points[0]![0], 0], ...points, [points[n - 1]![0], height]]);
  const done = chapter.lessonIds.filter((id) => completed.has(id)).length;
  const doneIndex = chapter.lessonIds.reduce((last, id, i) => (completed.has(id) ? i : last), -1);
  const walked = doneIndex >= 0 ? smoothPath([[points[0]![0], 0], ...points.slice(0, doneIndex + 1)]) : '';
  const collectibles = MAP_COLLECTIBLES.filter((m) => m.chapterId === chapter.id);
  const rewardNames = chapter.reward.itemIds.map((id) => getCatalogItem(id)?.name).filter(Boolean);

  return (
    <section className={`region region-${chapter.theme} ${state}`} aria-labelledby={`${chapter.id}-title`} style={{ ['--region-ground' as string]: colors.ground, ['--region-far' as string]: colors.far, ['--region-accent' as string]: colors.accent }}>
      <header className="region-head">
        <span className="region-ja kana" lang="ja" aria-hidden="true">
          {chapter.regionJa}
        </span>
        <div className="region-title">
          <span className="small text-soft">Chapter {chapter.order} · {chapter.title}</span>
          <h2 id={`${chapter.id}-title`}>{chapter.region}</h2>
          <p className="small text-soft">{chapter.description}</p>
        </div>
        <div className="region-meta">
          {state === 'completed' ? (
            <Seal size={52} text="とうちゃく" label="Region complete" />
          ) : state === 'locked' ? (
            <span className="chip">
              <Icon name="lock" size={14} /> Locked
            </span>
          ) : (
            <span className="chip chip-sakura">
              {done}/{n} lessons
            </span>
          )}
          <span className="small text-soft region-reward">
            Reward: {chapter.reward.xp} XP, {chapter.reward.coins} coins{rewardNames.length ? `, ${rewardNames.join(', ')}` : ''}
          </span>
        </div>
      </header>

      <div className="region-band" style={{ height }}>
        <svg className="region-scenery left" viewBox={`0 0 260 ${height}`} width="260" height={height} aria-hidden="true">
          <RegionScenery theme={chapter.theme} height={height} />
        </svg>
        <svg className="region-scenery right" viewBox={`740 0 260 ${height}`} width="260" height={height} aria-hidden="true">
          <RegionScenery theme={chapter.theme} height={height} />
        </svg>
        <svg className="region-path" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden="true">
          <path d={fullPath} className="path-road" />
          <path d={fullPath} className="path-dash" />
          {walked && <path d={walked} className="path-walked" />}
        </svg>

        <ol className="region-nodes">
          {chapter.lessonIds.map((id, i) => {
            const lesson = getLesson(id)!;
            const ls = lessonStates.get(id) ?? 'locked';
            const [x, y] = points[i]!;
            const isCurrent = id === currentLessonId;
            const glyph =
              lesson.type === 'review' ? null : lesson.type === 'kana' ? getItem(lesson.itemIds[0]!)?.kana : getItem(lesson.itemIds[0]!)?.kana.slice(0, 1);
            const inner = (
              <>
                <span className={`node-disc ${ls} ${isCurrent ? 'is-current' : ''}`}>
                  {ls === 'completed' ? (
                    <Icon name="check" size={24} />
                  ) : ls === 'locked' ? (
                    <Icon name="lock" size={18} />
                  ) : glyph ? (
                    <span className="kana" lang="ja">
                      {glyph}
                    </span>
                  ) : (
                    <Icon name="star" size={22} />
                  )}
                </span>
                <span className="node-label">{lesson.title}</span>
              </>
            );
            return (
              <li key={id} className="map-node" style={{ left: `${x}%`, top: y }}>
                {ls === 'locked' ? (
                  <span className="node-link locked" aria-label={`${lesson.title} (locked)`}>
                    {inner}
                  </span>
                ) : (
                  <Link to={`/learn/${id}`} className="node-link" aria-label={`${lesson.title}${ls === 'completed' ? ' (completed)' : isCurrent ? ' (next lesson)' : ''}`}>
                    {inner}
                  </Link>
                )}
                {isCurrent && companion && (
                  <span className={`node-companion ${x > 50 ? 'left' : 'right'}`} aria-hidden="true">
                    <CompanionAvatar companionId={companion.companionId} outfitId={companion.outfitId} accessoryId={companion.accessoryId} size={64} />
                  </span>
                )}
              </li>
            );
          })}
        </ol>

        {collectibles.map((spot) => {
          const i = chapter.lessonIds.indexOf(spot.afterLessonId);
          if (i < 0) return null;
          const [x, y] = points[i]!;
          return (
            <MapCollectible
              key={spot.item.id}
              id={spot.item.id}
              name={spot.item.name}
              state={mapCollectibleState(spot.item.id, completed, owned)}
              left={x > 50 ? x - 16 : x + 16}
              top={y + STEP / 2}
            />
          );
        })}

        {state === 'locked' && (
          <div className="region-fog">
            <p>
              <Icon name="lock" size={18} /> Finish the previous region to travel here.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

function MapCollectible({ id, name, state, left, top }: { id: string; name: string; state: 'hidden' | 'available' | 'collected'; left: number; top: number }) {
  const celebrate = useUiStore((s) => s.celebrate);
  const pick = useAsyncAction(async () => celebrate(await pickUpMapCollectible(id)));
  if (state === 'hidden') return null;
  return (
    <div className={`map-collectible ${state}`} style={{ left: `${left}%`, top }}>
      {state === 'available' ? (
        <button type="button" className="collectible-btn" onClick={() => void pick.run()} disabled={pick.pending} aria-label={`Pick up: ${name}`}>
          <span aria-hidden="true">{emblemFor(id)}</span>
        </button>
      ) : (
        <span className="collectible-btn" title={`${name} (collected)`} role="img" aria-label={`${name}, collected`}>
          <span aria-hidden="true">{emblemFor(id)}</span>
        </span>
      )}
      {state === 'available' && <span className="collectible-hint">Something's here!</span>}
    </div>
  );
}
