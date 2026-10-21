// Pure functions: turn raw captures into labelled findings. No I/O here (testable via selftest.mjs).

// ---------- Easing catalogue (GSAP names + CSS keywords) ----------
const bez = (x1, y1, x2, y2) => (x) => {
  // solve bezier x(t)=x by bisection, return y(t)
  let lo = 0, hi = 1, t = x;
  for (let i = 0; i < 40; i++) {
    t = (lo + hi) / 2;
    const xt = 3 * (1 - t) ** 2 * t * x1 + 3 * (1 - t) * t ** 2 * x2 + t ** 3;
    if (xt < x) lo = t; else hi = t;
  }
  return 3 * (1 - t) ** 2 * t * y1 + 3 * (1 - t) * t ** 2 * y2 + t ** 3;
};
const pin = (p) => (x) => x ** p, pout = (p) => (x) => 1 - (1 - x) ** p;
const pio = (p) => (x) => (x < 0.5 ? (2 * x) ** p / 2 : 1 - (2 * (1 - x)) ** p / 2);
export const EASINGS = {
  linear: { f: (x) => x, css: 'linear' },
  'power1.out (quad)': { f: pout(2), css: 'cubic-bezier(0.5, 1, 0.89, 1)' },
  'power2.out (cubic)': { f: pout(3), css: 'cubic-bezier(0.33, 1, 0.68, 1)' },
  'power3.out (quart)': { f: pout(4), css: 'cubic-bezier(0.25, 1, 0.5, 1)' },
  'power4.out (quint)': { f: pout(5), css: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  'expo.out': { f: (x) => (x === 1 ? 1 : 1 - 2 ** (-10 * x)), css: 'cubic-bezier(0.16, 1, 0.3, 1)' },
  'circ.out': { f: (x) => Math.sqrt(1 - (x - 1) ** 2), css: 'cubic-bezier(0, 0.55, 0.45, 1)' },
  'sine.out': { f: (x) => Math.sin((x * Math.PI) / 2), css: 'cubic-bezier(0.61, 1, 0.88, 1)' },
  'back.out(1.7)': { f: (x) => 1 + 2.70158 * (x - 1) ** 3 + 1.70158 * (x - 1) ** 2, css: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
  'power1.in': { f: pin(2), css: 'cubic-bezier(0.11, 0, 0.5, 0)' },
  'power2.in': { f: pin(3), css: 'cubic-bezier(0.32, 0, 0.67, 0)' },
  'expo.in': { f: (x) => (x === 0 ? 0 : 2 ** (10 * x - 10)), css: 'cubic-bezier(0.7, 0, 0.84, 0)' },
  'power1.inOut': { f: pio(2), css: 'cubic-bezier(0.45, 0, 0.55, 1)' },
  'power2.inOut': { f: pio(3), css: 'cubic-bezier(0.65, 0, 0.35, 1)' },
  'power3.inOut': { f: pio(4), css: 'cubic-bezier(0.76, 0, 0.24, 1)' },
  'expo.inOut': { f: (x) => (x === 0 ? 0 : x === 1 ? 1 : x < 0.5 ? 2 ** (20 * x - 10) / 2 : (2 - 2 ** (-20 * x + 10)) / 2), css: 'cubic-bezier(0.87, 0, 0.13, 1)' },
  'css ease': { f: bez(0.25, 0.1, 0.25, 1), css: 'ease' },
  'css ease-out': { f: bez(0, 0, 0.58, 1), css: 'ease-out' },
  'css ease-in-out': { f: bez(0.42, 0, 0.58, 1), css: 'ease-in-out' },
};

/** Fit normalised progress samples [[x,y]...] (x,y in 0..1) against the catalogue. */
export function fitEasing(points) {
  const res = Object.entries(EASINGS).map(([name, e]) => {
    const err = Math.sqrt(points.reduce((s, [x, y]) => s + (e.f(x) - y) ** 2, 0) / points.length);
    return { name, css: e.css, rmse: +err.toFixed(4) };
  }).sort((a, b) => a.rmse - b.rmse);
  return { best: res[0], runnerUp: res[1], confident: res[0].rmse < 0.04 && res[1].rmse - res[0].rmse > 0.004 };
}

// ---------- Frame timing ----------
export function frameStats(times) {
  const d = [];
  for (let i = 1; i < times.length; i++) d.push(times[i] - times[i - 1]);
  if (d.length < 10) return null;
  const s = [...d].sort((a, b) => a - b), q = (p) => +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(1);
  const base = q(0.5); // refresh interval estimate (headless often 16.7)
  // jank = visible stutter regardless of display rate: frame interval > 25 ms (1.5 × a 60 Hz frame)
  return { frames: d.length, p50: base, p95: q(0.95), p99: q(0.99), max: +s[s.length - 1].toFixed(1), fpsMedian: +(1000 / base).toFixed(1), jankRatio: +(d.filter((x) => x > 25).length / d.length).toFixed(3), droppedVsRefresh: +(d.filter((x) => x > base * 1.5).length / d.length).toFixed(3), over50ms: d.filter((x) => x > 50).length };
}

// ---------- Scroll smoothing (Lenis/Locomotive/ScrollSmoother style lerp) ----------
// After the last wheel event of a burst, a lerp scroller approaches its target as rem(n+1) = rem(n)*(1-lerp).
export function scrollSmoothing(samples, wheel) {
  if (!samples || samples.t.length < 20 || !wheel.length) return null;
  const { t, sy } = samples, lerps = [], settles = [], lags = [];
  // bursts = wheel events separated by > 300ms gaps
  const bursts = []; let cur = null;
  for (const [wt] of wheel) { if (!cur || wt - cur.end > 300) bursts.push((cur = { start: wt, end: wt })); else cur.end = wt; }
  for (const b of bursts) {
    const i0 = t.findIndex((x) => x >= b.end); if (i0 < 0) continue;
    let iEnd = i0; while (iEnd + 1 < t.length && t[iEnd + 1] - b.end < 2500 && !bursts.some((o) => o.start > b.end && o.start <= t[iEnd + 1])) iEnd++;
    const final = sy[iEnd];
    const moving = sy.slice(i0, iEnd + 1).map((y) => final - y);
    if (Math.abs(moving[0]) < 8) { settles.push(0); continue; } // no motion after input: native/instant scroll
    // Exponential approach: velocity decays as exp(-λ·t). Fit log(speed) against *time* (not frame index),
    // so dropped/variable frames do not bias λ, and no knowledge of the final target (which the next burst
    // may cut off) is needed. Only steps ≥ 3 px: scrollY is snapped to device pixels.
    const xs = [], ys = [];
    for (let i = i0; i < iEnd && xs.length < 120; i++) {
      const dlt = Math.abs(sy[i + 1] - sy[i]), dt = t[i + 1] - t[i];
      if (dlt >= 3 && dt > 0) { xs.push((t[i] + t[i + 1]) / 2); ys.push(Math.log(dlt / dt)); } else if (xs.length) break;
    }
    if (xs.length >= 6) {
      const mx = xs.reduce((s, x) => s + x, 0) / xs.length, my = ys.reduce((s, y) => s + y, 0) / ys.length;
      const slope = xs.reduce((s, x, j) => s + (x - mx) * (ys[j] - my), 0) / xs.reduce((s, x) => s + (x - mx) ** 2, 0);
      if (slope < 0) lerps.push(-slope); // λ per ms
    }
    // settled = 5 consecutive frames moving < 0.5 px
    let still = 0, settledAt = null;
    for (let i = i0; i < iEnd; i++) { if (Math.abs(sy[i + 1] - sy[i]) < 0.5) { if (++still >= 5) { settledAt = t[i - 4]; break; } } else still = 0; }
    settles.push((settledAt ?? t[iEnd]) - b.end);
    // lag at end of input: distance still to travel / burst distance
    const s0 = sy[Math.max(0, t.findIndex((x) => x >= b.start) - 1)];
    if (final !== s0) lags.push(Math.abs(moving[0] / (final - s0)));
  }
  const med = (a) => (a.length ? [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] : null);
  const settle = med(settles), lambda = med(lerps.filter((x) => x > 0 && x < 1)); // per ms
  const dts = t.slice(1).map((x, i) => x - t[i]), frameMs = med(dts);
  // Frame-rate independent forms. Lenis applies 1-exp(-lerp·60·dt) per frame, so lenisLerp = λ[1/s] / 60.
  const halfLife = lambda ? Math.log(2) / lambda : null;
  const perFrame = lambda ? 1 - Math.exp(-lambda * frameMs) : null;
  const lerp60 = lambda ? 1 - Math.exp(-lambda * (1000 / 60)) : null;
  const lenisLerp = lambda ? (lambda * 1000) / 60 : null;
  return {
    bursts: bursts.length, settleMs: settle && Math.round(settle), frameMs: frameMs && +frameMs.toFixed(2),
    halfLifeMs: halfLife && Math.round(halfLife), lerpPerFrame: perFrame && +perFrame.toFixed(3), lerpAt60Hz: lerp60 && +lerp60.toFixed(3),
    lenisLerpOption: lenisLerp && +lenisLerp.toFixed(3),
    remainingAtInputEnd: med(lags) && +med(lags).toFixed(2),
    verdict: !settle || settle < 60 ? 'native/instant (no JS inertia measured)' : lambda ? `JS smooth scroll, exponential approach: half-life ≈ ${Math.round(halfLife)} ms (Lenis option lerp ≈ ${lenisLerp.toFixed(3)}; per-frame factor ${perFrame.toFixed(3)} at measured ${(1000 / frameMs).toFixed(0)} Hz)` : `JS smooth scroll, settles in ~${Math.round(settle)}ms (non-exponential: duration/easing based, e.g. Lenis {duration, easing})`,
  };
}

// ---------- Element motion analysis ----------
const parseTf = (s) => {
  if (!s || s === 'none') return { tx: 0, ty: 0, sc: 1, rot: 0 };
  const m = s.match(/matrix(3d)?\(([^)]+)\)/); if (!m) return { tx: 0, ty: 0, sc: 1, rot: 0 };
  const v = m[2].split(',').map(Number);
  if (m[1]) return { tx: v[12], ty: v[13], sc: Math.hypot(v[0], v[1], v[2]), rot: Math.atan2(v[1], v[0]) * 57.3 };
  return { tx: v[4], ty: v[5], sc: Math.hypot(v[0], v[1]), rot: Math.atan2(v[1], v[0]) * 57.3 };
};

/** Expand one element's delta-encoded samples to a dense per-frame series of value arrays. */
function dense(samples, id) {
  const d = samples.el[id], N = samples.t.length; if (!d || !d.length) return null;
  const ser = new Array(N); let k = 0, cur = d[0].slice(1);
  for (let i = 0; i < N; i++) { while (k < d.length && d[k][0] <= i) { cur = d[k].slice(1); k++; } ser[i] = cur; }
  return ser;
}

/**
 * Virtual scroll (document does not scroll): pick the element that moves up most consistently in
 * response to wheel-down input and use its displacement as a stand-in for scrollY.
 */
export function virtualScrollProxy(samples, targets) {
  let best = null;
  for (const tg of targets) {
    if (tg.position === 'fixed') continue;
    const ser = dense(samples, tg.id); if (!ser) continue;
    let up = 0, down = 0;
    for (let i = 1; i < ser.length; i++) { const d = ser[i][0] - ser[i - 1][0]; if (d < -0.5) up++; else if (d > 0.5) down++; }
    const travel = ser[0][0] - Math.min(...ser.map((v) => v[0]));
    const score = up - 3 * down;
    if (travel > 200 && (!best || score > best.score)) best = { score, tg, ser };
  }
  if (!best) return null;
  const y0 = best.ser[0][0];
  return { target: best.tg.desc, sy: best.ser.map((v) => y0 - v[0]) };
}

/**
 * Reconstruct per-element frame series from delta-encoded samples and classify motion.
 * Returns findings with evidence labels (MEASURED / INFERRED).
 */
export function analyzeMotion(samples, targets, vh, wheel = [], { virtual = false } = {}) {
  const findings = [];
  if (!samples) return findings;
  const { t, sy } = samples, N = t.length;
  const wheelAt = (a, b) => wheel.some(([wt]) => wt >= a - 50 && wt <= b);
  for (const tg of targets) {
    if (!samples.el[tg.id] || samples.el[tg.id].length < 2) continue;
    const ser = dense(samples, tg.id);
    const top = ser.map((v) => v[0]), op = ser.map((v) => v[4]), tf = ser.map((v) => parseTf(v[5]));
    const inView = (i) => top[i] < vh && top[i] + ser[i][3] > 0;

    // 1a) Pin: element stays put in the viewport while the page scrolls. Fixed elements and, on native
    // scroll, children of fixed UI (headers, cursors) are excluded; virtual scrollers live in fixed containers.
    let isParallax = false;
    const chrome = tg.position === 'fixed' || (tg.inFixed && !virtual);
    if (!chrome) {
      let run = 0, best = 0;
      for (let i = 1; i < N; i++) {
        const ds = sy[i] - sy[i - 1];
        if (Math.abs(ds) < 0.5) continue;
        if (inView(i) && Math.abs(top[i] - top[i - 1]) < 1) { run += Math.abs(ds); best = Math.max(best, run); } else run = 0;
      }
      if (best > vh * 0.3) findings.push({
        kind: 'pin', target: tg.desc, label: tg.sticky || tg.pinSpacer ? 'CONFIRMED' : 'MEASURED',
        mechanism: tg.sticky ? 'CSS position:sticky (self or ancestor)' : tg.pinSpacer ? 'GSAP ScrollTrigger pin (.pin-spacer ancestor)' : 'JS pin (transform/fixed toggling)',
        pinnedScrollPx: Math.round(best), pinnedViewports: +(best / vh).toFixed(2),
      });
    }
    // 1b) Parallax: median ratio of element movement to page scroll while visible (native scroll only)
    const ratios = [];
    for (let i = 1; i < N; i++) { const ds = sy[i] - sy[i - 1]; const dt = top[i] - top[i - 1]; if (Math.abs(ds) > 2 && inView(i) && Math.abs(dt) > 0.5) ratios.push(dt / ds); }
    if (ratios.length > 15 && !chrome) {
      const r = [...ratios].sort((a, b) => a - b)[Math.floor(ratios.length / 2)];
      if (Math.abs(r + 1) > 0.06) {
        isParallax = true;
        findings.push({ kind: 'parallax', target: tg.desc, label: 'MEASURED', speedFactor: +(-r).toFixed(2), note: -r < 1 ? 'moves slower than scroll (depth/background)' : 'moves faster than scroll (foreground)' });
      }
    }

    // 2) Discrete transitions in opacity / translate / scale / clip-path
    const channels = [
      ['opacity', op, 0.15],
      ['translateY', tf.map((x) => x.ty), 12],
      ['translateX', tf.map((x) => x.tx), 12],
      ['scale', tf.map((x) => x.sc), 0.04],
      ['rotate', tf.map((x) => x.rot), 3],
      ['clipPath', ser.map((v) => (v[6] === 'none' ? 0 : v[6])), null],
      ['filter', ser.map((v) => (v[7] === 'none' ? 0 : v[7])), null],
    ];
    for (const [name, arr, minDelta] of channels) {
      if (minDelta === null) { // string channel: only report that it changes
        const uniq = new Set(arr.map(String)); if (uniq.size > 3) findings.push({ kind: 'channel-animated', target: tg.desc, channel: name, label: 'MEASURED', distinctValues: uniq.size, example: [...uniq].slice(-1)[0].toString().slice(0, 90) });
        continue;
      }
      // segment into motion runs: consecutive frames where value changes
      let i = 1;
      while (i < N) {
        if (Math.abs(arr[i] - arr[i - 1]) < 1e-6) { i++; continue; }
        let j = i; let still = 0;
        while (j + 1 < N && still < 6) { j++; if (Math.abs(arr[j] - arr[j - 1]) < 1e-6) still++; else still = 0; }
        const a = i - 1, b = j - still; // [a,b] motion run
        const delta = arr[b] - arr[a];
        if (Math.abs(delta) >= minDelta && b - a >= 4 && !(isParallax && name === 'translateY')) {
          const dur = t[b] - t[a];
          // Driver: a scrubbed property tracks scroll progress; a triggered one runs on its own clock.
          // Compare normalised property progress with normalised scroll progress over the run.
          const ds = sy[b] - sy[a];
          let maxGap = 1, stalls = 0;
          if (Math.abs(ds) > 2) {
            maxGap = 0;
            for (let x = a; x <= b; x++) maxGap = Math.max(maxGap, Math.abs((arr[x] - arr[a]) / delta - (sy[x] - sy[a]) / ds));
          }
          // property keeps changing while scroll is still → clock-driven
          for (let x = a + 1; x <= b; x++) if (Math.abs(sy[x] - sy[x - 1]) < 0.5 && Math.abs(arr[x] - arr[x - 1]) > 1e-6) stalls++;
          const scrubbed = maxGap < 0.15 && stalls < (b - a) * 0.2;
          const pts = []; for (let x = a; x <= b; x++) pts.push([(t[x] - t[a]) / (dur || 1), (arr[x] - arr[a]) / (delta || 1)]);
          const fit = scrubbed ? null : fitEasing(pts);
          findings.push({
            kind: 'transition', target: tg.desc, channel: name, from: +(+arr[a]).toFixed(3), to: +(+arr[b]).toFixed(3), durationMs: Math.round(dur), startMs: Math.round(t[a]),
            scrollPx: Math.round(ds), viewportPosAtStart: +(top[a] / vh).toFixed(2),
            driver: scrubbed ? 'scroll-scrubbed' : 'time-based (triggered)', inputDuring: wheelAt(t[a], t[b]),
            label: 'MEASURED', easing: fit ? { best: fit.best.name, css: fit.best.css, rmse: fit.best.rmse, alt: fit.runnerUp.name, confident: fit.confident } : null,
            samples: b - a + 1,
          });
        }
        i = j + 1;
      }
    }
  }
  return findings;
}

/** Find stagger: time-based transitions of the same channel whose start times form a regular sequence. */
export function detectStagger(findings) {
  // A cascade = time-based transitions on one channel, similar duration, starts chained ≤ 300 ms apart.
  const out = [];
  const tr = findings.filter((f) => f.kind === 'transition' && f.driver.startsWith('time'));
  const byChannel = {};
  for (const f of tr) (byChannel[f.channel] ||= []).push(f);
  for (const [channel, list] of Object.entries(byChannel)) {
    list.sort((a, b) => a.startMs - b.startMs);
    let cur = [];
    const flush = () => {
      const targets = new Set(cur.map((f) => f.target));
      if (targets.size >= 3) {
        const gaps = []; for (let i = 1; i < cur.length; i++) gaps.push(cur[i].startMs - cur[i - 1].startMs);
        const med = [...gaps].sort((a, b) => a - b)[Math.floor(gaps.length / 2)];
        out.push({ kind: 'stagger', channel, label: 'MEASURED', elements: targets.size, intervalMs: Math.round(med), durationMs: Math.round(cur[0].durationMs), totalMs: Math.round(cur.at(-1).startMs + cur.at(-1).durationMs - cur[0].startMs), pattern: med < 12 ? 'simultaneous (≤ 1 frame apart)' : 'staggered', examples: [...targets].slice(0, 3) });
      }
      cur = [];
    };
    for (const f of list) {
      const prev = cur.at(-1);
      if (prev && (f.startMs - prev.startMs > 300 || Math.abs(f.durationMs - cur[0].durationMs) > cur[0].durationMs * 0.25)) flush();
      cur.push(f);
    }
    flush();
  }
  return out.sort((a, b) => b.elements - a.elements).slice(0, 12);
}

// ---------- Bundle signatures (INFERRED: string presence in shipped JS) ----------
export const SIGNATURES = [
  ['GSAP core', /Missing plugin\? gsap\.registerPlugin|GreenSock|gsapVersions/],
  ['GSAP ScrollTrigger', /ScrollTrigger/],
  ['GSAP SplitText', /SplitText/],
  ['GSAP ScrollSmoother', /ScrollSmoother/],
  ['GSAP Flip', /\bFlip\.getState|"Flip"/],
  ['Lenis', /lenis-smooth|lenisVersion|lenis-stopped/],
  ['Locomotive Scroll', /has-scroll-smooth|locomotive-scroll|data-scroll-speed/],
  ['three.js', /WebGLRenderer|THREE\.WebGLRenderer|__THREE__/],
  ['three.js postprocessing (EffectComposer)', /EffectComposer|UnrealBloomPass|RenderPass/],
  ['pmndrs postprocessing', /BloomEffect|EffectPass|ChromaticAberrationEffect/],
  ['React Three Fiber', /@react-three\/fiber|useFrame|r3f/],
  ['OGL', /\bogl\b|new Renderer\(\{[^}]*dpr/],
  ['PixiJS', /PixiJS|pixi\.js|PIXI\./],
  ['Babylon.js', /BABYLON|babylonjs/],
  ['Theatre.js', /@theatre\/core|theatre-project/],
  ['Rive', /@rive-app|rive\.wasm/],
  ['Lottie', /bodymovin|lottie-web|"assets":\s*\[.*"layers"/],
  ['Spline', /@splinetool|splinecode/],
  ['Barba.js', /barba|data-barba/],
  ['Swup', /swup/i],
  ['Highway', /\bHighway\b/],
  ['Framer Motion / motion', /framer-motion|motion\.div|useScroll\(|animate\(.*\{\s*duration/],
  ['anime.js', /anime\.js|animejs/],
  ['Matter.js', /Matter\.Engine|matter-js/],
  ['Rapier/cannon physics', /rapier|cannon-es|CANNON\./],
  ['Howler audio', /howler|Howl\(/],
  ['View Transitions API', /startViewTransition/],
  ['GLSL in JS (custom shaders)', /gl_FragColor|gl_Position|precision (high|medium)p float/],
  ['Virtual scroll lib', /virtual-scroll|VirtualScroll/],
  ['Tempus (rAF orchestration)', /tempus/i],
  ['Draco geometry decoder', /draco_decoder|DRACOLoader/],
  ['KTX2/Basis textures', /KTX2Loader|basis_transcoder/],
  ['GLTF models', /GLTFLoader|\.glb\b|\.gltf\b/],
  ['MSDF text', /msdf|MSDF/],
  ['Custom cursor', /cursor.*(lerp|follow)|mousemove.*lerp/i],
];
export function scanBundles(scripts) {
  const hits = {};
  for (const { url, body } of scripts) for (const [name, re] of SIGNATURES) if (re.test(body)) (hits[name] ||= []).push(url.split('?')[0].split('/').slice(-1)[0].slice(0, 60));
  return Object.entries(hits).map(([name, files]) => ({ name, label: 'INFERRED', evidence: 'string signature in ' + [...new Set(files)].slice(0, 3).join(', ') }));
}

// ---------- Shaders ----------
export function summarizeShaders(shaders) {
  return Object.entries(shaders).map(([k, s]) => {
    const src = s.src, name = (src.match(/#define SHADER_NAME (\S+)/) || [])[1] || null;
    const builtin = /#define (STANDARD|PHYSICAL|LAMBERT|PHONG|BASIC|MATCAP|TOON|DISTANCE|DEPTH)\b/.test(src) || /ShaderMaterial|RawShaderMaterial/.test(name || '') === false && /#define SHADER_TYPE (MeshStandardMaterial|MeshPhysicalMaterial|MeshBasicMaterial)/.test(src);
    const uniforms = [...src.matchAll(/uniform\s+\w+\s+(\w+)/g)].map((m) => m[1]).filter((u, i, a) => a.indexOf(u) === i).slice(0, 25);
    const tech = [];
    if (/snoise|simplex|cnoise|perlin|fbm/i.test(src)) tech.push('noise/fbm');
    if (/sdf|sdBox|sdSphere|raymarch/i.test(src)) tech.push('SDF/raymarch');
    if (/uMouse|u_mouse|mouse/i.test(src)) tech.push('mouse-reactive');
    if (/uTime|u_time|time/.test(src)) tech.push('time-animated');
    if (/uScroll|scroll/i.test(src)) tech.push('scroll-reactive');
    if (/texture2D|texture\(/.test(src)) tech.push('texture sampling');
    if (/fresnel/i.test(src)) tech.push('fresnel');
    if (/transmission|refract/i.test(src)) tech.push('transmission/refraction');
    if (/dither|grain|noise\(gl_FragCoord/i.test(src)) tech.push('grain/dither');
    if (/chromatic|aberration|rgbShift/i.test(src)) tech.push('chromatic aberration');
    if (/bloom|luminosity/i.test(src)) tech.push('bloom');
    return { id: k, type: s.type, name, builtin, lines: src.split('\n').length, uniforms, techniques: tech };
  });
}
