import { useRef } from 'react';
import { gsap, LITE, motionLevel, useGSAP } from './gsap';
import './ink.css';

/** Soft ink-wash shapes: colour, position (% of the layer), size (px), depth for parallax. */
const BLOBS = [
  { tone: 'shu', x: 6, y: 8, size: 220, depth: 0.5 },
  { tone: 'sakura', x: 34, y: 58, size: 160, depth: 0.9 },
  { tone: 'matcha', x: 78, y: 70, size: 240, depth: 0.35 },
  { tone: 'kin', x: 62, y: -6, size: 150, depth: 0.7 },
  { tone: 'ai', x: 92, y: 22, size: 110, depth: 1.1 },
] as const;

const DROPS = Array.from({ length: 9 }, (_, i) => ({ x: 8 + ((i * 37) % 86), size: 5 + ((i * 7) % 9) }));

const radius = () => {
  const r = () => gsap.utils.random(32, 68, 1);
  return `${r()}% ${r()}% ${r()}% ${r()}% / ${r()}% ${r()}% ${r()}% ${r()}%`;
};

/**
 * Washes of ink on paper behind Home's hero. Each wash slowly changes shape
 * and drifts; small droplets rise like bubbles; the whole layer leans toward
 * the pointer by depth. Everything pauses when the hero scrolls away, and
 * nothing moves under reduced or minimal motion.
 */
export function InkBubbles() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!root.current) return;
      // Light devices: the washes keep their organic shapes but hold still (no endless loops).
      if (LITE) {
        gsap.utils.toArray<HTMLElement>('.ink-blob', root.current).forEach((blob) => gsap.set(blob, { borderRadius: radius() }));
        return;
      }
      if (motionLevel() !== 'full') return;
      const tweens: gsap.core.Tween[] = [];

      gsap.utils.toArray<HTMLElement>('.ink-blob', root.current).forEach((blob) => {
        // A fixed organic shape that turns slowly reads as a wash changing
        // shape, but costs only a transform (no repaint) per frame.
        gsap.set(blob, { borderRadius: radius() });
        tweens.push(
          gsap.to(blob, { rotate: gsap.utils.random([-360, 360]), duration: gsap.utils.random(28, 44), repeat: -1, ease: 'none' }),
          gsap.to(blob.parentElement, { x: () => gsap.utils.random(-28, 28), y: () => gsap.utils.random(-20, 20), scale: () => gsap.utils.random(0.9, 1.12), duration: () => gsap.utils.random(7, 11), repeat: -1, repeatRefresh: true, yoyo: true, ease: 'sine.inOut' }),
        );
      });

      gsap.utils.toArray<HTMLElement>('.ink-drop', root.current).forEach((drop, i) => {
        tweens.push(
          gsap.fromTo(
            drop,
            { y: 40, opacity: 0, scale: 0.6 },
            {
              keyframes: { y: [40, -40, -140], opacity: [0, 0.55, 0], scale: [0.6, 1, 0.8] },
              x: () => gsap.utils.random(-20, 20),
              duration: () => gsap.utils.random(6, 10),
              delay: i * 0.9,
              repeat: -1,
              repeatRefresh: true,
              ease: 'none',
            },
          ),
        );
      });

      // Pointer parallax (desktop pointers only).
      const layers = gsap.utils.toArray<HTMLElement>('.ink-layer', root.current);
      const movers = layers.map((l) => ({ x: gsap.quickTo(l, 'x', { duration: 1.2, ease: 'power3.out' }), y: gsap.quickTo(l, 'y', { duration: 1.2, ease: 'power3.out' }), depth: Number(l.dataset.depth) }));
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = e.clientY / window.innerHeight - 0.5;
        movers.forEach((m) => {
          m.x(nx * 40 * m.depth);
          m.y(ny * 30 * m.depth);
        });
      };
      window.addEventListener('pointermove', onMove);

      // Loops stop while the hero is off screen.
      const io = new IntersectionObserver(([entry]) => tweens.forEach((t) => (entry?.isIntersecting ? t.resume() : t.pause())));
      io.observe(root.current);

      return () => {
        window.removeEventListener('pointermove', onMove);
        io.disconnect();
      };
    },
    { scope: root },
  );

  return (
    <div className="ink-bubbles" ref={root} aria-hidden="true">
      {BLOBS.map((b, i) => (
        <div key={i} className="ink-layer" data-depth={b.depth} style={{ left: `${b.x}%`, top: `${b.y}%` }}>
          <div className="ink-drift">
            <div className={`ink-blob tone-${b.tone}`} style={{ width: b.size, height: b.size }} />
          </div>
        </div>
      ))}
      <div className="ink-layer" data-depth={1.4}>
        {DROPS.map((d, i) => (
          <span key={i} className="ink-drop" style={{ left: `${d.x}%`, width: d.size, height: d.size }} />
        ))}
      </div>
    </div>
  );
}
