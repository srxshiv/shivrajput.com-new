"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { constellation, groupLinks, type StarNode } from "@/lib/constellation";

type Edge = { from: string; to: string; key: string; ring: boolean };

/* ── the static shape: nodes, edges, neighbours ── */
const nodes: (StarNode & { primary: boolean })[] = constellation.flatMap((g) => [
  { ...g, primary: true },
  ...g.techs.map((t) => ({ ...t, primary: false })),
]);
const index = new Map(nodes.map((n, i) => [n.id, i]));
const edges: Edge[] = [
  ...groupLinks.map(([a, b]) => ({ from: a, to: b, key: `${a}-${b}`, ring: true })),
  ...constellation.flatMap((g) => g.techs.map((t) => ({ from: g.id, to: t.id, key: `${g.id}-${t.id}`, ring: false }))),
];
const neighbours = new Map<string, Set<string>>();
for (const e of edges) {
  if (!neighbours.has(e.from)) neighbours.set(e.from, new Set());
  if (!neighbours.has(e.to)) neighbours.set(e.to, new Set());
  neighbours.get(e.from)!.add(e.to);
  neighbours.get(e.to)!.add(e.from);
}

const LABEL: Record<StarNode["side"], string> = {
  right: "left-[calc(100%+0.15rem)] top-1/2 -translate-y-1/2",
  left: "right-[calc(100%+0.15rem)] top-1/2 -translate-y-1/2 text-right",
  above: "bottom-[calc(100%+0.1rem)] left-1/2 -translate-x-1/2 text-center",
  below: "top-[calc(100%+0.1rem)] left-1/2 -translate-x-1/2 text-center",
};

/* ── the physics ── */
type Body = { hx: number; hy: number; x: number; y: number; vx: number; vy: number; seed: number };

const HOME = 0.014; // how firmly each star is held near its place
const DRIFT = 13; // px: how far the slow wander reaches
const LINK = 0.018; // stiffness of the lines between stars
const DAMP = 0.9; // velocity kept each frame
const REACH = 120; // px: how far the cursor's influence reaches
const PUSH = 1.6; // how hard stars lean away from the cursor
const PULL = 0.05; // how much the star under the cursor leans in
const GRAB = 0.28; // how tightly a dragged star follows the pointer

/**
 * The technologies as a small floating sculpture. Each star wanders slowly
 * around its own place and the lines between them behave like soft springs,
 * so neighbours sway together. Stars near the cursor lean away from it, the
 * one being pointed at leans in, and any star can be picked up and thrown:
 * it swings back on its springs.
 *
 * Pointing at (or focusing) a star lights it and its connections and shows
 * the evidence for it from the skills data. Positions are written straight to
 * the DOM every frame, so nothing re-renders while it moves. It rests when
 * off screen, when the tab is hidden, and entirely with reduced motion.
 */
export function Constellation({ className = "" }: { className?: string }) {
  const [active, setActive] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const starEls = useRef<(HTMLButtonElement | null)[]>([]);
  const lineEls = useRef<(SVGLineElement | null)[]>([]);
  const pointer = useRef<{ x: number; y: number; in: boolean }>({ x: 0, y: 0, in: false });
  const hovered = useRef<number | null>(null);
  const dragging = useRef<number | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let w = el.clientWidth;
    let h = el.clientHeight;
    const bodies: Body[] = nodes.map((n, i) => {
      const hx = (n.x / 100) * w;
      const hy = (n.y / 100) * h;
      return { hx, hy, x: hx, y: hy, vx: 0, vy: 0, seed: i * 1.731 };
    });
    /* each line's natural length, so the springs hold the drawn shape */
    const rest = edges.map((e) => {
      const a = bodies[index.get(e.from)!];
      const b = bodies[index.get(e.to)!];
      return Math.hypot(b.hx - a.hx, b.hy - a.hy);
    });

    const ro = new ResizeObserver(() => {
      const nw = el.clientWidth;
      const nh = el.clientHeight;
      if (!nw || !nh) return;
      const sx = nw / w;
      const sy = nh / h;
      w = nw;
      h = nh;
      for (const b of bodies) {
        b.hx *= sx;
        b.hy *= sy;
        b.x *= sx;
        b.y *= sy;
      }
      edges.forEach((e, k) => {
        const a = bodies[index.get(e.from)!];
        const b = bodies[index.get(e.to)!];
        rest[k] = Math.hypot(b.hx - a.hx, b.hy - a.hy);
      });
    });
    ro.observe(el);

    const start = performance.now();
    let last = start;
    let frame = 0;

    const step = (now: number) => {
      frame = requestAnimationFrame(step);
      // a steady step, whatever the display's frame rate
      const dt = Math.min(2, (now - last) / 16.67);
      last = now;
      const t = (now - start) / 1000;
      const p = pointer.current;

      for (let i = 0; i < bodies.length; i += 1) {
        const b = bodies[i];
        // a slow wander around home: two slow sines per axis, different for every star
        const tx = b.hx + Math.sin(t * 0.31 + b.seed) * DRIFT + Math.sin(t * 0.17 + b.seed * 2.3) * DRIFT * 0.6;
        const ty = b.hy + Math.cos(t * 0.27 + b.seed * 1.4) * DRIFT + Math.sin(t * 0.13 + b.seed * 0.7) * DRIFT * 0.6;
        let fx = (tx - b.x) * HOME;
        let fy = (ty - b.y) * HOME;

        if (dragging.current === i && p.in) {
          fx += (p.x - b.x) * GRAB;
          fy += (p.y - b.y) * GRAB;
        } else if (p.in) {
          const dx = b.x - p.x;
          const dy = b.y - p.y;
          const d = Math.hypot(dx, dy) || 1;
          if (hovered.current === i) {
            // the star being pointed at leans towards the pointer
            fx -= dx * PULL;
            fy -= dy * PULL;
          } else if (d < REACH) {
            // the others lean away, more the closer they are
            const f = (1 - d / REACH) ** 2 * PUSH;
            fx += (dx / d) * f;
            fy += (dy / d) * f;
          }
        }
        b.vx += fx * dt;
        b.vy += fy * dt;
      }

      // the lines pull their two ends back towards their natural length
      edges.forEach((e, k) => {
        const a = bodies[index.get(e.from)!];
        const b = bodies[index.get(e.to)!];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 1;
        const f = ((d - rest[k]) / d) * LINK * (e.ring ? 0.5 : 1) * dt;
        a.vx += dx * f;
        a.vy += dy * f;
        b.vx -= dx * f;
        b.vy -= dy * f;
      });

      const damp = Math.pow(DAMP, dt);
      for (let i = 0; i < bodies.length; i += 1) {
        const b = bodies[i];
        b.vx *= damp;
        b.vy *= damp;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        const star = starEls.current[i];
        if (star) star.style.transform = `translate(-50%, -50%) translate3d(${(b.x - b.hx).toFixed(2)}px, ${(b.y - b.hy).toFixed(2)}px, 0)`;
      }
      edges.forEach((e, k) => {
        const line = lineEls.current[k];
        if (!line) return;
        const a = bodies[index.get(e.from)!];
        const b = bodies[index.get(e.to)!];
        line.setAttribute("x1", ((a.x / w) * 100).toFixed(3));
        line.setAttribute("y1", ((a.y / h) * 100).toFixed(3));
        line.setAttribute("x2", ((b.x / w) * 100).toFixed(3));
        line.setAttribute("y2", ((b.y / h) * 100).toFixed(3));
      });
    };

    const play = () => {
      if (!frame && document.visibilityState === "visible") {
        last = performance.now();
        frame = requestAnimationFrame(step);
      }
    };
    const pause = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    };
    let visible = false;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) play();
      else pause();
    });
    io.observe(el);
    const onVisibility = () => (visible && document.visibilityState === "visible" ? play() : pause());
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      pause();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  /* ── pointer: tracked over the whole box, so the field reacts before you touch a star ── */
  const track = (event: React.PointerEvent) => {
    const rect = box.current?.getBoundingClientRect();
    if (!rect) return;
    pointer.current = { x: event.clientX - rect.left, y: event.clientY - rect.top, in: true };
  };
  const release = () => {
    dragging.current = null;
  };

  const lit = active ? new Set([active, ...(neighbours.get(active) ?? [])]) : null;
  const shown = active ? nodes[index.get(active)!] : null;

  return (
    <div className={className}>
      <div
        ref={box}
        className="relative aspect-square w-full touch-pan-y select-none sm:aspect-[5/4]"
        onPointerMove={track}
        onPointerDown={track}
        onPointerUp={release}
        onPointerCancel={release}
        onPointerLeave={() => {
          pointer.current.in = false;
          dragging.current = null;
          hovered.current = null;
          setActive(null);
        }}
      >
        <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {edges.map((e, k) => {
            const a = nodes[index.get(e.from)!];
            const b = nodes[index.get(e.to)!];
            return (
              <line
                key={e.key}
                ref={(node) => {
                  lineEls.current[k] = node;
                }}
                className="star-edge"
                data-state={!lit ? "idle" : active === e.from || active === e.to ? "lit" : "dim"}
                data-group={e.ring ? "" : undefined}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                vectorEffect="non-scaling-stroke"
                style={{ "--i": k } as CSSProperties}
              />
            );
          })}
        </svg>

        {nodes.map((n, i) => (
          <button
            key={n.id}
            ref={(node) => {
              starEls.current[i] = node;
            }}
            type="button"
            className="star absolute cursor-grab p-3 outline-none will-change-transform active:cursor-grabbing"
            style={{ left: `${n.x}%`, top: `${n.y}%`, transform: "translate(-50%, -50%)", "--i": i } as CSSProperties}
            data-state={!lit ? "idle" : lit.has(n.id) ? "lit" : "dim"}
            data-primary={n.primary ? "" : undefined}
            aria-label={n.note ? `${n.label}: ${n.note}` : n.label}
            onPointerEnter={() => {
              hovered.current = i;
              setActive(n.id);
            }}
            onPointerLeave={() => {
              if (hovered.current === i) hovered.current = null;
            }}
            onPointerDown={(event) => {
              if (event.pointerType !== "mouse") return;
              dragging.current = i;
              box.current?.setPointerCapture(event.pointerId);
            }}
            onFocus={() => setActive(n.id)}
            onBlur={() => setActive(null)}
          >
            <span className="star-dot block rounded-full" aria-hidden="true" />
            <span className={`star-label pointer-events-none absolute whitespace-nowrap ${LABEL[n.side]}`} aria-hidden="true">
              {n.label}
            </span>
          </button>
        ))}
      </div>

      {/* the evidence for whatever is pointed at; the line is reserved so nothing moves */}
      <p className="t-voice mt-(--sp-5) min-h-[2.8em] max-w-[34em] text-muted" aria-live="polite">
        {shown ? (
          <>
            <span className="t-label mr-2 not-italic text-foreground">{shown.label}</span>
            {shown.note}
          </>
        ) : null}
      </p>
    </div>
  );
}
