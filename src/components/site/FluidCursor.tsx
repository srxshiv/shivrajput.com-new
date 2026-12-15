"use client";

import { useEffect, useRef } from "react";

/*
 * A small sculpture of black liquid that lives at the cursor.
 *
 * Geometry: nine spheres joined with a smooth union (a chain: the head
 * follows the pointer on a spring, each sphere after it follows the one
 * before), so the form stretches into a tail when it moves fast and gathers
 * into one drop when it stops. Low-frequency 3D noise displaces the surface
 * into folds; the noise only advances when the pointer moves, so nothing
 * changes while the cursor is still.
 *
 * Rendering: ray-marched in an orthographic view, lit by one key light with
 * a glossy specular, a studio-like reflection gradient, a fresnel rim tinted
 * blue / violet / amber, and a soft contact shadow on the ground. Pixels far
 * from the chain are skipped at once, so the cost is confined to the area
 * around the cursor.
 */
const FRAGMENT = `
precision highp float;
uniform vec2 uRes;
uniform vec3 uN[9];
uniform float uR;
uniform float uPhase;
uniform vec2 uVel;

float hash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x),
                 mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x),
                 mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float map(vec3 p) {
  float d = 1e3;
  for (int i = 0; i < 9; i++) {
    vec3 c = vec3(uN[i].xy, 0.0);
    d = smin(d, length(p - c) - uN[i].z, uR * 0.7);
  }
  /* folds: broad, smooth undulations plus one gentle noise layer,
     advanced only by movement */
  vec3 q = p / uR;
  float folds = sin(q.x * 2.6 + q.y * 1.6 + uPhase) * sin(q.y * 3.1 - q.x * 1.1 - uPhase * 0.7)
               + 0.5 * sin(q.x * 4.3 - q.y * 3.7 + uPhase * 1.4);
  float soft = noise(q * 0.9 + vec3(0.0, 0.0, uPhase * 0.6)) + 0.5 * noise(q * 1.8 + vec3(uPhase * 0.8, 0.0, 0.0));
  d += folds * uR * 0.11 + (soft - 0.75) * uR * 0.18;
  return d;
}

vec3 normalAt(vec3 p) {
  float e = uR * 0.035;
  vec2 k = vec2(1.0, -1.0);
  return normalize(k.xyy * map(p + k.xyy * e) + k.yyx * map(p + k.yyx * e) +
                   k.yxy * map(p + k.yxy * e) + k.xxx * map(p + k.xxx * e));
}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;

  /* skip everything far from the chain */
  float near = 1e3;
  float shadow = 1e3;
  vec2 off = vec2(0.18, -0.32) * uR;
  for (int i = 0; i < 9; i++) {
    near = min(near, length(p - uN[i].xy) - uN[i].z);
    shadow = min(shadow, length(p - uN[i].xy - off) - uN[i].z * 0.9);
  }
  float shadowA = (1.0 - smoothstep(-uR * 0.3, uR * 1.1, shadow)) * 0.55;
  if (near > uR * 1.5) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, shadowA);
    return;
  }

  /* march straight into the screen */
  vec3 ro = vec3(p, uR * 3.0);
  vec3 rd = vec3(0.0, 0.0, -1.0);
  float t = 0.0;
  float hit = -1.0;
  for (int i = 0; i < 64; i++) {
    float d = map(ro + rd * t);
    if (d < uR * 0.004) { hit = t; break; }
    t += d * 0.6;
    if (t > uR * 6.0) break;
  }
  if (hit < 0.0) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, shadowA);
    return;
  }

  vec3 pos = ro + rd * hit;
  vec3 n = normalAt(pos);
  vec3 v = vec3(0.0, 0.0, 1.0);
  vec3 L = normalize(vec3(-0.45, 0.65, 0.62));
  vec3 h = normalize(L + v);

  float diff = max(dot(n, L), 0.0);
  float spec = pow(max(dot(n, h), 0.0), 90.0) * 1.1 + pow(max(dot(n, h), 0.0), 14.0) * 0.08;
  float fres = pow(1.0 - max(n.z, 0.0), 2.4);

  /* a dim studio: the reflection is a soft gradient, lighter above */
  vec3 r = reflect(-v, n);
  vec3 env = mix(vec3(0.015), vec3(0.2, 0.195, 0.185), smoothstep(-0.3, 0.9, r.y));

  /* thin iridescence at grazing angles, turning with the surface direction */
  float a = atan(n.y, n.x) / 6.2831 + 0.5 + uPhase * 0.04 + dot(uVel, n.xy) * 0.4;
  a = fract(a);
  vec3 blue = vec3(0.32, 0.44, 0.98);
  vec3 violet = vec3(0.62, 0.44, 0.92);
  vec3 amber = vec3(0.98, 0.66, 0.3);
  vec3 irid = a < 0.33 ? mix(blue, violet, a * 3.0) : a < 0.66 ? mix(violet, amber, (a - 0.33) * 3.0) : mix(amber, blue, (a - 0.66) * 3.0);

  /* deeper inside the folds, a little darker */
  float ao = clamp(map(pos + n * uR * 0.25) / (uR * 0.25), 0.0, 1.0);

  vec3 col = vec3(0.008, 0.008, 0.01);
  col += diff * 0.035 * ao;
  col += env * (0.12 + 0.75 * fres) * ao;
  col += spec * vec3(1.0, 0.98, 0.95) * 0.85;
  col += fres * irid * 0.55;

  gl_FragColor = vec4(col, 1.0);
}
`;

const VERTEX = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const COUNT = 9;
/* the size of each sphere, head first, as a share of the head's radius */
const SIZES = [1, 0.9, 0.8, 0.7, 0.61, 0.52, 0.44, 0.36, 0.29];
/* the head's radius, in CSS pixels */
const HEAD_PX = 44;
/* how long the cursor has to rest before the form fades away */
const IDLE_MS = 2400;

type Node = { x: number; y: number };

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  if (process.env.NODE_ENV !== "production") console.warn("[fluid]", gl.getShaderInfoLog(shader));
  return null;
}

/**
 * The global background's one moving thing. Mounted once for the whole page,
 * fixed behind every section, never in the way of a click or a scroll. Only
 * runs with a mouse or trackpad, on the dark ground, and without reduced
 * motion; otherwise the background is simply the still charcoal.
 */
export function FluidCursor() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const gl = el.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    if (!vs || !fs) return;
    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(program, "uRes");
    const uN = gl.getUniformLocation(program, "uN");
    const uR = gl.getUniformLocation(program, "uR");
    const uPhase = gl.getUniformLocation(program, "uPhase");
    const uVel = gl.getUniformLocation(program, "uVel");
    gl.clearColor(0, 0, 0, 0);

    /* ── sizing: a fraction of the screen's pixels; the form is soft-edged anyway ── */
    let w = window.innerWidth;
    let h = window.innerHeight;
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      // full resolution on ordinary screens, a little under it on dense ones
      const scale = Math.max(1, Math.min(window.devicePixelRatio || 1, 2) * 0.75);
      el.width = Math.round(w * scale);
      el.height = Math.round(h * scale);
      gl.viewport(0, 0, el.width, el.height);
    };
    resize();

    /* ── the motion: a spring for the head, a lagging chain behind it ── */
    const target = { x: w / 2, y: h / 2 };
    const head = { x: w / 2, y: h / 2, vx: 0, vy: 0 };
    const nodes: Node[] = Array.from({ length: COUNT }, () => ({ x: w / 2, y: h / 2 }));
    let phase = 0;
    let grow = 0; // 0 → 1 as the form emerges
    let shown = false;
    let lastMove = 0;
    let frame = 0;
    let idleTimer: ReturnType<typeof setTimeout> | null = null;
    const data = new Float32Array(COUNT * 3);

    const draw = () => {
      const R = (HEAD_PX / h) * grow;
      for (let i = 0; i < COUNT; i += 1) {
        data[i * 3] = (nodes[i].x - w / 2) / h;
        data[i * 3 + 1] = (h / 2 - nodes[i].y) / h;
        data[i * 3 + 2] = Math.max(0.0001, R * SIZES[i]);
      }
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uRes, el.width, el.height);
      gl.uniform3fv(uN, data);
      gl.uniform1f(uR, Math.max(0.0001, R));
      gl.uniform1f(uPhase, phase);
      gl.uniform2f(uVel, Math.max(-1, Math.min(1, head.vx / 30)), Math.max(-1, Math.min(1, -head.vy / 30)));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const step = () => {
      // the head: a damped spring towards the pointer (weight and inertia)
      head.vx = (head.vx + (target.x - head.x) * 0.11) * 0.74;
      head.vy = (head.vy + (target.y - head.y) * 0.11) * 0.74;
      head.x += head.vx;
      head.y += head.vy;
      nodes[0].x = head.x;
      nodes[0].y = head.y;
      // the rest: each follows the one before, so the form trails and stretches
      let spread = 0;
      for (let i = 1; i < COUNT; i += 1) {
        // each bead lags a little more than the one before: a long, tapering tail
        const k = 0.3 - i * 0.018;
        const dx = nodes[i - 1].x - nodes[i].x;
        const dy = nodes[i - 1].y - nodes[i].y;
        nodes[i].x += dx * k;
        nodes[i].y += dy * k;
        // never let two beads drift apart: the tail stays one piece of liquid
        const maxGap = HEAD_PX * (SIZES[i - 1] + SIZES[i]) * 0.55;
        const gx = nodes[i - 1].x - nodes[i].x;
        const gy = nodes[i - 1].y - nodes[i].y;
        const gap = Math.hypot(gx, gy);
        if (gap > maxGap) {
          nodes[i].x = nodes[i - 1].x - (gx / gap) * maxGap;
          nodes[i].y = nodes[i - 1].y - (gy / gap) * maxGap;
        }
        spread += Math.abs(dx) + Math.abs(dy);
      }
      const speed = Math.hypot(head.vx, head.vy);
      // the folds turn only while it moves
      phase += speed * 0.006;
      grow += (1 - grow) * 0.12;

      draw();

      const settled = speed < 0.03 && spread < 0.8 && grow > 0.995;
      frame = settled ? 0 : requestAnimationFrame(step);
    };

    const wake = () => {
      if (!frame) frame = requestAnimationFrame(step);
    };

    const isDark = () => document.documentElement.classList.contains("dark");
    const setLive = (live: boolean) => {
      el.style.transitionDuration = live ? "260ms" : "1400ms";
      el.style.opacity = live ? "1" : "0";
      el.toggleAttribute("data-live", live);
    };
    const hide = () => {
      shown = false;
      setLive(false);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      // the form belongs to the dark ground; on the light theme it stays away
      if (!isDark()) {
        if (shown) hide();
        return;
      }
      target.x = event.clientX;
      target.y = event.clientY;
      if (!shown) {
        // emerging: start where the pointer is, small, and swell into place
        if (performance.now() - lastMove > IDLE_MS + 1400) {
          head.x = target.x;
          head.y = target.y;
          head.vx = 0;
          head.vy = 0;
          for (const node of nodes) {
            node.x = target.x;
            node.y = target.y;
          }
          grow = 0;
        }
        shown = true;
        setLive(true);
      }
      lastMove = performance.now();
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(hide, IDLE_MS);
      wake();
    };
    const onLeave = () => {
      if (idleTimer) clearTimeout(idleTimer);
      hide();
    };
    const onResize = () => {
      resize();
      if (shown) draw();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("resize", onResize);
    window.addEventListener("blur", onLeave);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      if (idleTimer) clearTimeout(idleTimer);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("blur", onLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvas}
      className="fluid-layer"
      aria-hidden="true"
      /* inline as well as in the stylesheet: whatever happens to the CSS,
         this layer stays fixed behind the page and out of the layout */
      style={{
        position: "fixed",
        inset: 0,
        zIndex: -1,
        width: "100vw",
        height: "100vh",
        pointerEvents: "none",
        opacity: 0,
        transition: "opacity 1400ms cubic-bezier(0.2, 0, 0, 1)",
      }}
    />
  );
}
