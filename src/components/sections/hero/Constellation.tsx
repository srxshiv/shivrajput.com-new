"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { constellation, groupLinks, type StarNode } from "@/lib/constellation";

type Star = StarNode & { primary: boolean; group: string; groupIndex: number; count: number };
type Edge = { from: number; to: number; key: string; ring: boolean; bend: number };

/* ── the static shape: nodes, edges, neighbours ── */
const stars: Star[] = constellation.flatMap((g, gi) => [
  { ...g, primary: true, group: g.label, groupIndex: gi, count: g.techs.length },
  ...g.techs.map((t) => ({ ...t, primary: false, group: g.label, groupIndex: gi, count: 0 })),
]);
const index = new Map(stars.map((s, i) => [s.id, i]));
const edges: Edge[] = [
  ...groupLinks.map(([a, b]) => ({ from: index.get(a)!, to: index.get(b)!, key: `${a}-${b}`, ring: true, bend: 0.17 })),
  // every group's spokes curve the same way round, alternating group to group
  ...constellation.flatMap((g, gi) =>
    g.techs.map((t) => ({ from: index.get(g.id)!, to: index.get(t.id)!, key: `${g.id}-${t.id}`, ring: false, bend: gi % 2 ? -0.13 : 0.13 }))
  ),
];
const neighbours = new Map<string, Set<string>>();
for (const e of edges) {
  const a = stars[e.from].id;
  const b = stars[e.to].id;
  if (!neighbours.has(a)) neighbours.set(a, new Set());
  if (!neighbours.has(b)) neighbours.set(b, new Set());
  neighbours.get(a)!.add(b);
  neighbours.get(b)!.add(a);
}

/** A gentle quadratic curve from a to b. Ring links bow away from the centre. */
function curve(ax: number, ay: number, bx: number, by: number, bend: number, ring: boolean, cx: number, cy: number) {
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2;
  const px = -(by - ay);
  const py = bx - ax;
  let k = bend;
  if (ring && (mx - cx) * px + (my - cy) * py < 0) k = -k;
  const f = (n: number) => n.toFixed(1);
  return `M${f(ax)} ${f(ay)}Q${f(mx + px * k)} ${f(my + py * k)} ${f(bx)} ${f(by)}`;
}

/* ── the motion: springs towards a target, asleep whenever nothing moves ── */
type Body = { hx: number; hy: number; x: number; y: number; vx: number; vy: number; z: number };

const HOME = 0.055; // how firmly a star is drawn to its target
const DAMP = 0.76; // velocity kept each frame: high enough to glide, low enough not to bounce
const LINK = 0.012; // the lines as soft springs, so neighbours follow a dragged star
const GRAB = 0.22; // how tightly a dragged star follows the pointer
const PAR_X = 15; // px: pointer parallax for the nearest stars (the farthest move against it)
const PAR_Y = 10;
const LEAN = 0.2; // the star under the pointer leans towards it…
const LEAN_MAX = 8; // …this far at most, in px
const DRIFT = 9; // px: how far each star wanders on its own (nearer stars a little more)
const DRIFT_SPEED = 1; // how quickly they wander: 1 is a slow float, ~9–18 s a loop
const SWAY = 0.5; // the whole figure turns by itself, this fraction of the pointer's full tilt
const GRAVITY = 3; // the pointer's pull at its strongest…
const REACH = 260; // …and how far it reaches, in px

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * The technologies as a constellation suspended in space. Every star sits at
 * its own depth: nearer stars are larger and brighter and follow the pointer
 * a little, farther ones drift against it, so the whole figure turns slightly
 * in space; it also sways on its own, slowly, and every star floats on its
 * own small, unhurried orbit, so it is never quite still. The pointer has
 * gravity: stars within reach are pulled towards it (the nearer, the harder)
 * and their lines stretch after them, then they float home when it leaves.
 * The loop runs only while the figure is on screen and the tab is visible;
 * with reduced motion nothing moves.
 *
 * Pointing at a star (or focusing it) enlarges it, lights its connections,
 * dims the rest and opens a small panel with the evidence for it from the
 * skills data. Any star can be dragged; the lines bring it back.
 */
export function Constellation({ className = "" }: { className?: string }) {
  const [active, setActive] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const starEls = useRef<(HTMLButtonElement | null)[]>([]);
  const pathEls = useRef<(SVGPathElement | null)[]>([]);
  const pointer = useRef({ x: 0, y: 0, in: false });
  const tilt = useRef({ x: 0, y: 0 });
  /* the pointer anywhere in the window, in the box's own px: the centre of the pull */
  const well = useRef({ x: 0, y: 0, on: false });
  const hovered = useRef<number | null>(null);
  const dragging = useRef<number | null>(null);
  const lastPointer = useRef("mouse");
  const wakeRef = useRef<() => void>(() => {});

  useEffect(() => {
    const el = box.current;
    const web = svg.current;
    if (!el || !web) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = el.clientWidth || 1;
    let h = el.clientHeight || 1;
    /* each star's home is wherever CSS puts it (its place differs on narrow screens) */
    const home = (i: number) => {
      const star = starEls.current[i];
      return star ? [star.offsetLeft, star.offsetTop] : [(stars[i].x / 100) * w, (stars[i].y / 100) * h];
    };
    const bodies: Body[] = stars.map((s, i) => {
      const [hx, hy] = home(i);
      return { hx, hy, x: hx, y: hy, vx: 0, vy: 0, z: s.z };
    });
    /* each star's own slow orbit: two frequencies and phases per axis, fixed per star */
    const orbits = stars.map((s, i) => {
      const r = (n: number) => {
        const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453;
        return v - Math.floor(v);
      };
      return {
        fx: (0.35 + r(1) * 0.35) * DRIFT_SPEED,
        fy: (0.3 + r(2) * 0.35) * DRIFT_SPEED,
        px: r(3) * Math.PI * 2,
        py: r(4) * Math.PI * 2,
        a: DRIFT * (0.55 + s.z * 0.7) * (s.primary ? 0.7 : 1),
      };
    });
    const rest = edges.map(() => 0);
    const measureRest = () =>
      edges.forEach((e, k) => {
        const a = bodies[e.from];
        const b = bodies[e.to];
        rest[k] = Math.hypot(b.hx - a.hx, b.hy - a.hy);
      });
    measureRest();

    const draw = () => {
      for (let i = 0; i < bodies.length; i += 1) {
        const b = bodies[i];
        const star = starEls.current[i];
        if (star) star.style.transform = `translate(-50%, -50%) translate3d(${(b.x - b.hx).toFixed(2)}px, ${(b.y - b.hy).toFixed(2)}px, 0)`;
      }
      edges.forEach((e, k) => {
        const path = pathEls.current[k];
        if (!path) return;
        const a = bodies[e.from];
        const b = bodies[e.to];
        path.setAttribute("d", curve(a.x, a.y, b.x, b.y, e.bend, e.ring, w / 2, h / 2));
      });
    };

    let frame = 0;
    let last = 0;
    let clock = 0;
    let visible = true;

    const step = (now: number) => {
      frame = 0;
      const dt = Math.min(2, (now - last) / 16.67 || 1);
      last = now;
      clock += dt / 60;
      const p = pointer.current;
      const t = tilt.current;
      const g = well.current;
      // the slow turn of the whole figure, added to the pointer's tilt
      const sx = t.x + Math.sin(clock * 0.21) * SWAY;
      const sy = t.y + Math.cos(clock * 0.17) * SWAY * 0.8;

      for (let i = 0; i < bodies.length; i += 1) {
        const b = bodies[i];
        const o = orbits[i];
        // depth −0.4 (far) … 0.9 (near): near stars follow the pointer, far ones go against it
        const depth = (b.z - 0.55) * 2;
        const fx = Math.sin(clock * o.fx + o.px) + 0.35 * Math.sin(clock * o.fx * 2.3 + o.py);
        const fy = Math.cos(clock * o.fy + o.py) + 0.35 * Math.sin(clock * o.fy * 1.7 + o.px);
        let tx = b.hx + fx * o.a + sx * PAR_X * depth;
        let ty = b.hy + fy * o.a + sy * PAR_Y * depth;
        let k = HOME;
        if (dragging.current === i && p.in) {
          tx = p.x;
          ty = p.y;
          k = GRAB;
        } else if (hovered.current === i && p.in) {
          tx += Math.max(-LEAN_MAX, Math.min(LEAN_MAX, (p.x - b.hx) * LEAN));
          ty += Math.max(-LEAN_MAX, Math.min(LEAN_MAX, (p.y - b.hy) * LEAN));
        }
        b.vx += (tx - b.x) * k * dt;
        b.vy += (ty - b.y) * k * dt;

        // gravity: pulled towards the pointer, harder the nearer it is; eased off right at
        // the centre so a captured star settles under the pointer instead of jittering
        if (g.on && dragging.current !== i) {
          const gx = g.x - b.x;
          const gy = g.y - b.y;
          const d = Math.hypot(gx, gy);
          if (d < REACH && d > 0.5) {
            const fall = 1 - d / REACH;
            const pull = GRAVITY * fall * fall * Math.min(1, d / 28) * (stars[i].primary ? 0.55 : 1);
            b.vx += (gx / d) * pull * dt;
            b.vy += (gy / d) * pull * dt;
          }
        }
      }

      edges.forEach((e, k) => {
        const a = bodies[e.from];
        const b = bodies[e.to];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 1;
        const f = ((d - rest[k]) / d) * LINK * (e.ring ? 0.4 : 1) * dt;
        a.vx += dx * f;
        a.vy += dy * f;
        b.vx -= dx * f;
        b.vy -= dy * f;
      });

      const damp = Math.pow(DAMP, dt);
      for (const b of bodies) {
        b.vx *= damp;
        b.vy *= damp;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
      }
      draw();
      // it is never still: keep going for as long as it can be seen
      if (visible && document.visibilityState === "visible") frame = requestAnimationFrame(step);
    };

    const wake = () => {
      if (still || frame || !visible || document.visibilityState !== "visible") return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    };
    wakeRef.current = wake;

    const layout = () => {
      const nw = el.clientWidth;
      const nh = el.clientHeight;
      if (!nw || !nh) return;
      w = nw;
      h = nh;
      bodies.forEach((b, i) => {
        const [hx, hy] = home(i);
        b.x += hx - b.hx;
        b.y += hy - b.hy;
        b.hx = hx;
        b.hy = hy;
      });
      measureRest();
      web.setAttribute("viewBox", `0 0 ${w} ${h}`);
      draw();
      web.setAttribute("data-ready", "");
      wake();
    };
    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(el);

    // the whole window steers the parallax and carries the pull, so the figure answers before you reach it
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      tilt.current.x = (event.clientX / window.innerWidth - 0.5) * 2;
      tilt.current.y = (event.clientY / window.innerHeight - 0.5) * 2;
      const rect = el.getBoundingClientRect();
      well.current = { x: event.clientX - rect.left, y: event.clientY - rect.top, on: true };
      wake();
    };
    const onGone = () => {
      well.current.on = false;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onGone);
    window.addEventListener("blur", onGone);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
      else if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    });
    io.observe(el);
    const onVisibility = () => wake();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onGone);
      window.removeEventListener("blur", onGone);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  /* ── pointer inside the box: the star under it leans in; a pressed star is dragged ── */
  const track = (event: React.PointerEvent) => {
    lastPointer.current = event.pointerType;
    const rect = box.current?.getBoundingClientRect();
    if (!rect) return;
    pointer.current = { x: event.clientX - rect.left, y: event.clientY - rect.top, in: event.pointerType !== "touch" };
    wakeRef.current();
  };
  const release = () => {
    dragging.current = null;
    wakeRef.current();
  };

  const lit = active ? new Set([active, ...(neighbours.get(active) ?? [])]) : null;
  const shown = active ? stars[index.get(active)!] : null;
  const stateOf = (id: string) => (!lit ? "idle" : id === active ? "active" : lit.has(id) ? "lit" : "dim");

  return (
    <div className={`relative lg:h-full ${className}`}>
      <div
        ref={box}
        className="relative aspect-[4/5] w-full touch-pan-y select-none sm:aspect-[16/11] lg:aspect-auto lg:h-full lg:min-h-[340px]"
        onPointerMove={track}
        onPointerDown={track}
        onPointerUp={release}
        onPointerCancel={release}
        onPointerLeave={(event) => {
          if (event.pointerType === "touch") return;
          pointer.current.in = false;
          dragging.current = null;
          hovered.current = null;
          setActive(null);
          wakeRef.current();
        }}
      >
        <svg ref={svg} className="star-web absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {edges.map((e, k) => {
            const a = stars[e.from];
            const b = stars[e.to];
            const on = active && (a.id === active || b.id === active);
            return (
              <path
                key={e.key}
                ref={(node) => {
                  pathEls.current[k] = node;
                }}
                className="star-edge"
                data-ring={e.ring ? "" : undefined}
                data-state={!lit ? "idle" : on ? "lit" : "dim"}
                pathLength={e.ring ? undefined : 1}
                d={curve(a.x, a.y, b.x, b.y, e.bend, e.ring, 50, 50)}
                style={{ "--i": k } as CSSProperties}
              />
            );
          })}
        </svg>

        {stars.map((s, i) => (
          <button
            key={s.id}
            ref={(node) => {
              starEls.current[i] = node;
            }}
            type="button"
            className="star absolute cursor-grab p-3 outline-none will-change-transform active:cursor-grabbing"
            style={
              {
                transform: "translate(-50%, -50%)",
                "--x": `${s.x}%`,
                "--y": `${s.y}%`,
                "--mx": `${s.m.x}%`,
                "--my": `${s.m.y}%`,
                "--i": i,
                "--z": s.z,
              } as CSSProperties
            }
            data-state={stateOf(s.id)}
            data-primary={s.primary ? "" : undefined}
            aria-label={s.note ? `${s.label}: ${s.note}` : `${s.label}, ${s.group}`}
            onPointerEnter={(event) => {
              if (event.pointerType === "touch") return;
              hovered.current = i;
              setActive(s.id);
            }}
            onPointerLeave={() => {
              if (hovered.current === i) hovered.current = null;
            }}
            onPointerDown={(event) => {
              if (event.pointerType !== "mouse") return;
              dragging.current = i;
              box.current?.setPointerCapture(event.pointerId);
            }}
            onClick={() => {
              // touch has no hover: a tap opens the star, a second tap closes it
              if (lastPointer.current === "touch") setActive((current) => (current === s.id ? null : s.id));
            }}
            onFocus={() => setActive(s.id)}
            onBlur={() => setActive(null)}
          >
            <span className="star-body" aria-hidden="true">
              {s.primary ? <span className="star-halo" /> : null}
              <span className="star-dot" />
              <span className="star-label" data-side={s.side} data-mside={s.m.side}>
                {s.label}
              </span>
            </span>
          </button>
        ))}
      </div>

      <StarPanel star={shown} />
    </div>
  );
}

/**
 * The information panel: in the open top-left corner of the figure on large
 * screens, under it on small ones. It glides to its new size as its content
 * changes. Screen readers get the same words from each star's label.
 */
function StarPanel({ star }: { star: Star | null }) {
  return (
    <div
      className="pointer-events-none mt-(--sp-4) min-h-[7.5rem] lg:absolute lg:left-0 lg:top-0 lg:mt-0 lg:min-h-0 lg:w-[min(18rem,40%)]"
      aria-hidden="true"
    >
      <motion.div layout className="star-panel" data-open={star ? "" : undefined} transition={{ layout: { duration: 0.5, ease: EASE } }}>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={star?.id ?? "idle"}
            layout="position"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4, transition: { duration: 0.18 } }}
            transition={{ duration: 0.45, ease: EASE }}
          >
            {star ? (
              <>
                <p className="t-mono flex items-center gap-2 uppercase tracking-[0.08em] text-faint">
                  {star.primary ? (
                    <>
                      <span>0{star.groupIndex + 1}</span>
                      <span className="h-px w-4 bg-current opacity-50" />
                      <span>
                        {star.count} {star.count === 1 ? "tool" : "tools"}
                      </span>
                    </>
                  ) : (
                    <span>{star.group}</span>
                  )}
                </p>
                <p className="star-panel-title">{star.label}</p>
                {star.note ? <p className="star-panel-note">{star.note}</p> : null}
              </>
            ) : null}
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
