"use client";

import { useEffect, useRef } from "react";

/*
 * The background as still water, and the cursor moving over it.
 *
 * A height field on the GPU (WebGL 2) follows the wave equation: every cell
 * is pulled towards the average of its neighbours, so a dent spreads out as
 * rings and the rings cross and interfere. As the pointer moves it presses a
 * small dent along its path (a wake, deeper the faster it goes); a click
 * drops a stone. The ripples lose a little energy every step and the water
 * goes still again.
 *
 * The water has no colour of its own. It is drawn only as light: the slopes
 * that face the light brighten, the ones turned away darken a little, the
 * crests catch a glint and focus a faint caustic. Where the water is flat
 * nothing is drawn, so the page shows through untouched.
 *
 * It runs only with a mouse or trackpad and without reduced motion, on
 * either ground, and only while the water is moving.
 */

/* ── tuning: the main knobs ──────────────────────────────────────── */
/** how long the ripples last, in seconds, before the water is still */
const RIPPLE_LIFE = 2.6;
/** how deep the pointer's wake is: higher = taller waves */
const WAKE = 0.045;
/** how wide the pointer's touch is, in screen heights: wider = longer, softer waves */
const WAKE_RADIUS = 0.02;
/** the stone a click drops, as a multiple of the wake */
const SPLASH = 3.2;
/** how much light the waves catch, and how dark their shaded sides go (0 … 1.5) */
const SHINE = 1;
const SHADE = 1;

/* ── tuning: fine detail ─────────────────────────────────────────── */
/** cells on the screen's short side */
const SIM_RES = 300;
/** simulation steps a second; the waves travel ~0.7 cells a step, so this sets their speed */
const STEPS_PER_SECOND = 140;
/** how steep the surface looks to the light */
const SLOPE = 26;
/** the fastest the pointer is taken to move, in screen heights a second */
const MAX_SPEED = 3;

/* amplitude falls by e every RIPPLE_LIFE / 3 seconds, so it is ~5% at RIPPLE_LIFE */
const DAMPING = 1 - 2 / ((RIPPLE_LIFE / 3) * STEPS_PER_SECOND);

/* ── shaders ─────────────────────────────────────────────────────── */
const VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
uniform vec2 uTexel;
out vec2 vUv;
out vec2 vL;
out vec2 vR;
out vec2 vT;
out vec2 vB;
void main() {
  vUv = aPos * 0.5 + 0.5;
  vL = vUv - vec2(uTexel.x, 0.0);
  vR = vUv + vec2(uTexel.x, 0.0);
  vT = vUv + vec2(0.0, uTexel.y);
  vB = vUv - vec2(0.0, uTexel.y);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 o;
`;

/* water: r = height, g = how fast it is moving */

/* presses a rounded dent along the segment a → b */
const DENT = `${HEAD}
uniform sampler2D uWater;
uniform float uAspect;
uniform vec2 uA;
uniform vec2 uB;
uniform float uRadius;
uniform float uAmount;
void main() {
  vec2 s = vec2(uAspect, 1.0);
  vec2 pa = (vUv - uA) * s;
  vec2 ba = (uB - uA) * s;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-8), 0.0, 1.0);
  float d = length(pa - ba * h) / uRadius;
  vec4 w = texture(uWater, vUv);
  w.r -= d < 1.0 ? (0.5 + 0.5 * cos(d * 3.14159265)) * uAmount : 0.0;
  o = w;
}`;

/* one step of the wave equation */
const STEP = `${HEAD}
uniform sampler2D uWater;
uniform float uDamping;
void main() {
  vec4 w = texture(uWater, vUv);
  float around = (texture(uWater, vL).r + texture(uWater, vR).r + texture(uWater, vT).r + texture(uWater, vB).r) * 0.25;
  w.g += (around - w.r) * 2.0;
  w.g *= uDamping;
  /* the level slowly returns to rest, so many dents never sum to a slope */
  w.r = (w.r + w.g) * 0.9995;
  o = w;
}`;

/* the water drawn as light only: white where it shines, black where it is shaded */
const DISPLAY = `${HEAD}
uniform sampler2D uWater;
uniform float uSlope;
uniform float uShine;
uniform float uShade;
void main() {
  float h = texture(uWater, vUv).r;
  float hL = texture(uWater, vL).r;
  float hR = texture(uWater, vR).r;
  float hT = texture(uWater, vT).r;
  float hB = texture(uWater, vB).r;
  vec2 g = vec2(hR - hL, hT - hB) * uSlope;
  float bend = (hL + hR + hT + hB - 4.0 * h) * uSlope;
  if (dot(g, g) < 1e-6 && abs(bend) < 1e-3) {
    o = vec4(0.0);
    return;
  }
  vec3 n = normalize(vec3(-g, 1.0));
  vec3 L = normalize(vec3(-0.45, 0.6, 0.66));
  /* lit or shaded, compared with flat water */
  float lit = dot(n, L) - L.z;
  /* the sky's reflection: a soft band, and a tight glint on the steepest crests */
  vec3 r = reflect(vec3(0.0, 0.0, -1.0), n);
  float band = smoothstep(0.9, 0.99, dot(r, L));
  float glint = pow(max(dot(r, L), 0.0), 120.0);
  /* crests act as lenses and gather a little light */
  float caustic = clamp(-bend * 1.2, 0.0, 1.0);
  float hi = clamp(max(lit, 0.0) * 1.5 + band * 0.45 + glint * 0.8 + caustic * 0.25, 0.0, 1.0) * uShine;
  float sh = clamp(max(-lit, 0.0) * 1.6 + clamp(bend * 0.6, 0.0, 1.0) * 0.2, 0.0, 1.0) * uShade;
  o = vec4(vec3(hi), hi + sh * (1.0 - hi));
}`;

/* ── WebGL plumbing ──────────────────────────────────────────────── */
type Program = { program: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
type Target = { tex: WebGLTexture; fb: WebGLFramebuffer; w: number; h: number };

function warn(...args: unknown[]) {
  if (process.env.NODE_ENV !== "production") console.warn("[waves]", ...args);
}

function createWater(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
  });
  if (!gl) return null;
  if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) return null;

  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    warn(gl.getShaderInfoLog(shader));
    return null;
  };
  const vert = compile(gl.VERTEX_SHADER, VERT);
  if (!vert) return null;
  const make = (source: string): Program | null => {
    const frag = compile(gl.FRAGMENT_SHADER, source);
    const program = gl.createProgram();
    if (!frag || !program) return null;
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      warn(gl.getProgramInfoLog(program));
      return null;
    }
    const u: Program["u"] = {};
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < count; i += 1) {
      const info = gl.getActiveUniform(program, i);
      if (info) u[info.name] = gl.getUniformLocation(program, info.name);
    }
    return { program, u };
  };
  const dent = make(DENT);
  const step = make(STEP);
  const display = make(DISPLAY);
  if (!dent || !step || !display) return null;

  // one triangle that covers the screen
  gl.bindVertexArray(gl.createVertexArray());
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.disable(gl.BLEND);
  gl.clearColor(0, 0, 0, 0);

  const makeTarget = (w: number, h: number): Target | null => {
    const tex = gl.createTexture();
    const fb = gl.createFramebuffer();
    if (!tex || !fb) return null;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    // the edges reflect the waves back
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return null;
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { tex, fb, w, h };
  };
  const free = (t: Target | null) => {
    if (!t) return;
    gl.deleteTexture(t.tex);
    gl.deleteFramebuffer(t.fb);
  };

  let aspect = 1;
  let read: Target | null = null;
  let write: Target | null = null;

  const resize = () => {
    aspect = canvas.width / Math.max(1, canvas.height);
    free(read);
    free(write);
    const [w, h] = aspect >= 1 ? [Math.round(SIM_RES * aspect), SIM_RES] : [SIM_RES, Math.round(SIM_RES / aspect)];
    read = makeTarget(w, h);
    write = makeTarget(w, h);
    return Boolean(read && write);
  };

  const bind = (p: Program, texel: Target) => {
    gl.useProgram(p.program);
    gl.uniform2f(p.u.uTexel, 1 / texel.w, 1 / texel.h);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texel.tex);
    gl.uniform1i(p.u.uWater, 0);
    return p.u;
  };
  const drawInto = (into: Target | null) => {
    if (into) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, into.fb);
      gl.viewport(0, 0, into.w, into.h);
    } else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const swap = () => {
    [read, write] = [write, read];
  };

  return {
    resize,

    /** presses a dent along a → b (uv, y up) */
    dent(ax: number, ay: number, bx: number, by: number, radius: number, amount: number) {
      if (!read || !write) return;
      const u = bind(dent, read);
      gl.uniform1f(u.uAspect, aspect);
      gl.uniform2f(u.uA, ax, ay);
      gl.uniform2f(u.uB, bx, by);
      gl.uniform1f(u.uRadius, radius);
      gl.uniform1f(u.uAmount, amount);
      drawInto(write);
      swap();
    },

    step() {
      if (!read || !write) return;
      const u = bind(step, read);
      gl.uniform1f(u.uDamping, DAMPING);
      drawInto(write);
      swap();
    },

    render(shine: number, shade: number) {
      if (!read) return;
      const u = bind(display, read);
      gl.uniform1f(u.uSlope, SLOPE);
      gl.uniform1f(u.uShine, shine);
      gl.uniform1f(u.uShade, shade);
      drawInto(null);
    },

    clear() {
      for (const t of [read, write]) {
        if (!t) continue;
        gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },

    dispose() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

/**
 * The "waves" choice of cursor (theme menu): fixed behind every section like
 * the ink, never in the way of a click or a scroll.
 */
export function WaveCursor() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const parent = host.current;
    if (!parent) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // a fresh canvas for every mount: a WebGL context that was let go cannot be had back
    const el = document.createElement("canvas");
    el.setAttribute("aria-hidden", "true");
    Object.assign(el.style, LAYER_STYLE);
    parent.appendChild(el);

    const fit = () => {
      const scale = Math.max(1, Math.min(window.devicePixelRatio || 1, 2) * 0.65);
      el.width = Math.round(window.innerWidth * scale);
      el.height = Math.round(window.innerHeight * scale);
    };
    fit();
    const water = createWater(el);
    if (!water || !water.resize()) {
      water?.dispose();
      el.remove();
      return;
    }

    /* the pointer, in uv (0..1, y up) */
    const pointer = { x: 0.5, y: 0.5, px: 0.5, py: 0.5, moved: false };
    const splashes: [number, number][] = [];
    let lastMoveAt = -Infinity;
    let lastStirAt = -Infinity;
    let frame = 0;
    let last = 0;
    let owed = 0;
    let dead = false;

    const aspect = () => el.width / Math.max(1, el.height);
    const isDark = () => document.documentElement.classList.contains("dark");

    const stop = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      water.clear();
    };

    const tick = (now: number) => {
      frame = 0;
      if (dead) return;
      const dt = Math.min(1 / 20, Math.max(0, (now - last) / 1000));
      last = now;

      if (pointer.moved) {
        const dist = Math.hypot((pointer.x - pointer.px) * aspect(), pointer.y - pointer.py);
        const speed = Math.min(MAX_SPEED, dist / Math.max(dt, 1 / 240));
        // a slow drag barely stirs the water; a quick sweep throws a proper wake
        const amount = WAKE * (0.15 + 0.85 * Math.min(1, speed / 1.2)) * Math.min(1, dist / (WAKE_RADIUS * 0.6));
        if (amount > 0) water.dent(pointer.px, pointer.py, pointer.x, pointer.y, WAKE_RADIUS, amount);
        pointer.px = pointer.x;
        pointer.py = pointer.y;
        pointer.moved = false;
        lastStirAt = now;
      }
      while (splashes.length) {
        const [x, y] = splashes.shift()!;
        water.dent(x, y, x, y, WAKE_RADIUS * 1.6, WAKE * SPLASH);
        lastStirAt = now;
      }

      // a fixed number of steps a second, whatever the frame rate
      owed = Math.min(owed + dt * STEPS_PER_SECOND, 6);
      while (owed >= 1) {
        water.step();
        owed -= 1;
      }
      // on the ivory ground light barely shows (it is nearly white already),
      // so there the shaded sides of the waves carry the rings
      const dark = isDark();
      water.render(SHINE * (dark ? 0.5 : 0.9), SHADE * (dark ? 0.32 : 0.62));

      // a little past RIPPLE_LIFE, so what is cleared is already invisible
      if (now - lastStirAt < RIPPLE_LIFE * 1300) frame = requestAnimationFrame(tick);
      else stop();
    };

    const wake = () => {
      if (frame || dead) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const toUv = (event: PointerEvent) => [event.clientX / window.innerWidth, 1 - event.clientY / window.innerHeight];

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const now = performance.now();
      const [x, y] = toUv(event);
      // coming back after a pause: start a new wake where the pointer is
      if (now - lastMoveAt > 250) {
        pointer.px = x;
        pointer.py = y;
      }
      pointer.x = x;
      pointer.y = y;
      pointer.moved = true;
      lastMoveAt = now;
      wake();
    };
    const onDown = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      splashes.push(toUv(event) as [number, number]);
      wake();
    };
    const onLeave = () => {
      lastMoveAt = -Infinity;
      pointer.moved = false;
    };
    const onResize = () => {
      fit();
      water.resize();
      if (!frame) water.clear();
    };
    // the GPU let go of it: hide the layer, since a lost canvas can paint as a blank sheet
    const onLost = (event: Event) => {
      event.preventDefault();
      dead = true;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      el.style.visibility = "hidden";
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    window.addEventListener("resize", onResize);
    el.addEventListener("webglcontextlost", onLost);

    return () => {
      dead = true;
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      window.removeEventListener("resize", onResize);
      el.removeEventListener("webglcontextlost", onLost);
      water.dispose();
      el.remove();
    };
  }, []);

  // the canvas itself is made by the effect; this only marks where it goes
  return <div ref={host} style={{ display: "contents" }} />;
}

const LAYER_STYLE: Partial<CSSStyleDeclaration> = {
  position: "fixed",
  inset: "0",
  zIndex: "-1",
  width: "100vw",
  height: "100vh",
  pointerEvents: "none",
};
