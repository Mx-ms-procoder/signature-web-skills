// Injected before any page script (Playwright addInitScript). Everything lives on window.__mf.
// Rule: never throw, never change page behaviour beyond counting/recording.
(() => {
  if (window.__mf) return;
  const mf = (window.__mf = {
    contexts: [], shaders: {}, shaderCount: 0, draws: 0, webgpu: false,
    wheel: [], longtasks: [], cls: 0, lcp: 0, frames: null, three: { renderers: [], scenes: [] },
  });
  // Every capture pass must start at the top: disable scroll restoration across re-navigations.
  try { history.scrollRestoration = 'manual'; } catch {}
  const hash = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (h >>> 0).toString(16); };
  const seen = new WeakSet();

  // --- Canvas contexts (2d / webgl / webgl2 / webgpu / bitmaprenderer) ---
  for (const C of [window.HTMLCanvasElement, window.OffscreenCanvas]) {
    if (!C) continue;
    const orig = C.prototype.getContext;
    C.prototype.getContext = function (type, attrs) {
      const ctx = orig.apply(this, arguments);
      try {
        if (ctx && !seen.has(this)) {
          seen.add(this);
          mf.contexts.push({ type, offscreen: C === window.OffscreenCanvas, attrs: attrs ? JSON.parse(JSON.stringify(attrs)) : null });
        }
      } catch {}
      return ctx;
    };
  }
  try {
    if (navigator.gpu) {
      const ra = navigator.gpu.requestAdapter.bind(navigator.gpu);
      navigator.gpu.requestAdapter = (...a) => { mf.webgpu = true; return ra(...a); };
    }
  } catch {}

  // --- WebGL: shader sources + draw-call counter ---
  const shaderType = new WeakMap();
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!C) continue;
    const p = C.prototype;
    const cs = p.createShader;
    p.createShader = function (type) { const sh = cs.call(this, type); try { shaderType.set(sh, type === 35633 ? 'vert' : 'frag'); } catch {} return sh; };
    const ss = p.shaderSource;
    p.shaderSource = function (sh, src) {
      try {
        const k = hash(src);
        if (!mf.shaders[k] && mf.shaderCount < 80) {
          mf.shaders[k] = { type: shaderType.get(sh) || '?', src: src.length > 200000 ? src.slice(0, 200000) : src };
          mf.shaderCount++;
        }
      } catch {}
      return ss.call(this, sh, src);
    };
    for (const f of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) {
      const o = p[f];
      if (o) p[f] = function () { mf.draws++; return o.apply(this, arguments); };
    }
  }

  // --- three.js devtools hook: renderer + scene objects (CONFIRMED scene graph) ---
  try {
    if (!('__THREE_DEVTOOLS__' in window)) {
      const dt = new EventTarget();
      dt.addEventListener('observe', (e) => {
        const o = e.detail;
        if (o && o.isWebGLRenderer && mf.three.renderers.length < 8) mf.three.renderers.push(o);
        else if (o && o.isScene && mf.three.scenes.length < 16) mf.three.scenes.push(o);
      });
      window.__THREE_DEVTOOLS__ = dt;
    }
  } catch {}

  // --- Input + vitals ---
  addEventListener('wheel', (e) => { if (mf.wheel.length < 20000) mf.wheel.push([performance.now(), e.deltaY]); }, { capture: true, passive: true });
  const po = (type, cb) => { try { new PerformanceObserver((l) => l.getEntries().forEach(cb)).observe({ type, buffered: true }); } catch {} };
  po('longtask', (e) => mf.longtasks.push([Math.round(e.startTime), Math.round(e.duration)]));
  po('layout-shift', (e) => { if (!e.hadRecentInput) mf.cls += e.value; });
  po('largest-contentful-paint', (e) => { mf.lcp = Math.round(e.startTime); });

  // --- Frame timing (rAF cadence + draw calls per frame) ---
  let frameGen = 0; // generation token: a stopped loop must not keep pushing into a restarted log
  mf.startFrames = () => {
    const gen = ++frameGen, frames = (mf.frames = []), draws = (mf.frameDraws = []);
    const loop = (t) => { if (gen !== frameGen) return; frames.push(t); draws.push(mf.draws); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  };
  mf.stopFrames = () => { frameGen++; const r = { t: mf.frames || [], d: mf.frameDraws || [] }; mf.frames = null; return r; };

  // --- Helpers ---
  const describe = (el) => {
    if (!el || !el.tagName) return String(el);
    let s = el.tagName.toLowerCase();
    if (el.id) s += '#' + el.id;
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 3) : [];
    if (cls.length) s += '.' + cls.join('.');
    const txt = (el.innerText || el.getAttribute('aria-label') || el.getAttribute('alt') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    return txt ? `${s} "${txt}"` : s;
  };
  mf.describe = describe;
  const visible = (el) => { const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2; };

  // --- Motion sampler: tracks selected elements every frame, delta-encoded ---
  mf.pickTargets = (max = 90) => {
    const vw = innerWidth, vh = innerHeight, picked = new Set();
    const add = (el, why) => { if (picked.size < max && el && !picked.has(el) && visible(el)) { picked.add(el); el.__mfWhy = why; } };
    document.querySelectorAll('h1,h2,h3').forEach((e) => add(e, 'heading'));
    // split-text: sample words/chars of split headings (short headings have only 2–4 words) and paragraphs
    let splitHeads = 0;
    document.querySelectorAll('h1,h2,h3,p,[class*="split"],[class*="title"]').forEach((h) => {
      if (splitHeads >= 5) return;
      const kids = [...h.querySelectorAll('span,div')].filter((k) => k.children.length === 0 && k.textContent.trim().length > 0 && k.textContent.trim().length <= 14);
      if (kids.length >= (/^H[1-3]$/.test(h.tagName) ? 2 : 5)) { splitHeads++; kids.slice(0, 10).forEach((k) => add(k, 'split-part')); }
    });
    document.querySelectorAll('img,video,canvas,picture,svg').forEach((e) => {
      const r = e.getBoundingClientRect(); if (r.width * r.height > vw * vh * 0.02) add(e, 'media');
    });
    const all = document.body ? document.body.querySelectorAll('*') : [];
    for (const e of all) {
      if (picked.size >= max) break;
      const cs = getComputedStyle(e);
      if (cs.position === 'fixed' || cs.position === 'sticky') add(e, cs.position);
      else if ((cs.transform !== 'none' && cs.transform !== 'matrix(1, 0, 0, 1, 0, 0)') || parseFloat(cs.opacity) < 0.99 || cs.clipPath !== 'none') add(e, 'pre-animated');
      else if (e.hasAttribute('data-scroll') || e.hasAttribute('data-speed') || e.hasAttribute('data-scroll-speed') || /reveal|parallax|fade|appear|animate/i.test(e.className)) add(e, 'marked');
    }
    document.querySelectorAll('section,main > *,footer').forEach((e) => add(e, 'section'));
    const list = [...picked];
    list.forEach((el, i) => el.setAttribute('data-mf-id', i));
    const ancestor = (el, test) => { for (let a = el, n = 0; a && a !== document.body && n < 8; a = a.parentElement, n++) if (test(a)) return true; return false; };
    return list.map((el, i) => ({
      id: i, why: el.__mfWhy, desc: describe(el), position: getComputedStyle(el).position,
      parent: el.parentElement ? describe(el.parentElement).split(' ')[0] : '',
      sticky: ancestor(el, (a) => getComputedStyle(a).position === 'sticky'),
      inFixed: ancestor(el.parentElement, (a) => getComputedStyle(a).position === 'fixed'),
      pinSpacer: ancestor(el, (a) => typeof a.className === 'string' && /pin-spacer/.test(a.className)),
    }));
  };
  mf.startSampling = () => {
    const els = [...document.querySelectorAll('[data-mf-id]')];
    const last = new Map();
    mf.samples = { t: [], sy: [], el: {} };
    const loop = (t) => {
      if (!mf.samples || mf.samples.stopped) return;
      const fi = mf.samples.t.length;
      mf.samples.t.push(Math.round(t * 10) / 10);
      mf.samples.sy.push(Math.round(scrollY * 10) / 10);
      for (const el of els) {
        const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
        const v = [Math.round(r.top), Math.round(r.left), Math.round(r.width), Math.round(r.height), Math.round(parseFloat(cs.opacity) * 1e4) / 1e4, cs.transform, cs.clipPath, cs.filter];
        const k = v.join('|');
        if (last.get(el) !== k) { last.set(el, k); (mf.samples.el[el.dataset.mfId] ||= []).push([fi, ...v]); }
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  };
  mf.stopSampling = () => { const s = mf.samples; if (s) s.stopped = true; mf.samples = null; return s; };

  // --- Custom cursor follower probe: fixed elements whose centre tracks the pointer ---
  let fixedSeq = 0; // stable identity across probes (descriptions change when a cursor shows a label)
  // no size filter: cursor followers are often 0×0 fixed anchors whose children/pseudo-elements draw the dot
  mf.fixedRects = () => [...document.querySelectorAll('body *')].filter((e) => { const cs = getComputedStyle(e); return cs.position === 'fixed' && cs.display !== 'none'; }).slice(0, 80)
    .map((e) => { const r = e.getBoundingClientRect(); e.__mfFixedId ??= ++fixedSeq; return { id: e.__mfFixedId, desc: describe(e), cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: r.width, h: r.height, pe: getComputedStyle(e).pointerEvents, blend: getComputedStyle(e).mixBlendMode }; });

  // --- Static inventory (called after settle) ---
  mf.inventory = () => {
    const out = {};
    const html = document.documentElement;
    out.page = { title: document.title, lang: html.lang || null, vw: innerWidth, vh: innerHeight, scrollHeight: html.scrollHeight, scrollWidth: html.scrollWidth, htmlClass: html.className, bodyClass: document.body.className, cursorNone: getComputedStyle(document.body).cursor === 'none' || getComputedStyle(html).cursor === 'none' };

    // Libraries via runtime globals / DOM signatures (CONFIRMED when a global or library-owned marker exists)
    const L = (out.libs = []);
    const g = window.gsap;
    const add = (name, evidence, version, label = 'CONFIRMED') => L.push({ name, version: version || null, evidence, label });
    if (g && g.version) add('GSAP', 'window.gsap', g.version);
    else if (window.gsapVersions) add('GSAP', 'window.gsapVersions', String(window.gsapVersions));
    const gGlobals = g && g.core && g.core.globals ? g.core.globals() : {};
    for (const p of ['ScrollTrigger', 'ScrollSmoother', 'SplitText', 'Flip', 'Observer', 'MotionPathPlugin', 'DrawSVGPlugin', 'MorphSVGPlugin', 'CustomEase', 'Draggable', 'InertiaPlugin', 'ScrollToPlugin'])
      if (gGlobals[p] || window[p]) add('GSAP ' + p, 'gsap.core.globals().' + p);
    if (window.lenisVersion || (window.lenis && window.lenis.version)) add('Lenis', 'window.lenisVersion', window.lenisVersion || window.lenis.version);
    else if (/\blenis\b/.test(html.className)) add('Lenis', 'html.lenis class');
    if (/has-scroll-smooth|has-scroll-init/.test(html.className) || document.querySelector('[data-scroll-container]')) add('Locomotive Scroll', 'html class / [data-scroll-container]');
    if (window.__THREE__) add('three.js', 'window.__THREE__', 'r' + window.__THREE__);
    if (window.PIXI) add('PixiJS', 'window.PIXI', window.PIXI.VERSION);
    if (window.BABYLON) add('Babylon.js', 'window.BABYLON', window.BABYLON.Engine && window.BABYLON.Engine.Version);
    if (window.barba || document.querySelector('[data-barba]')) add('Barba.js', 'window.barba / [data-barba]');
    if (window.swup || document.querySelector('#swup,[data-swup]')) add('Swup', 'window.swup / #swup');
    if (document.querySelector('[data-taxi]')) add('Taxi.js', '[data-taxi]');
    if (window.lottie || window.bodymovin || document.querySelector('lottie-player,dotlottie-player,dotlottie-wc')) add('Lottie', 'window.lottie / <lottie-player>');
    if (document.querySelector('spline-viewer')) add('Spline', '<spline-viewer>');
    if (document.querySelector('model-viewer')) add('model-viewer', '<model-viewer>');
    if (window.anime) add('anime.js', 'window.anime', window.anime.version);
    if (window.Matter) add('Matter.js', 'window.Matter');
    if (window.Howler) add('Howler', 'window.Howler');
    if (window.Splitting || document.querySelector('.splitting')) add('Splitting.js', '.splitting');
    if (window.SplitType || document.querySelector('[data-split],.split-type')) add('SplitType', 'window.SplitType');
    if (window.Webflow || html.hasAttribute('data-wf-site')) add('Webflow (IX2)', 'html[data-wf-site]');
    if (document.querySelector('[data-framer-name],[data-framer-component-type]')) add('Framer', '[data-framer-*]');
    if (mf.webgpu) add('WebGPU', 'navigator.gpu.requestAdapter called');
    // Frameworks
    const F = (out.frameworks = []);
    if (window.__NEXT_DATA__ || self.__next_f || document.getElementById('__next')) F.push('Next.js');
    if (window.__NUXT__ || window.useNuxtApp) F.push('Nuxt');
    if (document.querySelector('astro-island,[data-astro-cid],[class*="astro-"]') || [...document.scripts].some((s) => /\/_astro\//.test(s.src))) F.push('Astro');
    if (document.querySelector('[data-sveltekit-preload-data]') || window.__sveltekit_dev) F.push('SvelteKit');
    if (document.querySelector('[ng-version]')) F.push('Angular');
    if (document.querySelector('#app') && document.querySelector('#app').__vue_app__) F.push('Vue');
    if ([...document.querySelectorAll('body > *')].some((e) => Object.keys(e).some((k) => k.startsWith('__reactContainer') || k.startsWith('_reactRoot')))) F.push('React');
    if (/wp-content|wp-includes/.test(document.documentElement.innerHTML.slice(0, 200000))) F.push('WordPress');

    // GSAP introspection (CONFIRMED tween/trigger values)
    if (g && g.globalTimeline) {
      try {
        const kids = g.globalTimeline.getChildren(true, true, true).slice(0, 250);
        const skip = new Set(['ease', 'duration', 'delay', 'stagger', 'scrollTrigger', 'onComplete', 'onUpdate', 'onStart', 'repeat', 'yoyo', 'paused', 'immediateRender', 'overwrite', 'id', 'callbackScope', 'data', 'parent', 'lazy', 'runBackwards', 'startAt', 'inherit', 'defaults', 'smoothChildTiming', 'autoRemoveChildren', 'onRepeat', 'onReverseComplete']);
        out.gsapTweens = kids.map((tw) => ({
          kind: tw.getChildren ? 'timeline' : 'tween', duration: +tw.duration().toFixed(3), delay: +tw.delay().toFixed(3),
          ease: tw.vars && tw.vars.ease ? String(tw.vars.ease).slice(0, 60) : undefined,
          stagger: tw.vars && tw.vars.stagger !== undefined ? JSON.stringify(tw.vars.stagger).slice(0, 80) : undefined,
          props: tw.vars ? Object.keys(tw.vars).filter((k) => !skip.has(k)).slice(0, 10) : [],
          targets: tw.targets ? tw.targets().slice(0, 2).map(describe) : [], targetCount: tw.targets ? tw.targets().length : 0,
          repeat: tw.vars && tw.vars.repeat, scrollTrigger: !!(tw.scrollTrigger || (tw.vars && tw.vars.scrollTrigger)),
        }));
      } catch (e) { out.gsapTweens = 'error: ' + e.message; }
      const ST = gGlobals.ScrollTrigger || window.ScrollTrigger;
      if (ST && ST.getAll) {
        try {
          out.scrollTriggers = ST.getAll().slice(0, 120).map((st) => ({
            trigger: describe(st.trigger), start: Math.round(st.start), end: Math.round(st.end), startVar: String(st.vars.start ?? ''), endVar: String(st.vars.end ?? ''),
            pin: !!st.pin, scrub: st.vars.scrub ?? null, toggleActions: st.vars.toggleActions || null, snap: !!st.vars.snap, horizontal: !!st.vars.horizontal,
          }));
        } catch (e) { out.scrollTriggers = 'error: ' + e.message; }
      }
    }

    // three.js scene graph (CONFIRMED when the devtools hook fired)
    if (mf.three.renderers.length || mf.three.scenes.length) {
      const r = mf.three.renderers[0];
      try {
        out.three = {
          renderer: r ? {
            pixelRatio: r.getPixelRatio(), toneMapping: r.toneMapping, exposure: r.toneMappingExposure, colorSpace: r.outputColorSpace,
            shadows: r.shadowMap && r.shadowMap.enabled, shadowType: r.shadowMap && r.shadowMap.type, autoClear: r.autoClear,
            calls: r.info.render.calls, triangles: r.info.render.triangles, geometries: r.info.memory.geometries, textures: r.info.memory.textures,
            programs: r.info.programs ? r.info.programs.length : null, webgl2: r.capabilities && r.capabilities.isWebGL2,
          } : null,
          scenes: mf.three.scenes.slice(0, 6).map((s) => {
            const types = {}, mats = {}, uniforms = new Set(), geos = {}; let verts = 0, instances = 0, n = 0;
            const cams = [], lights = [];
            s.traverse((o) => {
              if (++n > 6000) return;
              types[o.type] = (types[o.type] || 0) + 1;
              if (o.isLight) lights.push(o.type);
              if (o.isCamera) cams.push({ type: o.type, fov: o.fov });
              if (o.isInstancedMesh) instances += o.count;
              if (o.geometry) { geos[o.geometry.type] = (geos[o.geometry.type] || 0) + 1; const pos = o.geometry.attributes && o.geometry.attributes.position; if (pos) verts += pos.count; }
              const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
              ms.forEach((m) => { mats[m.type] = (mats[m.type] || 0) + 1; if (m.uniforms) Object.keys(m.uniforms).slice(0, 30).forEach((u) => uniforms.add(u)); });
            });
            return { objects: n, types, materials: mats, customUniforms: [...uniforms].slice(0, 60), geometries: geos, vertices: verts, instances, lights, cameras: cams, fog: s.fog ? s.fog.type || 'Fog' : null, background: s.background ? (s.background.isColor ? '#' + s.background.getHexString() : 'texture') : null, environment: !!s.environment };
          }),
        };
      } catch (e) { out.three = 'error: ' + e.message; }
    }

    // GPU / canvas
    out.canvases = [...document.querySelectorAll('canvas')].map((c) => { const r = c.getBoundingClientRect(), cs = getComputedStyle(c); return { w: c.width, h: c.height, cssW: Math.round(r.width), cssH: Math.round(r.height), position: cs.position, z: cs.zIndex, pointerEvents: cs.pointerEvents, desc: describe(c.parentElement) }; });
    out.contexts = mf.contexts;
    try { const c = document.createElement('canvas').getContext('webgl'); const d = c && c.getExtension('WEBGL_debug_renderer_info'); out.gpu = d ? c.getParameter(d.UNMASKED_RENDERER_WEBGL) : null; } catch { out.gpu = null; }

    // CSS rules: motion tokens, scroll-driven animations, breakpoints, reduced-motion handling
    const css = (out.css = { sheets: 0, blockedSheets: 0, easings: {}, durations: {}, keyframes: [], breakpoints: {}, reducedMotionRules: 0, focusVisibleRules: 0, scrollTimeline: 0, viewTransition: 0, containerQueries: 0, willChange: 0, blend: 0, backdrop: 0, clipPath: 0, atProperty: 0, transitionProps: {} });
    const inc = (o, k) => { if (k) o[k] = (o[k] || 0) + 1; };
    const walk = (rules, media = '') => {
      for (const r of rules) {
        if (r.type === 1) {
          const s = r.style;
          const tf = [s.transitionTimingFunction, s.animationTimingFunction].filter(Boolean).join(',');
          tf.split(/,(?![^(]*\))/).map((x) => x.trim()).filter(Boolean).forEach((x) => inc(css.easings, x));
          [s.transitionDuration, s.animationDuration].filter(Boolean).join(',').split(',').map((x) => x.trim()).filter((x) => x && x !== '0s').forEach((x) => inc(css.durations, x));
          (s.transitionProperty || '').split(',').map((x) => x.trim()).filter((x) => x && x !== 'all' && x !== 'none').forEach((x) => inc(css.transitionProps, x));
          if (s.animationTimeline || s.getPropertyValue('view-timeline-name') || s.getPropertyValue('scroll-timeline-name')) css.scrollTimeline++;
          if (s.getPropertyValue('view-transition-name')) css.viewTransition++;
          if (s.willChange) css.willChange++;
          if (s.mixBlendMode && s.mixBlendMode !== 'normal') css.blend++;
          if (s.backdropFilter) css.backdrop++;
          if (s.clipPath) css.clipPath++;
          if (/:focus-visible/.test(r.selectorText)) css.focusVisibleRules++;
          if (/prefers-reduced-motion/.test(media)) css.reducedMotionRules++;
        } else if (r.type === 7 && css.keyframes.length < 40) css.keyframes.push({ name: r.name, steps: r.cssRules.length, text: r.cssText.slice(0, 400) });
        else if (r.type === 4) { (r.conditionText || r.media.mediaText).match(/(min|max)-width:\s*([\d.]+)(px|em|rem)/g)?.forEach((m) => inc(css.breakpoints, m.replace(/\s/g, ''))); walk(r.cssRules, r.conditionText || r.media.mediaText); }
        else if (r.cssRules && r.type !== 7) { if (r.constructor.name === 'CSSContainerRule') css.containerQueries++; if (r.constructor.name === 'CSSPropertyRule') css.atProperty++; walk(r.cssRules, media); }
        else if (r.constructor && r.constructor.name === 'CSSPropertyRule') css.atProperty++;
      }
    };
    for (const sh of document.styleSheets) { try { css.sheets++; walk(sh.cssRules); } catch { css.blockedSheets++; } }
    const top = (o, n = 12) => Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n));
    css.easings = top(css.easings); css.durations = top(css.durations); css.breakpoints = top(css.breakpoints, 16); css.transitionProps = top(css.transitionProps);

    // Running Web Animations (CSS animations/transitions + WAAPI) — CONFIRMED timing
    try {
      out.animations = document.getAnimations().slice(0, 150).map((a) => { const t = a.effect && a.effect.getTiming ? a.effect.getTiming() : {}; return { type: a.constructor.name, name: a.animationName || a.transitionProperty || a.id || '', duration: t.duration, delay: t.delay, easing: t.easing, iterations: t.iterations, timeline: a.timeline && a.timeline.constructor.name, target: a.effect && a.effect.target ? describe(a.effect.target) : null }; });
    } catch { out.animations = []; }

    // Typography + colour (visual design tokens)
    const typo = new Map(), colors = new Map(), bgs = new Map();
    const els = [...document.querySelectorAll('body *')].slice(0, 4000);
    for (const e of els) {
      const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
      const cs = getComputedStyle(e);
      if (cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)') bgs.set(cs.backgroundColor, (bgs.get(cs.backgroundColor) || 0) + Math.min(r.width * r.height, innerWidth * innerHeight));
      const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('');
      if (!own) continue;
      colors.set(cs.color, (colors.get(cs.color) || 0) + own.length);
      const key = [cs.fontFamily.split(',')[0].replace(/["']/g, ''), cs.fontSize, cs.fontWeight, cs.lineHeight, cs.letterSpacing, cs.textTransform].join(' · ');
      const t = typo.get(key) || { key, size: parseFloat(cs.fontSize), chars: 0, sample: own.slice(0, 40), tag: e.tagName.toLowerCase() };
      t.chars += own.length; typo.set(key, t);
    }
    out.typography = [...typo.values()].sort((a, b) => b.size - a.size || b.chars - a.chars).slice(0, 16);
    out.colors = { text: [...colors.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map((x) => x[0]), background: [...bgs.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map((x) => x[0]) };
    out.fonts = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family.replace(/["']/g, '')} ${f.weight} ${f.style}`).filter((v, i, a) => a.indexOf(v) === i).slice(0, 20);

    // Media + structure + a11y basics
    out.media = {
      videos: [...document.querySelectorAll('video')].slice(0, 20).map((v) => ({ autoplay: v.autoplay, muted: v.muted, loop: v.loop, playsinline: v.playsInline, poster: !!v.poster, src: (v.currentSrc || '').split('?')[0].slice(-80) })),
      images: document.images.length, imagesLazy: [...document.images].filter((i) => i.loading === 'lazy').length, imagesSrcset: [...document.images].filter((i) => i.srcset).length, imagesNoAlt: [...document.images].filter((i) => !i.hasAttribute('alt')).length,
      svgs: document.querySelectorAll('svg').length,
    };
    out.structure = { sections: document.querySelectorAll('section').length, headings: [...document.querySelectorAll('h1,h2,h3')].slice(0, 30).map((h) => h.tagName + ': ' + h.innerText.trim().replace(/\s+/g, ' ').slice(0, 60)), skipLink: !!document.querySelector('a[href^="#"]:first-child,[class*="skip"]'), landmarks: ['header', 'nav', 'main', 'footer'].filter((t) => document.querySelector(t)) };
    return out;
  };
})();
