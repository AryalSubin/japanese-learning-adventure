import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { CHAPTERS, MODULES, getLesson, getItem } from '../../curriculum/registry';
import type { Chapter, RegionTheme } from '../../types/curriculum';
import { computeChapterStates, computeLessonStates, recommendedLesson, trackPrerequisites, type LessonState } from '../../services/progression';
import { mapCollectibleState } from '../../game/adventure/chapterService';
import { MAP_COLLECTIBLES } from '../../game/shop/catalog';
import { emblemFor } from '../../game/shop/itemIcons';
import { pickUpMapCollectible } from '../../services/learningService';
import { useActiveCompanion, useCompletedLessons, useOwnedItemIds } from '../../hooks/useLiveData';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { useUiStore } from '../../stores/uiStore';
import { CompanionAvatar } from '../../components/companion/CompanionAvatar';
import { Icon } from '../../components/shared/Icon';
import { Loading, Seal } from '../../components/shared/Bits';
import { usePageRevealed } from '../../motion/InkCurtain';
import { motionLevel } from '../../motion/gsap';
import { REGION_COLORS, Bamboo, House, Lantern, Pagoda, Peak, Pine, Rooftops, SakuraTree, Torii } from './RegionScenery';
import { layoutArchipelago, type Archipelago, type IslandPlacement, type MapNode, type SceneryKind } from './mapLayout';
import { usePanZoom, type View } from './usePanZoom';
import './adventure.css';

/** One island per track, in the order a learner meets them. */
const WORLDS: { id: string; ja: string }[] = [
  { id: 'hiragana', ja: 'ひらがな' },
  { id: 'vocabulary', ja: 'ことば' },
  { id: 'katakana', ja: 'カタカナ' },
  { id: 'kanji', ja: 'かんじ' },
  { id: 'grammar', ja: 'ぶんぽう' },
];

/** Map ground: livelier than the scenery palette, still paper-soft. */
const GROUND: Record<RegionTheme, string> = {
  village: '#dfe8c2',
  forest: '#cadcae',
  temple: '#eedcc0',
  mountain: '#d8dfdc',
  city: '#eadbc4',
};

const worldLabel = (id: string) => {
  const m = MODULES.find((mod) => mod.id === id);
  return (m as { trackLabel?: string } | undefined)?.trackLabel ?? m?.title ?? id;
};

interface WorldInfo {
  id: string;
  ja: string;
  label: string;
  chapters: readonly Chapter[];
  total: number;
  done: number;
  locked: Chapter[];
}

/** A stop, with where it sits in the whole world. */
interface Stop {
  node: MapNode;
  island: string;
  gx: number;
  gy: number;
}

const ISLAND_CHAPTERS = WORLDS.map((w) => ({ id: w.id, chapters: CHAPTERS.filter((c) => c.moduleId === w.id) })).filter((w) => w.chapters.length > 0);

export default function AdventurePage() {
  const completed = useCompletedLessons();
  const owned = useOwnedItemIds();
  const companion = useActiveCompanion();
  const world = useMemo(() => layoutArchipelago(ISLAND_CHAPTERS), []);

  const worlds = useMemo<WorldInfo[]>(
    () =>
      ISLAND_CHAPTERS.map(({ id, chapters }) => {
        const ids = chapters.flatMap((c) => c.lessonIds);
        return {
          id,
          ja: WORLDS.find((w) => w.id === id)!.ja,
          label: worldLabel(id),
          chapters,
          total: ids.length,
          done: completed ? ids.filter((l) => completed.has(l)).length : 0,
          locked: completed ? trackPrerequisites(id, completed) : [],
        };
      }),
    [completed],
  );

  if (!completed || !owned) return <Loading />;

  return (
    <div className="page adventure-page">
      <h1 className="visually-hidden">Map</h1>
      <WorldMap world={world} worlds={worlds} completed={completed} owned={owned} companion={companion} />
    </div>
  );
}

interface WorldMapProps {
  world: Archipelago;
  worlds: WorldInfo[];
  completed: Set<string>;
  owned: Set<string>;
  companion: ReturnType<typeof useActiveCompanion>;
}

function WorldMap({ world, worlds, completed, owned, companion }: WorldMapProps) {
  const [params, setParams] = useSearchParams();
  const lessonStates = useMemo(() => computeLessonStates(completed), [completed]);
  const chapterStates = useMemo(() => computeChapterStates(completed), [completed]);

  const stops = useMemo<Stop[]>(
    () => world.islands.flatMap((isl) => isl.layout.nodes.map((node) => ({ node, island: isl.id, gx: isl.x + node.x, gy: isl.y + node.y }))),
    [world],
  );
  // Where you are: your next lesson anywhere, else the last one finished, else the very start.
  const here = useMemo(() => {
    const next = recommendedLesson(completed);
    const byNext = next && stops.find((s) => s.node.lessonId === next.id);
    if (byNext) return byNext;
    const done = stops.filter((s) => completed.has(s.node.lessonId));
    return done[done.length - 1] ?? stops[0]!;
  }, [stops, completed]);

  const [selected, setSelected] = useState<string>(here.node.lessonId);
  const [touched, setTouched] = useState(false);
  const [inView, setInView] = useState<string | null>(null);
  const inViewRef = useRef<string | null>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const moving = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastScale = useRef(0);

  const onView = (v: View) => {
    const vp = viewportRef.current;
    if (!vp) return;
    // Far out, the map shows islands and their names; closer in, regions and stops.
    // Touch styles only when the zoom really changed: a plain drag restyles nothing.
    if (Math.abs(v.s - lastScale.current) > 0.004) {
      lastScale.current = v.s;
      const zoom = v.s < 0.3 ? 'world' : v.s < 0.55 ? 'far' : v.s < 0.85 ? 'mid' : 'near';
      if (vp.dataset.zoom !== zoom) vp.dataset.zoom = zoom;
      // Set on the few labels that use them, not on the map: a custom property on
      // the map would restyle every element in the world each frame of a zoom.
      const inv = Math.max(1, 0.75 / v.s).toFixed(3);
      const isle = Math.min(4.2, Math.max(1, 0.62 / v.s)).toFixed(3);
      vp.querySelectorAll<HTMLElement>('.wm-sign').forEach((el) => el.style.setProperty('--inv', inv));
      vp.querySelectorAll<HTMLElement>('.wm-isle-title').forEach((el) => el.style.setProperty('--isle', isle));
    }
    // Only promote to a GPU layer while moving, so the map is sharp at rest.
    if (!vp.classList.contains('is-moving')) vp.classList.add('is-moving');
    clearTimeout(moving.current);
    moving.current = setTimeout(() => vp.classList.remove('is-moving'), 160);
    // Which island you're looking at (none when you see the whole world).
    const cx = (vp.clientWidth / 2 - v.x) / v.s;
    const cy = (vp.clientHeight / 2 - v.y) / v.s;
    const wide = vp.clientWidth / v.s > world.width * 0.7;
    const isl = wide ? undefined : world.islands.find((i) => cx >= i.land.x - 200 && cx <= i.land.x + i.land.w + 200 && cy >= i.land.y - 200 && cy <= i.land.y + i.land.h + 200);
    const id = isl?.id ?? null;
    if (id !== inViewRef.current) {
      inViewRef.current = id;
      setInView(id);
    }
  };
  const pz = usePanZoom(viewportRef, worldRef, world, onView);

  // Room at the top for the place chips, so nothing hides under them.
  const chipRoom = () => {
    const vp = viewportRef.current?.getBoundingClientRect();
    const chips = viewportRef.current?.parentElement?.querySelector('.wm-places')?.getBoundingClientRect();
    return vp && chips ? Math.max(0, chips.bottom - vp.top) : 70;
  };
  const flyToIsland = (id: string, instant = false) => {
    const isl = world.islands.find((i) => i.id === id);
    if (!isl) return;
    pz.fitBox({ x: isl.land.x - 80, y: isl.land.y - 300, w: isl.land.w + 160, h: isl.land.h + 340 }, { instant, max: 0.9, top: chipRoom() });
  };
  const fitWorld = (instant = false) => pz.fitBox({ x: 0, y: 0, w: world.width, h: world.height }, { instant, pad: 0.93, max: 1, top: chipRoom() });
  const goIsland = (id: string) => {
    setTouched(true);
    setSelected('');
    flyToIsland(id);
    setParams(id === here.island ? {} : { world: id }, { replace: true });
  };

  // Open on the whole world, then fly down to where you are once the page is in view.
  const revealed = usePageRevealed();
  const flown = useRef(false);
  useEffect(() => {
    fitWorld(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!revealed || flown.current) return;
    flown.current = true;
    const instant = motionLevel() !== 'full';
    const asked = params.get('world');
    const t = setTimeout(() => {
      if (asked && asked !== here.island) {
        setSelected('');
        flyToIsland(asked, instant);
        return;
      }
      const mobile = window.matchMedia('(max-width: 760px)').matches;
      pz.centerOn(here.gx, here.gy, mobile ? 0.75 : 0.95, { instant, at: [0.5, mobile ? 0.4 : 0.45] });
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealed]);

  const select = (stop: Stop) => {
    setSelected(stop.node.lessonId);
    const v = pz.view();
    pz.centerOn(stop.gx, stop.gy, Math.max(v.s, 0.85), { at: [0.5, 0.42] });
  };

  const selectedStop = stops.find((s) => s.node.lessonId === selected);
  const firstTouch = () => !touched && setTouched(true);
  const nextLane = world.lanes.find((l) => l.from === here.island);

  return (
    <section className="wm" aria-label="World map">
      {/* Places: fly to an island. Inside the map, next to the zoom buttons. */}
      <div className="wm-places" data-map-ui role="toolbar" aria-label="Islands">
        {worlds.map((w) => (
          <button
            key={w.id}
            type="button"
            className={`wm-place ${w.locked.length ? 'is-locked' : ''} ${inView === w.id ? 'is-active' : ''} ${here.island === w.id ? 'is-home' : ''}`}
            aria-pressed={inView === w.id}
            aria-label={`${w.label}: ${w.done} of ${w.total} lessons${w.locked.length ? ', locked' : ''}. Fly there.`}
            onClick={() => goIsland(w.id)}
          >
            <span className="wm-place-ja kana" lang="ja" aria-hidden="true">
              {w.ja}
            </span>
            <span className="wm-place-meta" aria-hidden="true">
              {w.locked.length ? <Icon name="lock" size={11} /> : <span className="wm-place-bar" style={{ ['--p' as string]: w.total ? w.done / w.total : 0 }} />}
              {w.done}/{w.total}
            </span>
          </button>
        ))}
      </div>

      <div
        ref={viewportRef}
        className="wm-viewport"
        tabIndex={0}
        aria-label="World map. Drag or use the arrow keys to move around, plus and minus to zoom, 0 to see the whole world. Tab to reach each lesson."
        onPointerDown={firstTouch}
        onWheel={firstTouch}
        onKeyDown={firstTouch}
      >
        <div ref={worldRef} className="wm-world" style={{ width: world.width, height: world.height }}>
          <Terrain world={world} chapterStates={chapterStates} completed={completed} hereIsland={here.island} />

          <div className="wm-cartouche" style={{ left: world.centre.x, top: world.centre.y }} aria-hidden="true">
            <span className="wm-cartouche-ja kana" lang="ja">
              ことばの しま
            </span>
            <span className="wm-cartouche-en">The Islands of Words</span>
          </div>

          {/* A boat sailing on to your next island (HTML, so its bobbing doesn't repaint the map). */}
          {nextLane && <Boat x={nextLane.mid.x} y={nextLane.mid.y} angle={nextLane.mid.angle} />}

          {world.islands.map((isl) => {
            const info = worlds.find((w) => w.id === isl.id)!;
            return (
              <IslandOverlay
                key={isl.id}
                island={isl}
                info={info}
                completed={completed}
                owned={owned}
                chapterStates={chapterStates}
                lessonStates={lessonStates}
                hereId={here.node.lessonId}
                selected={selected}
                onSelect={(node) => select({ node, island: isl.id, gx: isl.x + node.x, gy: isl.y + node.y })}
                onTitle={() => goIsland(isl.id)}
              />
            );
          })}

          {companion && (
            <div className="wm-pet" style={{ left: here.gx, top: here.gy }} aria-hidden="true">
              <CompanionAvatar companionId={companion.companionId} outfitId={companion.outfitId} accessoryId={companion.accessoryId} size={70} />
            </div>
          )}
        </div>
      </div>

      <div className="wm-controls" data-map-ui role="toolbar" aria-label="Map controls">
        <button type="button" className="icon-btn" onClick={() => pz.zoomBy(1.35)} aria-label="Zoom in" title="Zoom in (+)">
          <Icon name="plus" />
        </button>
        <button type="button" className="icon-btn" onClick={() => pz.zoomBy(1 / 1.35)} aria-label="Zoom out" title="Zoom out (−)">
          <Icon name="minus" />
        </button>
        <span className="wm-controls-gap" />
        <button type="button" className="icon-btn" onClick={() => select(here)} aria-label="Go to where I am" title="Where I am">
          <Icon name="locate" />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => {
            setSelected('');
            fitWorld();
          }}
          aria-label="Show the whole world"
          title="Whole world (0)"
        >
          <Icon name="fit" />
        </button>
      </div>

      <p className={`wm-hint ${touched ? 'is-gone' : ''}`} data-map-ui aria-hidden="true">
        Drag to explore · pinch or scroll to zoom
      </p>

      {selectedStop && (
        <StopCard
          key={selectedStop.node.lessonId}
          node={selectedStop.node}
          state={lessonStates.get(selectedStop.node.lessonId) ?? 'locked'}
          isHere={selectedStop.node.lessonId === here.node.lessonId}
          lockedBy={worlds.find((w) => w.id === selectedStop.island)!.locked}
          onClose={() => setSelected('')}
        />
      )}
    </section>
  );
}

interface IslandOverlayProps {
  island: IslandPlacement;
  info: WorldInfo;
  completed: Set<string>;
  owned: Set<string>;
  chapterStates: Map<string, 'locked' | 'available' | 'completed'>;
  lessonStates: Map<string, LessonState>;
  hereId: string;
  selected: string;
  onSelect: (n: MapNode) => void;
  onTitle: () => void;
}

/** What sits on an island: its name banner, region signs, stops and finds. */
function IslandOverlay({ island, info, completed, owned, chapterStates, lessonStates, hereId, selected, onSelect, onTitle }: IslandOverlayProps) {
  const { layout } = island;
  const isLocked = info.locked.length > 0;
  const finished = info.done === info.total && info.total > 0;
  return (
    <>
      <button
        type="button"
        className={`wm-isle-title ${isLocked ? 'is-locked' : ''} ${finished ? 'is-done' : ''}`}
        style={{ left: island.label.x, top: island.label.y }}
        onClick={onTitle}
        aria-label={`${info.label} island. Fly there.`}
        tabIndex={-1}
      >
        <span className="wm-isle-ja kana" lang="ja">
          {info.ja}
        </span>
        <span className="wm-isle-en">
          {isLocked && <Icon name="lock" size={14} />}
          {info.label}
        </span>
        <span className="wm-isle-progress">
          {isLocked ? (
            `Opens after ${info.locked.map((c) => c.region).join(' & ')}`
          ) : (
            <>
              <span className="wm-isle-bar">
                <span style={{ transform: `scaleX(${info.total ? info.done / info.total : 0})` }} />
              </span>
              {info.done}/{info.total}
            </>
          )}
        </span>
        {finished && <Seal size={46} text="せいふく" label="Island complete" />}
      </button>

      <div className="wm-isle" style={{ left: island.x, top: island.y }}>
        {layout.regions.map((r) => {
          const done = r.chapter.lessonIds.filter((id) => completed.has(id)).length;
          const state = chapterStates.get(r.chapter.id) ?? 'locked';
          return (
            <div key={r.chapter.id} className={`wm-sign ${r.sign.side} ${state}`} style={{ left: r.sign.x, top: r.sign.y, ['--accent' as string]: REGION_COLORS[r.chapter.theme].accent }}>
              <span className="wm-sign-ja kana" lang="ja" aria-hidden="true">
                {r.chapter.regionJa}
              </span>
              <span className="wm-sign-body">
                <strong>{r.chapter.region}</strong>
                <span>
                  {state === 'locked' ? (
                    <>
                      <Icon name="lock" size={12} /> Locked
                    </>
                  ) : (
                    `${done}/${r.chapter.lessonIds.length} lessons`
                  )}
                </span>
              </span>
              {state === 'completed' && <Seal size={40} text="とうちゃく" label="Region complete" />}
            </div>
          );
        })}

        {layout.nodes.map((n) => (
          <MapStop key={n.lessonId} node={n} state={lessonStates.get(n.lessonId) ?? 'locked'} isHere={n.lessonId === hereId} isSelected={n.lessonId === selected} onSelect={onSelect} />
        ))}

        <Collectibles nodes={layout.nodes} completed={completed} owned={owned} />
      </div>
    </>
  );
}

function Terrain({
  world,
  chapterStates,
  completed,
  hereIsland,
}: {
  world: Archipelago;
  chapterStates: Map<string, 'locked' | 'available' | 'completed'>;
  completed: Set<string>;
  hereIsland: string;
}) {
  const { width, height } = world;
  // Wave marks on the sea, placed once, kept off the land.
  const waves = useMemo(() => {
    const out: { x: number; y: number; s: number }[] = [];
    const onLand = (x: number, y: number) => world.islands.some((i) => x > i.land.x - 60 && x < i.land.x + i.land.w + 60 && y > i.land.y - 60 && y < i.land.y + i.land.h + 60);
    for (let i = 0; out.length < 70 && i < 400; i++) {
      const x = (i * 733) % width;
      const y = (i * 487 + (i % 7) * 131) % height;
      if (!onLand(x, y)) out.push({ x, y, s: 0.8 + ((i * 37) % 10) / 12 });
    }
    return out;
  }, [world, width, height]);

  return (
    <svg className="wm-land" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <defs>
        <radialGradient id="wm-sea-grad" cx="50%" cy="50%" r="75%">
          <stop offset="0%" stopColor="#d6e7e8" />
          <stop offset="100%" stopColor="#a9c8ce" />
        </radialGradient>
        <filter id="wm-rough" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="4" />
          <feDisplacementMap in="SourceGraphic" scale="16" />
        </filter>
        {world.islands.map((isl) => (
          <clipPath key={isl.id} id={`wm-clip-${isl.id}`}>
            <path d={isl.layout.island} />
          </clipPath>
        ))}
      </defs>

      <rect x={-3000} y={-3000} width={width + 6000} height={height + 6000} className="wm-sea" />
      {/* An old chart's grid, faint. */}
      <g className="wm-chart-lines">
        {Array.from({ length: Math.ceil(width / 700) + 1 }, (_, i) => (
          <line key={`v${i}`} x1={i * 700} y1={0} x2={i * 700} y2={height} />
        ))}
        {Array.from({ length: Math.ceil(height / 700) + 1 }, (_, i) => (
          <line key={`h${i}`} x1={0} y1={i * 700} x2={width} y2={i * 700} />
        ))}
      </g>
      {waves.map((w, i) => (
        <path key={i} d={`M${w.x},${w.y} q16,-11 32,0 t32,0 t32,0`} className="wm-wave" transform={`translate(${w.x} ${w.y}) scale(${w.s}) translate(${-w.x} ${-w.y})`} />
      ))}

      {/* Sea routes, in learning order; drawn under the land so they run from shore to shore. */}
      {world.lanes.map((l) => {
        const from = world.islands.find((i) => i.id === l.from)!;
        const sailed = from.layout.nodes.every((n) => completed.has(n.lessonId));
        return <path key={l.from} d={l.d} className={`wm-lane ${sailed ? 'is-sailed' : ''}`} />;
      })}

      <Compass x={world.centre.x} y={world.centre.y + 330} />

      {world.islands.map((isl) => {
        const { layout } = isl;
        const doneIndex = layout.nodes.reduce((last, n) => (completed.has(n.lessonId) ? n.index : last), -1);
        return (
          <g key={isl.id} transform={`translate(${isl.x} ${isl.y})`} className={`wm-island-group ${isl.id === hereIsland ? 'is-home' : ''}`}>
            {/* Shallows, beach, then the land. */}
            <path d={layout.island} className="wm-shallows" filter="url(#wm-rough)" />
            <path d={layout.island} className="wm-beach" filter="url(#wm-rough)" />
            <path d={layout.island} className="wm-island" filter="url(#wm-rough)" />
            <g clipPath={`url(#wm-clip-${isl.id})`}>
              {layout.regions.map((r) => {
                const state = chapterStates.get(r.chapter.id) ?? 'locked';
                return (
                  <g key={r.chapter.id} className={`wm-region ${state}`}>
                    <path d={r.shape} fill={GROUND[r.chapter.theme]} filter="url(#wm-rough)" />
                    {r.scenery.map((s, i) => (
                      <Scenery key={i} kind={s.kind} x={s.x} y={s.y} s={s.s} />
                    ))}
                  </g>
                );
              })}
            </g>

            <path d={layout.road} className="wm-road-edge" />
            <path d={layout.road} className="wm-road" />
            <path d={layout.road} className="wm-road-dash" />
            {doneIndex >= 0 && <path d={layout.roadTo(doneIndex)} className="wm-road-walked" />}

            {/* Clouds drift over the parts not yet reached. */}
            {layout.regions.map((r) => ((chapterStates.get(r.chapter.id) ?? 'locked') === 'locked' ? <Clouds key={r.chapter.id} box={r.box} seed={r.chapter.order + isl.id.length * 7} /> : null))}
          </g>
        );
      })}

    </svg>
  );
}

function Compass({ x, y }: { x: number; y: number }) {
  return (
    <g className="wm-compass" transform={`translate(${x} ${y})`}>
      <circle r={120} className="wm-compass-ring" />
      <circle r={96} className="wm-compass-ring thin" />
      <path d="M0,-150 L22,0 L0,150 L-22,0 Z" className="wm-compass-ns" />
      <path d="M-150,0 L0,-22 L150,0 L0,22 Z" className="wm-compass-ew" />
      <path d="M0,-150 L22,0 L-22,0 Z" className="wm-compass-n" />
      <text y={-170} className="wm-compass-label">
        北
      </text>
    </g>
  );
}

function Boat({ x, y, angle }: { x: number; y: number; angle: number }) {
  const flip = Math.abs(angle) > 90;
  return (
    <div className="wm-boat" style={{ left: x, top: y }} aria-hidden="true">
      <svg viewBox="-50 -64 100 84">
      <g transform={`scale(${flip ? -1 : 1} 1)`}>
        <path d="M-34,0 Q0,22 34,0 L28,-4 L-28,-4 Z" fill="#8a5a3b" stroke="#2a2622" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M-2,-4 L-2,-58" stroke="#2a2622" strokeWidth="3" />
        <path d="M0,-56 Q26,-34 24,-10 L0,-10 Z" fill="#fdfbf7" stroke="#2a2622" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M-4,-56 Q-20,-36 -20,-12 L-4,-12 Z" fill="#c3352b" stroke="#2a2622" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M-46,10 q10,-6 20,0 M24,10 q10,-6 20,0" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
      </svg>
    </div>
  );
}

function Scenery({ kind, x, y, s }: { kind: SceneryKind; x: number; y: number; s: number }) {
  switch (kind) {
    case 'sakura':
      return <SakuraTree x={x} y={y} s={s} />;
    case 'house':
      return <House x={x} y={y} s={s * 0.9} />;
    case 'pine':
      return <Pine x={x} y={y} s={s} />;
    case 'bamboo':
      return <Bamboo x={x} y={y} />;
    case 'pagoda':
      return <Pagoda x={x} y={y} s={s * 0.8} />;
    case 'torii':
      return <Torii x={x} y={y} s={s} />;
    case 'lantern':
      return <Lantern x={x} y={y} />;
    case 'peak':
      return <Peak x={x} y={y} w={180 * s} h={140 * s} snow={s > 0.85} />;
    case 'rooftops':
      return <Rooftops x={x - 70} y={y} />;
  }
}

/** Puffy clouds, drawn the way old scrolls draw them: white with an ink line, a curl here and there. */
function Clouds({ box, seed }: { box: { x: number; y: number; w: number; h: number }; seed: number }) {
  const clouds = useMemo(() => {
    let s = seed * 9301 + 49297;
    const rand = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    const out: { x: number; y: number; k: number }[] = [];
    const n = Math.max(1, Math.round((box.w * box.h) / 260000));
    for (let i = 0; i < n; i++) out.push({ x: box.x + 120 + rand() * (box.w - 240), y: box.y + 60 + rand() * (box.h - 120), k: 0.8 + rand() * 0.7 });
    return out;
  }, [box, seed]);
  return (
    <g className="wm-clouds">
      {clouds.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y}) scale(${c.k})`}>
          <g className="wm-cloud">
            <path d="M-120,30 a40,40 0 0 1 20,-62 a55,55 0 0 1 95,-22 a48,48 0 0 1 80,18 a38,38 0 0 1 45,66 Z" />
            <path d="M-40,8 a16,16 0 1 1 22,-10 M50,4 a14,14 0 1 1 20,-8" className="wm-cloud-curl" />
          </g>
        </g>
      ))}
    </g>
  );
}

function MapStop({ node, state, isHere, isSelected, onSelect }: { node: MapNode; state: LessonState; isHere: boolean; isSelected: boolean; onSelect: (n: MapNode) => void }) {
  const lesson = getLesson(node.lessonId)!;
  const glyph = lesson.type === 'review' ? null : getItem(lesson.itemIds[0]!)?.kana.slice(0, lesson.type === 'kana' ? 2 : 1);
  return (
    <button
      type="button"
      className={`wm-stop ${state} ${isHere ? 'is-here' : ''} ${isSelected ? 'is-selected' : ''}`}
      style={{ left: node.x, top: node.y }}
      onClick={() => onSelect(node)}
      onFocus={(e) => {
        // Keyboard: bring a focused stop into view.
        if (e.currentTarget.matches(':focus-visible')) onSelect(node);
      }}
      aria-label={`${lesson.title}${state === 'completed' ? ', completed' : state === 'locked' ? ', locked' : isHere ? ', next lesson' : ''}`}
      aria-pressed={isSelected}
    >
      <span className="wm-disc">
        {state === 'completed' ? (
          <Icon name="check" size={26} />
        ) : state === 'locked' ? (
          <Icon name="lock" size={18} />
        ) : glyph ? (
          <span className="kana" lang="ja">
            {glyph}
          </span>
        ) : (
          <Icon name="star" size={22} />
        )}
      </span>
      <span className="wm-stop-label">{lesson.title}</span>
    </button>
  );
}

function StopCard({ node, state, isHere, lockedBy, onClose }: { node: MapNode; state: LessonState; isHere: boolean; lockedBy: Chapter[]; onClose: () => void }) {
  const lesson = getLesson(node.lessonId)!;
  const chapter = CHAPTERS.find((c) => c.id === node.chapterId)!;
  const kana = lesson.itemIds
    .slice(0, 8)
    .map((id) => getItem(id)?.kana)
    .filter(Boolean);
  const prev = node.local > 0 ? getLesson(chapter.lessonIds[node.local - 1]!) : undefined;
  const why = lockedBy.length
    ? `This island opens after ${lockedBy.map((c) => c.region).join(' and ')}.`
    : prev
      ? `Finish “${prev.title}” to open this stop.`
      : 'Finish the region before this one to travel here.';
  return (
    <div className={`wm-card ${state}`} data-map-ui role="dialog" aria-label={lesson.title}>
      <button type="button" className="icon-btn wm-card-close" onClick={onClose} aria-label="Close">
        <Icon name="close" size={18} />
      </button>
      <span className="small text-soft">
        {chapter.region} · stop {node.local + 1} of {chapter.lessonIds.length}
      </span>
      <h2>{lesson.title}</h2>
      {kana.length > 0 && lesson.type !== 'grammar' && (
        <p className="wm-card-kana kana" lang="ja">
          {kana.join(' ')}
        </p>
      )}
      <div className="wm-card-actions">
        {state === 'locked' ? (
          <p className="small text-soft">
            <Icon name="lock" size={14} /> {why}
          </p>
        ) : (
          <Link to={`/learn/${lesson.id}`} className="btn btn-primary" data-hotkey="Enter" data-hint="Enter">
            <Icon name={state === 'completed' ? 'replay' : 'play'} size={18} />
            {state === 'completed' ? 'Study again' : isHere ? 'Continue here' : 'Start'}
          </Link>
        )}
        {state === 'completed' && <span className="chip chip-matcha">Done</span>}
      </div>
    </div>
  );
}

function Collectibles({ nodes, completed, owned }: { nodes: MapNode[]; completed: Set<string>; owned: Set<string> }) {
  return (
    <>
      {MAP_COLLECTIBLES.map((spot) => {
        const i = nodes.findIndex((n) => n.lessonId === spot.afterLessonId);
        if (i < 0) return null;
        const a = nodes[i]!;
        const b = nodes[i + 1] ?? a;
        // Just off the road, halfway to the next stop.
        return <MapCollectible key={spot.item.id} id={spot.item.id} name={spot.item.name} state={mapCollectibleState(spot.item.id, completed, owned)} x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 62} />;
      })}
    </>
  );
}

function MapCollectible({ id, name, state, x, y }: { id: string; name: string; state: 'hidden' | 'available' | 'collected'; x: number; y: number }) {
  const celebrate = useUiStore((s) => s.celebrate);
  const pick = useAsyncAction(async () => celebrate(await pickUpMapCollectible(id)));
  if (state === 'hidden') return null;
  return (
    <div className={`wm-item ${state}`} style={{ left: x, top: y }}>
      {state === 'available' ? (
        <button type="button" className="wm-item-btn" onClick={() => void pick.run()} disabled={pick.pending} aria-label={`Pick up: ${name}`}>
          <span aria-hidden="true">{emblemFor(id)}</span>
        </button>
      ) : (
        <span className="wm-item-btn" title={`${name} (collected)`} role="img" aria-label={`${name}, collected`}>
          <span aria-hidden="true">{emblemFor(id)}</span>
        </span>
      )}
      {state === 'available' && <span className="wm-item-hint">Something's here!</span>}
    </div>
  );
}
