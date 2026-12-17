"use client";

import { useEffect, useRef } from "react";

/*
 * Black ink that pours from the cursor and keeps living after it.
 *
 * This is a small fluid simulation on the GPU (WebGL 2): a velocity field,
 * kept incompressible by a pressure solve, carries a field of ink. The pointer
 * pushes the fluid and pours ink along its path, so the trail is one
 * continuous stroke that the fluid then curls, stretches and breaks up on its
 * own. Three forces keep it moving when the pointer does not:
 *   - vorticity confinement, which keeps the swirls the motion made,
 *   - a slow, ever-changing curl-noise current through the ink (so it never
 *     settles into a static blob),
 *   - a little weight: thicker ink sinks, so the trail sags into drips.
 * When the pointer rests it keeps oozing for a moment, the drop breathing
 * and wandering, then stops; the ink thins and fades over several seconds.
 *
 * The ink also carries the place each drop of it came from. The shader reads
 * a fibrous noise at that original place, so as the fluid stretches the ink
 * the texture stretches with it into streaks and fibres.
 *
 * Over a project row (anything marked data-cursor-band) the stroke unrolls
 * into a band across the whole width, its fibres drawn out into long streaks,
 * drips falling from it; the band rides up and down with the pointer for as
 * long as it stays on the rows, and is left to fade once it leaves.
 *
 * Shading: the ink is treated as a raised bead of black lacquer. Its height
 * (steep at the rim, flat on top, folded by the fibres) gives a surface whose
 * slopes mirror a dark studio: a soft box, a strip light, a cool sky and a
 * warm floor, each colour bent a little differently so the rims split into
 * colour. It casts a soft shadow onto the page.
 *
 * On the dark ground the ink lies behind the page. On the ivory ground, where
 * black ink would swallow the black words, it lies over the page instead and
 * is drawn as its own negative, differenced with whatever is under it: on the
 * bare ivory that gives back the same black lacquer, and everything it covers
 * (words, pictures, the band's row) shows through in negative, light on dark.
 *
 * It runs only with a mouse or trackpad, on either ground, without reduced
 * motion, and only while there is ink to draw; otherwise it does nothing.
 */

/* ── tuning: the main knobs ──────────────────────────────────────── */
/** HOW LONG THE INK STAYS. How fast it fades, per second: higher = shorter
 *  trail. 0.38 lingered ~12 s; 1.2 is fully gone in ~4 s; 2 in ~2.5 s. */
const INK_DISSIPATION = 1.2;
/** after the pointer stops, the drop keeps oozing (and pouring) this long, in ms */
const IDLE_MS = 700;
/** how much ink a pass of the pointer pours: higher = a darker, heavier stroke */
const INK_AMOUNT = 0.9;
/** how wide the stroke is (squared, in screen heights): 0.0006 thin … 0.002 broad */
const INK_RADIUS = 0.00095;
/** how hard the pointer shoves the fluid: higher = more smear and splash */
const FORCE = 0.28;
/** how swirly the trail gets: keeps the curls the motion made */
const CURL = 14;
/** how long the fluid keeps moving once pushed, per second: higher = settles sooner */
const VELOCITY_DISSIPATION = 2.5;
/** how raised the ink looks: higher = steeper rims and deeper folds (5 flat … 14 sculpted) */
const RELIEF = 9;
/** how much the ink mirrors the studio's lights: 0 matte black … 1.4 wet lacquer */
const GLOSS = 1;

/* ── tuning: the band over a project row ─────────────────────────── */
/** how long the band takes to unroll from the pointer to both edges, in ms */
const BAND_SPREAD_MS = 420;
/** how thick the band is (squared, in screen heights): 0.0003 slim … 0.001 heavy */
const BAND_THICKNESS = 0.0006;
/** how much ink the band pours each frame while the pointer is on a row */
const BAND_INK = 0.1;
/** how fast the band's ink clears from where the band has moved on, per
 *  second (half that once the pointer leaves the rows): higher = a shorter smear */
const BAND_FADE = 5;
/** how firmly the band's ink is carried up and down with the pointer: 0 … 1 */
const BAND_FOLLOW = 0.6;
/** drips falling off the band (and the odd plume rising from it), per second */
const BAND_DRIPS = 7;
/** how far the band's fibres are drawn out sideways into streaks: 0 … 0.95 */
const BAND_STREAK = 0.85;

/* ── tuning: fine detail ─────────────────────────────────────────── */
/** cells on the screen's short side: the velocity grid, and the ink */
const SIM_RES = 128;
const INK_RES = 576;
const PRESSURE_ITERATIONS = 20;
/** the slow current that stirs the ink on its own */
const CHURN = 0.09;
/** how fast thick ink sinks */
const GRAVITY = 0.03;
/** the most ink one place holds */
const INK_MAX = 1.3;
/** the push's splat size (squared, in screen heights) */
const FORCE_RADIUS = 0.0015;
/** the fastest the pointer is taken to move, in screen heights a second */
const MAX_SPEED = 3.2;
/** what the band unrolls over: the project rows mark themselves with this */
const BAND_AT = "[data-cursor-band]";
/** after the last ink is poured, the simulation runs until even the thickest
 *  ink has faded out (follows INK_DISSIPATION, so there is no pop at the end) */
const TAIL_MS = (Math.log(INK_MAX / 0.01) / INK_DISSIPATION) * 1000;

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

const NOISE = `
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
             mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}
`;

/* The two shapes a splat can take. Each gives reach(uv): this texel's squared
   distance from the shape, over the splat's size; the splat weighs exp(-reach). */

/* the pointer's path this frame: the segment a → b */
const SEGMENT = `
uniform float uAspect;
uniform vec2 uA;
uniform vec2 uB;
uniform float uRadius;
float reach(vec2 uv) {
  vec2 s = vec2(uAspect, 1.0);
  vec2 pa = (uv - uA) * s;
  vec2 ba = (uB - uA) * s;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-8), 0.0, 1.0);
  vec2 d = pa - ba * h;
  return dot(d, d) / uRadius;
}
`;

/* the band over a project row: the strip it swept this frame (a is its
   lower-left corner, b its upper-right), swelling and thinning along its
   length so it never reads as a ruled line */
const BAND = `${NOISE}
uniform float uAspect;
uniform vec2 uA;
uniform vec2 uB;
uniform float uRadius;
uniform float uTime;
float reach(vec2 uv) {
  vec2 s = vec2(uAspect, 1.0);
  vec2 p = uv * s;
  vec2 d = max(max(uA * s - p, p - uB * s), 0.0);
  float lump = 0.3 + 0.85 * vnoise(vec2(p.x * 5.0, uTime * 0.6)) + 0.5 * vnoise(vec2(p.x * 15.0 - uTime * 1.1, 7.0));
  return dot(d, d) / (uRadius * lump);
}
`;

const splatForce = (shape: string) => `${HEAD}${shape}
uniform sampler2D uTarget;
uniform vec2 uForce;
/* per axis, 1: the fluid there is dragged towards uForce; 0: uForce is added (a kick) */
uniform vec2 uDrag;
void main() {
  float g = exp(-reach(vUv));
  vec2 v = texture(uTarget, vUv).xy;
  o = vec4(v + (uForce - uDrag * v) * g, 0.0, 1.0);
}`;

/* ink: r = amount, g = 1 where the band poured it, ba = how far it has travelled since it was poured */
const splatInk = (shape: string) => `${HEAD}${shape}
uniform sampler2D uTarget;
uniform float uAmount;
uniform float uMax;
uniform float uMark;
/* 0: the fibres as poured; towards 1: drawn out sideways into long streaks */
uniform float uStreak;
void main() {
  vec4 c = texture(uTarget, vUv);
  float add = exp(-reach(vUv)) * uAmount;
  float ink = c.r + add;
  float fresh = add / max(ink, 1e-4);
  vec2 drawn = vec2(-vUv.x * uAspect * uStreak, 0.0);
  o = vec4(min(ink, uMax), mix(c.g, uMark, fresh), mix(c.ba, drawn, fresh));
}`;

const ADVECT_VELOCITY = `${HEAD}
uniform sampler2D uVelocity;
uniform float uAspect;
uniform float uDt;
uniform float uDissipation;
void main() {
  vec2 back = uDt * texture(uVelocity, vUv).xy;
  vec2 v = texture(uVelocity, vUv - back * vec2(1.0 / uAspect, 1.0)).xy;
  o = vec4(v / (1.0 + uDissipation * uDt), 0.0, 1.0);
}`;

const ADVECT_INK = `${HEAD}
uniform sampler2D uVelocity;
uniform sampler2D uInk;
uniform float uAspect;
uniform float uDt;
uniform float uDissipation;
/* the band's height (uv; far off the screen when there is none), and how
   much faster its ink clears once the band is no longer there */
uniform float uBandY;
uniform float uBandFade;
void main() {
  vec2 back = uDt * texture(uVelocity, vUv).xy;
  vec4 c = texture(uInk, vUv - back * vec2(1.0 / uAspect, 1.0));
  float away = smoothstep(0.05, 0.16, abs(vUv.y - uBandY));
  float fade = uDissipation + c.g * uBandFade * away;
  o = vec4(c.r / (1.0 + fade * uDt), c.g, c.ba - back);
}`;

const CURL_SHADER = `${HEAD}
uniform sampler2D uVelocity;
void main() {
  float L = texture(uVelocity, vL).y;
  float R = texture(uVelocity, vR).y;
  float T = texture(uVelocity, vT).x;
  float B = texture(uVelocity, vB).x;
  o = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0);
}`;

/* vorticity confinement, the stirring current, and the ink's weight */
const FORCES = `${HEAD}${NOISE}
uniform sampler2D uVelocity;
uniform sampler2D uCurl;
uniform sampler2D uInk;
uniform float uCurlStrength;
uniform float uChurn;
uniform float uGravity;
uniform float uTime;
uniform float uDt;
uniform float uAspect;
float psi(vec2 p) {
  return vnoise(p + vec2(uTime * 0.21, -uTime * 0.13)) + 0.5 * vnoise(p * 2.03 - vec2(uTime * 0.17, -uTime * 0.29));
}
void main() {
  float L = texture(uCurl, vL).x;
  float R = texture(uCurl, vR).x;
  float T = texture(uCurl, vT).x;
  float B = texture(uCurl, vB).x;
  float C = texture(uCurl, vUv).x;
  vec2 f = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
  f /= length(f) + 1e-4;
  f *= uCurlStrength * C;
  f.y *= -1.0;

  float ink = texture(uInk, vUv).r;
  vec2 p = vUv * vec2(uAspect, 1.0) * 3.2;
  float e = 0.04;
  vec2 swirl = vec2(psi(p + vec2(0.0, e)) - psi(p - vec2(0.0, e)),
                    psi(p - vec2(e, 0.0)) - psi(p + vec2(e, 0.0))) / (2.0 * e);

  vec2 v = texture(uVelocity, vUv).xy;
  v += uDt * (f + smoothstep(0.0, 0.35, ink) * uChurn * swirl - vec2(0.0, uGravity * ink));
  o = vec4(clamp(v, -6.0, 6.0), 0.0, 1.0);
}`;

const DIVERGENCE = `${HEAD}
uniform sampler2D uVelocity;
void main() {
  float L = texture(uVelocity, vL).x;
  float R = texture(uVelocity, vR).x;
  float T = texture(uVelocity, vT).y;
  float B = texture(uVelocity, vB).y;
  vec2 C = texture(uVelocity, vUv).xy;
  if (vL.x < 0.0) L = -C.x;
  if (vR.x > 1.0) R = -C.x;
  if (vT.y > 1.0) T = -C.y;
  if (vB.y < 0.0) B = -C.y;
  o = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
}`;

const SCALE = `${HEAD}
uniform sampler2D uTarget;
uniform float uValue;
void main() {
  o = texture(uTarget, vUv) * uValue;
}`;

const PRESSURE = `${HEAD}
uniform sampler2D uPressure;
uniform sampler2D uDivergence;
void main() {
  float L = texture(uPressure, vL).x;
  float R = texture(uPressure, vR).x;
  float T = texture(uPressure, vT).x;
  float B = texture(uPressure, vB).x;
  float div = texture(uDivergence, vUv).x;
  o = vec4((L + R + T + B - div) * 0.25, 0.0, 0.0, 1.0);
}`;

const GRADIENT = `${HEAD}
uniform sampler2D uPressure;
uniform sampler2D uVelocity;
void main() {
  float L = texture(uPressure, vL).x;
  float R = texture(uPressure, vR).x;
  float T = texture(uPressure, vT).x;
  float B = texture(uPressure, vB).x;
  vec2 v = texture(uVelocity, vUv).xy - 0.5 * vec2(R - L, T - B);
  o = vec4(v, 0.0, 1.0);
}`;

const DISPLAY = `${HEAD}${NOISE}
uniform sampler2D uInk;
uniform vec2 uTexel;
uniform float uAspect;
uniform float uTime;
uniform float uRelief;
uniform float uGloss;
/* 1 on the ivory ground: the canvas is differenced with the page (globals.css),
   whose colour is uGround */
uniform float uInvert;
uniform vec3 uGround;

float ridge(float n) { return 1.0 - abs(2.0 * n - 1.0); }
/* fibres, read at the place the ink was poured, so they stretch with it */
float fibre(vec2 q) {
  q.y += uTime * 0.012;
  return 0.62 * ridge(vnoise(q * 11.0)) + 0.38 * ridge(vnoise(q * 26.0 + 7.3));
}
/* the liquid's height: a bead's profile, steep at the rim and flat on top,
   with the fibres pressed into its body as folds */
float surface(vec2 uv, out float fib) {
  vec4 c = texture(uInk, uv);
  fib = fibre(uv * vec2(uAspect, 1.0) + c.ba);
  float bead = 1.0 - pow(1.0 - smoothstep(0.0, 0.8, c.r), 3.0);
  return bead * (1.0 + 0.4 * (fib - 0.5) * smoothstep(0.1, 0.6, c.r));
}
/* the studio, as the liquid mirrors it: a dark room, dim grey above, with a
   broad soft box up and to the left and a long strip light across the top;
   a cool sky and a warm floor show only in the steepest rims. Flat ink faces
   the dark room and stays black; only its slopes and folds find the lights. */
vec3 studio(vec3 r) {
  vec3 c = mix(vec3(0.01, 0.01, 0.012), vec3(0.22, 0.22, 0.235), smoothstep(-0.5, 0.9, r.y));
  c += vec3(1.0, 0.98, 0.95) * 1.5 * smoothstep(0.8, 0.96, dot(r, normalize(vec3(-0.55, 0.6, 0.58))));
  c += vec3(0.8, 0.8, 0.82) * (1.0 - smoothstep(0.0, 0.06, abs(r.y - 0.62))) * smoothstep(0.95, 0.3, abs(r.x));
  c += vec3(0.42, 0.36, 1.0) * 0.35 * smoothstep(0.8, 1.0, r.y);
  c += vec3(1.0, 0.5, 0.16) * 0.4 * smoothstep(0.7, 1.0, -r.y);
  return c;
}

void main() {
  vec4 c = texture(uInk, vUv);
  /* a soft shadow, cast down and to the right: the liquid stands off the page */
  vec2 at = vUv + vec2(-0.006 / uAspect, 0.012);
  vec2 sp = vec2(0.005 / uAspect, 0.005);
  float under = 0.25 * (texture(uInk, at + sp).r + texture(uInk, at - sp).r +
                        texture(uInk, at + vec2(sp.x, -sp.y)).r + texture(uInk, at - vec2(sp.x, -sp.y)).r);
  if (c.r < 0.002 && under < 0.002) {
    o = vec4(0.0);
    return;
  }
  float shadow = smoothstep(0.08, 0.9, under) * 0.36;

  /* the slope, read a little wider than one texel: smooth folds, not grain */
  vec2 e = uTexel * 1.75;
  float f;
  float hL = surface(vUv - vec2(e.x, 0.0), f);
  float hR = surface(vUv + vec2(e.x, 0.0), f);
  float hT = surface(vUv + vec2(0.0, e.y), f);
  float hB = surface(vUv - vec2(0.0, e.y), f);
  vec3 n = normalize(vec3((hL - hR) * uRelief, (hB - hT) * uRelief, 1.0));

  vec3 V = vec3(0.0, 0.0, 1.0);
  /* the more a slope turns away, the more it mirrors */
  float fres = 0.04 + 0.96 * pow(1.0 - max(n.z, 0.0), 2.5);
  /* each colour bends a touch differently, so the bright rims split into colour */
  vec3 mirror = vec3(
    studio(reflect(-V, normalize(vec3(n.xy * 0.92, n.z)))).r,
    studio(reflect(-V, n)).g,
    studio(reflect(-V, normalize(vec3(n.xy * 1.09, n.z)))).b);
  vec3 col = vec3(0.008, 0.008, 0.01) + mirror * (0.42 + 0.58 * fres) * uGloss;
  /* and a tight glint where a fold faces the soft box squarely */
  vec3 Lk = normalize(vec3(-0.45, 0.6, 0.66));
  col += vec3(1.0, 0.98, 0.95) * pow(max(dot(n, normalize(Lk + V)), 0.0), 140.0) * uGloss;

  /* differenced with the page, the ground less the lacquer gives back the
     lacquer itself on the bare ground (and the ground's own colour gives back
     a black shadow), while what lies under them is turned over: dark words
     come out light */
  col = mix(min(col, 1.0), max(uGround - col, 0.0), uInvert);
  float a = smoothstep(0.02, 0.1, c.r);
  vec4 body = vec4(col * a, a);
  o = body + vec4(uGround * uInvert, 1.0) * shadow * (1.0 - body.a);
}`;

/* ── WebGL plumbing ──────────────────────────────────────────────── */
type Program = { program: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
type Target = { tex: WebGLTexture; fb: WebGLFramebuffer; w: number; h: number };
type Pair = { read: Target; write: Target; swap: () => void };
type Vec = [number, number];
type Splat = { a: Vec; b: Vec; radius: number; band?: boolean; time?: number };
type Drag = readonly [number, number];
const DRAG: Drag = [1, 1];
const KICK: Drag = [0, 0];
/** carries the fluid up or down, and leaves its sideways motion alone */
const LIFT: Drag = [0, 1];

function warn(...args: unknown[]) {
  if (process.env.NODE_ENV !== "production") console.warn("[fluid]", ...args);
}

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  warn(gl.getShaderInfoLog(shader));
  return null;
}

/** The simulation itself: everything here lives on the GPU. */
function createFluid(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
  });
  if (!gl) return null;
  // rendering into half-float textures needs one of these
  if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) return null;

  const vert = compile(gl, gl.VERTEX_SHADER, VERT);
  if (!vert) return null;
  const make = (source: string): Program | null => {
    const frag = compile(gl, gl.FRAGMENT_SHADER, source);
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

  const programs = {
    splatForce: make(splatForce(SEGMENT)),
    splatInk: make(splatInk(SEGMENT)),
    bandForce: make(splatForce(BAND)),
    bandInk: make(splatInk(BAND)),
    advectVelocity: make(ADVECT_VELOCITY),
    advectInk: make(ADVECT_INK),
    curl: make(CURL_SHADER),
    forces: make(FORCES),
    divergence: make(DIVERGENCE),
    scale: make(SCALE),
    pressure: make(PRESSURE),
    gradient: make(GRADIENT),
    display: make(DISPLAY),
  };
  if (Object.values(programs).some((p) => !p)) return null;
  const P = programs as Record<keyof typeof programs, Program>;

  // one triangle that covers the screen
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.disable(gl.BLEND);
  gl.clearColor(0, 0, 0, 0);

  const makeTarget = (w: number, h: number, linear: boolean): Target | null => {
    const tex = gl.createTexture();
    const fb = gl.createFramebuffer();
    if (!tex || !fb) return null;
    const filter = linear ? gl.LINEAR : gl.NEAREST;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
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
  const makePair = (w: number, h: number, linear: boolean): Pair | null => {
    const a = makeTarget(w, h, linear);
    const b = makeTarget(w, h, linear);
    if (!a || !b) return null;
    const pair = {
      read: a,
      write: b,
      swap() {
        [pair.read, pair.write] = [pair.write, pair.read];
      },
    };
    return pair;
  };
  const free = (t?: Target | null) => {
    if (!t) return;
    gl.deleteTexture(t.tex);
    gl.deleteFramebuffer(t.fb);
  };

  let aspect = 1;
  let velocity: Pair | null = null;
  let ink: Pair | null = null;
  let pressure: Pair | null = null;
  let divergence: Target | null = null;
  let curl: Target | null = null;

  const size = (res: number) =>
    aspect >= 1 ? [Math.round(res * aspect), res] : [res, Math.round(res / aspect)];

  /** (re)allocates every field for the canvas's shape; the ink starts empty */
  const resize = () => {
    aspect = canvas.width / Math.max(1, canvas.height);
    [velocity?.read, velocity?.write, ink?.read, ink?.write, pressure?.read, pressure?.write, divergence, curl].forEach(free);
    const [sw, sh] = size(SIM_RES);
    const [iw, ih] = size(INK_RES);
    velocity = makePair(sw, sh, true);
    ink = makePair(iw, ih, true);
    pressure = makePair(sw, sh, false);
    divergence = makeTarget(sw, sh, false);
    curl = makeTarget(sw, sh, false);
    return Boolean(velocity && ink && pressure && divergence && curl);
  };

  let unit = 0;
  const bind = (p: Program, texel: Target) => {
    gl.useProgram(p.program);
    gl.uniform2f(p.u.uTexel, 1 / texel.w, 1 / texel.h);
    unit = 0;
    return p.u;
  };
  const tex = (loc: WebGLUniformLocation | null, t: Target) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.uniform1i(loc, unit);
    unit += 1;
  };
  const draw = (into: Target | null) => {
    if (into) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, into.fb);
      gl.viewport(0, 0, into.w, into.h);
    } else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  /** a splat's shape and place: the segment a → b, or the band's strip a ↗ b (uv, y up) */
  const place = (u: Program["u"], s: Splat) => {
    gl.uniform1f(u.uAspect, aspect);
    gl.uniform2f(u.uA, s.a[0], s.a[1]);
    gl.uniform2f(u.uB, s.b[0], s.b[1]);
    gl.uniform1f(u.uRadius, s.radius);
    gl.uniform1f(u.uTime, s.time ?? 0);
  };

  return {
    resize,

    /** pushes the fluid: drag [1, 1] carries it along with force, [0, 0] adds force as a kick */
    push(s: Splat, fx: number, fy: number, drag: Drag) {
      if (!velocity) return;
      const u = bind(s.band ? P.bandForce : P.splatForce, velocity.read);
      tex(u.uTarget, velocity.read);
      place(u, s);
      gl.uniform2f(u.uForce, fx, fy);
      gl.uniform2f(u.uDrag, drag[0], drag[1]);
      draw(velocity.write);
      velocity.swap();
    },

    /** pours ink; streak draws its fibres out sideways */
    pour(s: Splat, amount: number, streak = 0) {
      if (!ink) return;
      const u = bind(s.band ? P.bandInk : P.splatInk, ink.read);
      tex(u.uTarget, ink.read);
      place(u, s);
      gl.uniform1f(u.uAmount, amount);
      gl.uniform1f(u.uMax, INK_MAX);
      gl.uniform1f(u.uStreak, streak);
      gl.uniform1f(u.uMark, s.band ? 1 : 0);
      draw(ink.write);
      ink.swap();
    },

    /** one step of the simulation; bandY is the band's height (uv), or off the screen */
    step(dt: number, time: number, bandY: number, bandFade: number) {
      if (!velocity || !ink || !pressure || !divergence || !curl) return;
      let u = bind(P.curl, velocity.read);
      tex(u.uVelocity, velocity.read);
      draw(curl);

      u = bind(P.forces, velocity.read);
      tex(u.uVelocity, velocity.read);
      tex(u.uCurl, curl);
      tex(u.uInk, ink.read);
      gl.uniform1f(u.uCurlStrength, CURL);
      gl.uniform1f(u.uChurn, CHURN);
      gl.uniform1f(u.uGravity, GRAVITY);
      gl.uniform1f(u.uTime, time);
      gl.uniform1f(u.uDt, dt);
      gl.uniform1f(u.uAspect, aspect);
      draw(velocity.write);
      velocity.swap();

      u = bind(P.divergence, velocity.read);
      tex(u.uVelocity, velocity.read);
      draw(divergence);

      u = bind(P.scale, pressure.read);
      tex(u.uTarget, pressure.read);
      gl.uniform1f(u.uValue, 0.8);
      draw(pressure.write);
      pressure.swap();

      u = bind(P.pressure, pressure.read);
      tex(u.uDivergence, divergence);
      const slot = unit;
      for (let i = 0; i < PRESSURE_ITERATIONS; i += 1) {
        unit = slot;
        tex(u.uPressure, pressure.read);
        draw(pressure.write);
        pressure.swap();
      }

      u = bind(P.gradient, velocity.read);
      tex(u.uPressure, pressure.read);
      tex(u.uVelocity, velocity.read);
      draw(velocity.write);
      velocity.swap();

      u = bind(P.advectVelocity, velocity.read);
      tex(u.uVelocity, velocity.read);
      gl.uniform1f(u.uAspect, aspect);
      gl.uniform1f(u.uDt, dt);
      gl.uniform1f(u.uDissipation, VELOCITY_DISSIPATION);
      draw(velocity.write);
      velocity.swap();

      u = bind(P.advectInk, ink.read);
      tex(u.uVelocity, velocity.read);
      tex(u.uInk, ink.read);
      gl.uniform1f(u.uAspect, aspect);
      gl.uniform1f(u.uDt, dt);
      gl.uniform1f(u.uDissipation, INK_DISSIPATION);
      gl.uniform1f(u.uBandY, bandY);
      gl.uniform1f(u.uBandFade, bandFade);
      draw(ink.write);
      ink.swap();
    },

    /** draws the ink to the screen; given the page's colour, as its negative
     *  against it, to be differenced with the page */
    render(time: number, ground: readonly number[] | null) {
      if (!ink) return;
      const u = bind(P.display, ink.read);
      tex(u.uInk, ink.read);
      gl.uniform1f(u.uAspect, aspect);
      gl.uniform1f(u.uTime, time);
      gl.uniform1f(u.uRelief, RELIEF);
      gl.uniform1f(u.uGloss, GLOSS);
      gl.uniform1f(u.uInvert, ground ? 1 : 0);
      gl.uniform3f(u.uGround, ground?.[0] ?? 0, ground?.[1] ?? 0, ground?.[2] ?? 0);
      draw(null);
    },

    /** empties every field and the screen */
    clear() {
      for (const t of [velocity?.read, velocity?.write, ink?.read, ink?.write, pressure?.read, pressure?.write]) {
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
 * The global background's one moving thing. Mounted once for the whole page,
 * fixed behind every section (over them, in negative, on the ivory ground),
 * never in the way of a click or a scroll. Only
 * runs with a mouse or trackpad and without reduced motion; otherwise the
 * background is simply left still.
 */
export function FluidCursor() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const parent = host.current;
    if (!parent) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // a fresh canvas for every mount: once a WebGL context has been let go
    // (dispose, below), the same element can never have a working one again
    const el = document.createElement("canvas");
    el.className = "fluid-layer";
    el.setAttribute("aria-hidden", "true");
    Object.assign(el.style, LAYER_STYLE);
    parent.appendChild(el);

    const fit = () => {
      // a fraction of the screen's pixels: the ink is soft-edged anyway
      const scale = Math.max(1, Math.min(window.devicePixelRatio || 1, 2) * 0.65);
      el.width = Math.round(window.innerWidth * scale);
      el.height = Math.round(window.innerHeight * scale);
    };
    fit();
    const fluid = createFluid(el);
    if (!fluid || !fluid.resize()) {
      fluid?.dispose();
      el.remove();
      return;
    }
    // the canvas stays transparent until there is ink, so it can be shown from the start
    const setLive = (live: boolean) => {
      el.style.opacity = live ? "1" : "0";
      el.toggleAttribute("data-live", live);
    };
    setLive(true);
    // between strokes the empty canvas is hidden: on the ivory ground it is
    // blended with the page, and that costs a little on every scroll
    const show = (on: boolean) => {
      el.style.visibility = on ? "" : "hidden";
    };
    show(false);

    /* the pointer, in uv (0..1, y up), and where it is on the screen */
    const pointer = { x: 0.5, y: 0.5, px: 0.5, py: 0.5, moved: false, cx: -1, cy: -1 };
    let lastMoveAt = -Infinity;
    let lastPourAt = -Infinity;
    let frame = 0;
    let last = 0;
    let time = 0;
    let dead = false;
    const seed = Math.random() * 100;

    /* the band: whether the pointer is on a row, how far the band has
       unrolled (0 … 1), the height it was poured at last frame (-1: not
       yet) and how fast the pointer is moving up or down */
    const band = { on: false, spread: 0, y: -1, vy: 0 };
    const onRow = (target: EventTarget | null) => target instanceof Element && target.closest(BAND_AT) !== null;

    const aspect = () => el.width / Math.max(1, el.height);

    // on the ivory ground the ink is drawn against the page's own colour
    // (globals.css differences it with the page); read again on a theme switch
    let ground: number[] | null = null;
    let light = false;
    const readGround = () => {
      const rgb = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g)?.map(Number) ?? [];
      return rgb.length >= 3 && rgb[3] !== 0 ? rgb.slice(0, 3).map((v) => v / 255) : [1, 1, 1];
    };

    const stop = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      fluid.clear();
      show(false);
    };

    const step = (now: number) => {
      frame = 0;
      if (dead) return;
      const dt = Math.min(1 / 30, Math.max(1 / 240, (now - last) / 1000));
      last = now;
      time += dt;
      const { x, y } = pointer;

      if (pointer.moved) {
        // the pointer's own velocity, in screen heights a second
        let vx = ((x - pointer.px) * aspect()) / dt;
        let vy = (y - pointer.py) / dt;
        const speed = Math.hypot(vx, vy);
        if (speed > MAX_SPEED) {
          vx *= MAX_SPEED / speed;
          vy *= MAX_SPEED / speed;
        }
        // turned a little at random, so no two strokes pour alike
        const turn = (Math.random() - 0.5) * 0.5;
        const fx = (vx * Math.cos(turn) - vy * Math.sin(turn)) * FORCE;
        const fy = (vx * Math.sin(turn) + vy * Math.cos(turn)) * FORCE;
        const a: Vec = [pointer.px, pointer.py];
        const b: Vec = [x, y];
        fluid.push({ a, b, radius: FORCE_RADIUS * (0.85 + Math.random() * 0.3) }, fx, fy, DRAG);
        // while the band is out, it is the ink; the pointer only stirs it
        const own = 1 - band.spread;
        if (own > 0) fluid.pour({ a, b, radius: INK_RADIUS * (0.85 + Math.random() * 0.35) }, INK_AMOUNT * own);
        // now and then a small kick to the side near the head: the trail frays into tendrils
        if (Math.random() < Math.min(0.35, speed * 0.2)) {
          const angle = Math.random() * Math.PI * 2;
          const kick = 0.1 + Math.min(speed, MAX_SPEED) * 0.12;
          const ox = x + ((Math.random() - 0.5) * 0.05) / aspect();
          const oy = y + (Math.random() - 0.5) * 0.05;
          const at: Vec = [ox, oy];
          fluid.push({ a: at, b: at, radius: FORCE_RADIUS * 0.5 }, Math.cos(angle) * kick, Math.sin(angle) * kick, KICK);
        }
        pointer.px = x;
        pointer.py = y;
        pointer.moved = false;
        lastPourAt = now;
      } else if (now - lastMoveAt < IDLE_MS) {
        // at rest: the drop keeps oozing, breathing and wandering
        const angle = time * 1.3 + Math.sin(time * 0.7 + seed) * 2.2 + Math.sin(time * 2.3) * 0.8;
        const k = (0.25 + 0.15 * Math.sin(time * 3.1 + seed)) * dt;
        const at: Vec = [x, y];
        fluid.push({ a: at, b: at, radius: FORCE_RADIUS * 0.8 }, Math.cos(angle) * k, Math.sin(angle) * k, KICK);
        if (band.spread === 0) fluid.pour({ a: at, b: at, radius: INK_RADIUS * 0.9 }, 0.025);
        lastPourAt = now;
      }

      // on a project row the stroke unrolls into a band across the whole
      // width and rides up and down with the pointer; off the rows it rolls
      // back up, quicker, and what it poured is left to fade
      const rate = (dt * 1000) / BAND_SPREAD_MS;
      band.spread = band.on ? Math.min(1, band.spread + rate) : Math.max(0, band.spread - rate * 2);
      if (band.spread > 0) {
        const open = 1 - (1 - band.spread) ** 3;
        const from = band.y < 0 ? y : band.y;
        const lo = Math.min(from, y);
        const hi = Math.max(from, y);
        const strip: Splat = {
          a: [x - open * (x + 0.04), lo],
          b: [x + open * (1.04 - x), hi],
          radius: BAND_THICKNESS,
          band: true,
          time,
        };
        // the same ink to the area however far the band moved this frame
        const thick = 2 * Math.sqrt(BAND_THICKNESS);
        fluid.pour(strip, BAND_INK * dt * 60 * (thick / (thick + hi - lo)), BAND_STREAK);

        // carried along with the pointer when it moves up or down
        band.vy += ((y - from) / dt - band.vy) * Math.min(1, dt * 12);
        if (Math.abs(band.vy) > 0.03) {
          const vy = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, band.vy));
          fluid.push({ ...strip, radius: BAND_THICKNESS * 1.6 }, 0, vy * BAND_FOLLOW, LIFT);
        }

        // drips fall off its underside; now and then a plume rises from the top
        for (let due = BAND_DRIPS * dt * open; Math.random() < due; due -= 1) {
          const rise = Math.random() < 0.28;
          const dx = strip.a[0] + Math.random() * (strip.b[0] - strip.a[0]);
          const dy = (rise ? hi : lo) + (rise ? 1 : -1) * Math.sqrt(BAND_THICKNESS) * 0.7;
          const kick = (0.22 + Math.random() * 0.4) * (rise ? 0.7 : 1);
          const at: Vec = [dx, dy];
          fluid.push({ a: at, b: at, radius: FORCE_RADIUS * 0.28 }, (Math.random() - 0.5) * 0.08, rise ? kick : -kick, KICK);
        }
        band.y = y;
        lastPourAt = now;
      } else {
        band.y = -1;
        band.vy = 0;
      }
      fluid.step(dt, time, band.spread > 0 ? y : -10, band.on ? BAND_FADE : BAND_FADE * 0.5);
      const nowLight = !document.documentElement.classList.contains("dark");
      if (nowLight && (!light || !ground)) ground = readGround();
      light = nowLight;
      fluid.render(time, light ? ground : null);

      if (now - lastPourAt < TAIL_MS) frame = requestAnimationFrame(step);
      else stop();
    };

    const wake = () => {
      if (frame || dead) return;
      show(true);
      last = performance.now();
      frame = requestAnimationFrame(step);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const now = performance.now();
      const x = event.clientX / window.innerWidth;
      const y = 1 - event.clientY / window.innerHeight;
      // coming back after a pause: start a new stroke where the pointer is
      if (now - lastMoveAt > 250) {
        pointer.px = x;
        pointer.py = y;
      }
      pointer.x = x;
      pointer.y = y;
      pointer.cx = event.clientX;
      pointer.cy = event.clientY;
      pointer.moved = true;
      lastMoveAt = now;
      band.on = onRow(event.target);
      wake();
    };
    // leaving the window: stop pouring, let what is there fade
    const onLeave = () => {
      lastMoveAt = -Infinity;
      pointer.moved = false;
      pointer.cx = -1;
      band.on = false;
    };
    // scrolling moves the rows under a still pointer: look again, once a frame
    let probe = 0;
    const onScroll = () => {
      if (probe || pointer.cx < 0) return;
      probe = requestAnimationFrame(() => {
        probe = 0;
        const on = onRow(document.elementFromPoint(pointer.cx, pointer.cy));
        if (on === band.on) return;
        band.on = on;
        if (on) wake();
      });
    };
    const onResize = () => {
      fit();
      fluid.resize();
      if (!frame) fluid.clear();
    };
    const onLost = (event: Event) => {
      event.preventDefault();
      dead = true;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      setLive(false);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("webglcontextlost", onLost);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      if (probe) cancelAnimationFrame(probe);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
      el.removeEventListener("webglcontextlost", onLost);
      fluid.dispose();
      el.remove();
    };
  }, []);

  // the canvas itself is made by the effect; this only marks where it goes
  return <div ref={host} style={{ display: "contents" }} />;
}

/* inline as well as in the stylesheet: whatever happens to the CSS, the
   layer stays fixed and out of the layout. Which side of the page it lies on
   (behind it, or over it on the ivory ground) is the stylesheet's call. */
const LAYER_STYLE: Partial<CSSStyleDeclaration> = {
  position: "fixed",
  inset: "0",
  width: "100vw",
  height: "100vh",
  pointerEvents: "none",
  opacity: "0",
  transition: "opacity 1400ms cubic-bezier(0.2, 0, 0, 1)",
};
