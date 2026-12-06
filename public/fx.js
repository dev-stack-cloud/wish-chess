// Слой зрелищ поверх доски: частицы на canvas, полёты существ, реплики, сцены и атмосфера.
import { artUrl } from './art.js';

const FILES = 'abcdefgh';
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];

const PAL = {
  fire: ['#fff3bf', '#ffd43b', '#ff922b', '#f76707', '#e03131'],
  ice: ['#ffffff', '#d0ebff', '#a5d8ff', '#74c0fc'],
  magic: ['#e5dbff', '#b197fc', '#845ef7', '#f783ac'],
  poison: ['#d8f5a2', '#94d82d', '#66a80f', '#2b8a3e'],
  holy: ['#fff9db', '#ffe066', '#fff'],
  blood: ['#ff8787', '#e03131', '#a61e1e'],
  smoke: ['#dee2e6', '#adb5bd', '#868e96', '#495057'],
  dark: ['#5f3dc4', '#3b1f6e', '#212529'],
  confetti: ['#ff6b6b', '#ffd43b', '#69db7c', '#4dabf7', '#b197fc', '#f783ac'],
  water: ['#e7f5ff', '#74c0fc', '#339af0', '#1c7ed6'],
  gold: ['#fff3bf', '#ffd43b', '#fab005'],
};

export function createFX(wrap) {
  const canvas = document.createElement('canvas');
  canvas.className = 'fx-canvas';
  const layer = document.createElement('div');
  layer.className = 'fx-layer';
  const tint = document.createElement('div');
  tint.className = 'fx-tint';
  wrap.append(tint, canvas, layer);
  const ctx = canvas.getContext('2d');
  let W = 0, dpr = 1, flip = false;
  let parts = [], bolts = [], beams = [], flights = [], emitters = [], ambient = new Map();
  let running = false, last = 0;

  function resize() {
    const r = wrap.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width;
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
  }
  new ResizeObserver(resize).observe(wrap);
  resize();
  const ensure = () => { const w = wrap.getBoundingClientRect().width; if (w && Math.abs(w - W) > 0.5) resize(); return W > 0; };

  const S = () => W / 8;
  function xy(sq) {
    if (!sq || sq.length !== 2) return null;
    const x = FILES.indexOf(sq[0]), y = +sq[1] - 1;
    if (x < 0 || !(y >= 0 && y < 8)) return null;
    const col = flip ? 7 - x : x, row = flip ? y : 7 - y;
    return [(col + 0.5) * S(), (row + 0.5) * S()];
  }

  /* ───── частицы ───── */
  function add(p) {
    parts.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0, drag: 0.98, life: 0, max: 1, size: 4, grow: 0, color: '#fff', shape: 'dot', rot: 0, vr: 0, alpha: 1, glow: false }, p));
    start();
  }
  function burst(x, y, o = {}) {
    const n = o.n || 24, sp = (o.speed || 1) * S() * 0.06;
    for (let i = 0; i < n; i++) {
      const a = o.angle != null ? o.angle + rand(-o.spread || -0.4, o.spread || 0.4) : rand(0, Math.PI * 2);
      const v = sp * rand(0.3, 1.2);
      add({ x: x + rand(-2, 2), y: y + rand(-2, 2), vx: Math.cos(a) * v, vy: Math.sin(a) * v, ay: (o.gravity || 0) * S() * 0.002, max: rand(0.5, 1) * (o.life || 0.9), size: rand(0.5, 1.1) * (o.size || S() * 0.08), grow: o.grow || -0.3, color: pick(o.colors || PAL.fire), shape: o.shape || 'glow', glow: o.glow !== false, vr: rand(-6, 6), drag: o.drag || 0.95 });
    }
  }
  function ring(x, y, color = '#fff', max = 0.5) { add({ x, y, shape: 'ring', size: S() * 0.2, grow: S() * 3.2, max, color, glow: true }); }
  function emit(fn, dur) { emitters.push({ fn, end: performance.now() + dur, acc: 0 }); start(); }
  function stream(a, b, o = {}) {
    if (!a || !b) return;
    const dur = o.dur || 650;
    const t0 = performance.now();
    emit(() => {
      const t = Math.min(1, (performance.now() - t0) / (dur * 0.6));
      const hx = a[0] + (b[0] - a[0]) * t, hy = a[1] + (b[1] - a[1]) * t;
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      for (let i = 0; i < 4; i++) {
        const v = S() * rand(0.05, 0.11);
        add({ x: a[0] + (hx - a[0]) * rand(0.6, 1), y: a[1] + (hy - a[1]) * rand(0.6, 1), vx: Math.cos(ang + rand(-0.25, 0.25)) * v, vy: Math.sin(ang + rand(-0.25, 0.25)) * v, max: rand(0.3, 0.6), size: S() * rand(0.12, 0.26), grow: S() * 0.25, color: pick(o.colors || PAL.fire), shape: 'glow' });
      }
    }, dur);
  }
  function bolt(x, y, color = '#d0ebff') {
    const pts = [[x + rand(-S(), S()), -10]];
    const steps = 9;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      pts.push([x + (pts[0][0] - x) * (1 - t) + (i < steps ? rand(-S() * 0.35, S() * 0.35) : 0), -10 + (y + 10) * t]);
    }
    bolts.push({ pts, life: 0, max: 0.35, color });
    flash('rgba(220,235,255,.55)', 160);
    burst(x, y, { n: 18, colors: ['#fff', '#d0ebff', '#74c0fc'], speed: 1.4, life: 0.5 });
    start();
  }
  function beam(a, b, color = '#ff6b6b', width = 0.12, max = 0.5) {
    if (!a || !b) return;
    beams.push({ a, b, color, width, life: 0, max });
    start();
  }
  function flash(color, ms = 260) {
    const d = document.createElement('div');
    d.className = 'fx-flash';
    d.style.background = color;
    d.style.animationDuration = ms + 'ms';
    layer.appendChild(d);
    setTimeout(() => d.remove(), ms + 40);
  }
  function shake(power = 1, ms = 600) {
    wrap.style.setProperty('--shake', (power * 6).toFixed(1) + 'px');
    wrap.classList.remove('shaking');
    void wrap.offsetWidth;
    wrap.classList.add('shaking');
    clearTimeout(shake.t);
    shake.t = setTimeout(() => wrap.classList.remove('shaking'), ms);
  }
  function sprite(art, svg, cls = '') {
    const url = artUrl(art, svg);
    const img = document.createElement('img');
    img.alt = '';
    img.className = 'fx-sprite ' + cls;
    img.src = url || artUrl('spirit');
    layer.appendChild(img);
    return img;
  }
  function textPop(x, y, text, cls = '') {
    const d = document.createElement('div');
    d.className = 'fx-text ' + cls;
    d.textContent = text;
    d.style.left = x + 'px';
    d.style.top = y + 'px';
    layer.appendChild(d);
    setTimeout(() => d.remove(), 1500);
  }

  /* ───── полёт ───── */
  function fly(node, a, b, trail, opts = {}) {
    if (!a || !b) return;
    const dur = opts.dur || Math.min(1100, 420 + Math.hypot(b[0] - a[0], b[1] - a[1]) / S() * 140);
    flights.push({ node, a, b, trail, t0: performance.now(), dur, h: opts.h != null ? opts.h : S() * (0.5 + Math.hypot(b[0] - a[0], b[1] - a[1]) / S() * 0.25), scale: opts.scale || 1.25, sprite: !!opts.sprite, done: opts.done });
    start();
  }
  function trailAt(x, y, kind) {
    const T = {
      fire: () => add({ x, y, vx: rand(-0.5, 0.5), vy: rand(-0.4, 0.6), max: rand(0.35, 0.7), size: S() * rand(0.1, 0.2), grow: S() * 0.2, color: pick(PAL.fire), shape: 'glow' }),
      smoke: () => add({ x, y, vx: rand(-0.3, 0.3), vy: rand(-0.6, -0.2), max: rand(0.6, 1), size: S() * 0.12, grow: S() * 0.35, color: pick(PAL.smoke), shape: 'smoke', alpha: 0.6, glow: false }),
      sparkle: () => add({ x: x + rand(-6, 6), y: y + rand(-6, 6), max: rand(0.4, 0.8), size: S() * rand(0.06, 0.12), color: pick(PAL.magic.concat(PAL.gold)), shape: 'star', vr: rand(-4, 4) }),
      hearts: () => add({ x, y, vy: -0.6, vx: rand(-0.4, 0.4), max: 0.9, size: S() * 0.14, color: pick(['#ff6b8b', '#f06595', '#e64980']), shape: 'heart', glow: false }),
      ice: () => add({ x, y, vx: rand(-0.6, 0.6), vy: rand(-0.6, 0.6), max: 0.7, size: S() * 0.1, color: pick(PAL.ice), shape: 'flake', vr: 3 }),
      shadow: () => add({ x, y, max: 0.6, size: S() * 0.2, grow: S() * 0.2, color: pick(PAL.dark), shape: 'smoke', alpha: 0.7, glow: false }),
      stars: () => add({ x, y, vx: rand(-1, 1), vy: rand(-1, 1), max: 0.7, size: S() * 0.1, color: pick(PAL.gold), shape: 'star', vr: 5 }),
      leaves: () => add({ x, y, vx: rand(-0.8, 0.8), vy: rand(-0.2, 0.8), max: 1, size: S() * 0.12, color: pick(['#69db7c', '#40c057', '#ffd43b']), shape: 'petal', vr: rand(-4, 4), glow: false }),
      bubbles: () => add({ x, y, vy: -0.7, max: 0.9, size: S() * 0.08, grow: S() * 0.05, color: '#a5d8ff', shape: 'bubble', glow: false }),
      poison: () => add({ x, y, vy: -0.2, max: 0.8, size: S() * 0.14, grow: S() * 0.2, color: pick(PAL.poison), shape: 'smoke', alpha: 0.6, glow: false }),
    };
    (T[kind] || T.sparkle)();
  }

  /* ───── реплики ───── */
  function say(sq, text, mood) {
    ensure();
    const p = xy(sq);
    if (!p || !text) return;
    const d = document.createElement('div');
    d.className = 'fx-say ' + (mood || '');
    d.textContent = text;
    const left = Math.min(Math.max(p[0], W * 0.18), W * 0.82);
    d.style.left = left + 'px';
    d.style.top = (p[1] - S() * 0.55) + 'px';
    d.style.setProperty('--tail', (p[0] - left) + 'px');
    if (p[1] < S() * 1.6) { d.classList.add('below'); d.style.top = (p[1] + S() * 0.55) + 'px'; }
    layer.appendChild(d);
    setTimeout(() => d.classList.add('out'), 2900);
    setTimeout(() => d.remove(), 3300);
  }

  /* ───── удары ───── */
  function kill(f) {
    const a = xy(f.from), b = xy(f.to);
    if (!b) return;
    const s = S();
    switch (f.style) {
      case 'fire':
        if (a) stream(a, b, { dur: 700 });
        setTimeout(() => { burst(b[0], b[1], { n: 40, colors: PAL.fire, speed: 1.2, gravity: -0.6, life: 1 }); ring(b[0], b[1], '#ff922b'); }, a ? 380 : 0);
        break;
      case 'lightning': bolt(b[0], b[1]); shake(0.6, 300); break;
      case 'laser': if (a) beam(a, b, f.color || '#ff3b3b', 0.1, 0.55); setTimeout(() => burst(b[0], b[1], { n: 26, colors: ['#fff', '#ff8787', '#ff3b3b'], speed: 1.3 }), 120); break;
      case 'shot': if (a) beam(a, b, '#ffe066', 0.04, 0.18); setTimeout(() => burst(b[0], b[1], { n: 12, colors: PAL.gold, speed: 1.4, life: 0.4 }), 100); break;
      case 'explode': burst(b[0], b[1], { n: 60, colors: PAL.fire, speed: 2, life: 1.1 }); burst(b[0], b[1], { n: 20, colors: PAL.smoke, shape: 'smoke', speed: 0.6, life: 1.4, grow: s * 0.3, glow: false }); ring(b[0], b[1], '#ffd43b', 0.6); shake(1.2, 500); flash('rgba(255,200,120,.35)', 200); break;
      case 'stomp': shake(1.4, 600); ring(b[0], b[1], '#c9a27a', 0.7); burst(b[0], b[1] + s * 0.3, { n: 26, colors: ['#d9c3a5', '#b08968', '#7f5539'], shape: 'smoke', speed: 0.9, gravity: 0.4, glow: false, grow: s * 0.15 }); break;
      case 'heart': burst(b[0], b[1], { n: 18, colors: ['#ff6b8b', '#f06595', '#ffc9de'], shape: 'heart', speed: 0.8, gravity: -0.4, life: 1.2, glow: false }); break;
      case 'ice': burst(b[0], b[1], { n: 30, colors: PAL.ice, shape: 'flake', speed: 1.3, life: 1 }); if (a) stream(a, b, { colors: PAL.ice, dur: 500 }); break;
      case 'poison': burst(b[0], b[1], { n: 26, colors: PAL.poison, shape: 'smoke', speed: 0.5, life: 1.3, grow: s * 0.25, glow: false }); break;
      case 'notebook': flash('rgba(0,0,0,.45)', 500); textPop(b[0], b[1] - s * 0.3, '✍', 'big'); burst(b[0], b[1], { n: 24, colors: PAL.dark.concat(['#e03131']), speed: 0.7, life: 1.2 }); break;
      case 'smoke': burst(b[0], b[1], { n: 22, colors: PAL.smoke, shape: 'smoke', speed: 0.6, life: 1, grow: s * 0.3, glow: false }); break;
      case 'bite':
        textPop(b[0], b[1], '💥');
        burst(b[0], b[1], { n: 22, colors: PAL.blood, speed: 1, gravity: 0.6 });
        slash(b[0], b[1]);
        break;
      case 'slash': slash(b[0], b[1]); slash(b[0], b[1], true); burst(b[0], b[1], { n: 14, colors: ['#fff', '#e9ecef'], speed: 1.4, life: 0.4 }); break;
      default:
        if (a) stream(a, b, { colors: PAL.magic, dur: 500 });
        setTimeout(() => { burst(b[0], b[1], { n: 30, colors: PAL.magic, shape: 'star', speed: 1.1 }); ring(b[0], b[1], '#b197fc'); }, a ? 260 : 0);
    }
  }
  function slash(x, y, rev) {
    const s = S();
    beams.push({ a: [x - s * 0.45, y + (rev ? s * 0.45 : -s * 0.45)], b: [x + s * 0.45, y + (rev ? -s * 0.45 : s * 0.45)], color: '#ffffff', width: 0.05, life: 0, max: 0.28 });
    start();
  }

  /* ───── сцены ───── */
  function rainOf(kind, dur = 2600, density = 3) {
    const cfg = {
      snow: () => add({ x: rand(0, W), y: -8, vx: rand(-0.3, 0.3), vy: rand(0.6, 1.3), ax: 0, max: 5, size: S() * rand(0.04, 0.09), color: '#fff', shape: 'flake', vr: rand(-2, 2), drag: 1, glow: false }),
      rain: () => add({ x: rand(-20, W), y: -10, vx: 1.2, vy: rand(7, 10), max: 1.2, size: S() * 0.25, color: 'rgba(170,210,255,.8)', shape: 'line', drag: 1, glow: false }),
      sakura: () => add({ x: rand(-20, W), y: -10, vx: rand(0.3, 1), vy: rand(0.5, 1.1), max: 6, size: S() * rand(0.07, 0.12), color: pick(['#ffc9de', '#faa2c1', '#fff0f6']), shape: 'petal', vr: rand(-3, 3), drag: 1, glow: false }),
      hearts: () => add({ x: rand(0, W), y: W + 10, vx: rand(-0.3, 0.3), vy: rand(-1.2, -0.6), max: 5, size: S() * rand(0.08, 0.15), color: pick(['#ff6b8b', '#f06595', '#ffc9de']), shape: 'heart', drag: 1, glow: false }),
      embers: () => add({ x: rand(0, W), y: W + 6, vx: rand(-0.4, 0.4), vy: rand(-1.4, -0.6), max: 4, size: S() * rand(0.03, 0.06), color: pick(PAL.fire), shape: 'glow', drag: 1 }),
      stars: () => add({ x: rand(0, W), y: rand(0, W), max: rand(0.8, 1.6), size: S() * rand(0.05, 0.1), color: pick(PAL.gold.concat(['#fff'])), shape: 'star', vr: 2, drag: 1 }),
      leaves: () => add({ x: rand(-20, W), y: -10, vx: rand(0.4, 1.2), vy: rand(0.6, 1.2), max: 5, size: S() * rand(0.08, 0.13), color: pick(['#69db7c', '#ffd43b', '#ff922b']), shape: 'petal', vr: rand(-4, 4), drag: 1, glow: false }),
      bubbles: () => add({ x: rand(0, W), y: W + 8, vx: rand(-0.2, 0.2), vy: rand(-1.2, -0.5), max: 5, size: S() * rand(0.04, 0.1), color: '#a5d8ff', shape: 'bubble', drag: 1, glow: false }),
      money: () => add({ x: rand(0, W), y: -10, vx: rand(-0.4, 0.4), vy: rand(1, 2), max: 4, size: S() * 0.16, color: '#2f9e44', shape: 'bill', vr: rand(-3, 3), drag: 1, glow: false }),
      music: () => add({ x: rand(0, W), y: W + 8, vx: rand(-0.4, 0.4), vy: rand(-1.1, -0.6), max: 5, size: S() * 0.2, color: pick(['#fff', '#ffd43b', '#b197fc']), shape: 'note', drag: 1, glow: false }),
      confetti: () => add({ x: rand(0, W), y: -10, vx: rand(-1, 1), vy: rand(1.5, 3), max: 4, size: S() * 0.08, color: pick(PAL.confetti), shape: 'rect', vr: rand(-8, 8), drag: 1, glow: false }),
      ghosts: () => { if (Math.random() < 0.05) ghostRise(); },
      poison: () => add({ x: rand(0, W), y: W - rand(0, S()), vx: rand(-0.3, 0.3), vy: rand(-0.3, -0.1), max: 3, size: S() * 0.3, grow: S() * 0.3, color: pick(PAL.poison), shape: 'smoke', alpha: 0.35, drag: 1, glow: false }),
      storm: () => { cfg.rain(); if (Math.random() < 0.004) bolt(rand(0, W), rand(W * 0.3, W)); },
    };
    const f = cfg[kind];
    if (!f) return;
    emit(() => { for (let i = 0; i < density; i++) if (Math.random() < 0.6) f(); }, dur);
  }
  function ghostRise() {
    const img = sprite('ghost', '', 'ghost-rise');
    img.style.left = rand(0.1, 0.9) * W + 'px';
    img.style.top = W * 0.8 + 'px';
    img.style.width = S() * 0.9 + 'px';
    setTimeout(() => img.remove(), 2600);
  }

  function scene(f) {
    const s = S();
    const pts = (f.sqs || []).map(xy).filter(Boolean);
    const any = pts.length ? pts : [[rand(0.2, 0.8) * W, rand(0.2, 0.8) * W]];
    const c = f.color;
    switch (f.effect) {
      case 'flyover': {
        const art = f.art || (f.svg ? '' : 'dragon');
        const img = sprite(art, f.svg, 'flyer');
        const size = s * 2.4;
        img.style.width = size + 'px';
        const y0 = rand(0.25, 0.6) * W;
        const a = f.from ? xy(f.from) : [-size, y0], b = f.to ? xy(f.to) : [W + size, y0 + rand(-s, s)];
        const hot = ['dragon', 'phoenix'].includes(art);
        flights.push({ node: img, a, b, trail: hot ? 'fire' : 'sparkle', t0: performance.now(), dur: 2200, h: s * 0.8, scale: 1, sprite: true, done: () => img.remove(), center: true });
        if (hot) for (const p of pts) setTimeout(() => burst(p[0], p[1], { n: 26, colors: PAL.fire, gravity: -0.5, life: 1 }), rand(500, 1500));
        start();
        break;
      }
      case 'fire': for (const p of any) emitFire(p, 1100); break;
      case 'meteor':
        for (const [i, p] of (pts.length ? pts : [any[0], [rand(0, W), rand(0, W)]]).entries()) setTimeout(() => meteor(p), i * 280);
        break;
      case 'lightning': for (const [i, p] of any.entries()) setTimeout(() => bolt(p[0], p[1]), i * 160); shake(0.6, 400); break;
      case 'explosion': for (const [i, p] of any.entries()) setTimeout(() => kill({ style: 'explode', to: sqAt(p) }), i * 200); break;
      case 'snow': rainOf('snow', 3000, 4); tintOn('rgba(200,230,255,.22)', 3000); break;
      case 'quake': shake(2, 1300); for (let i = 0; i < 6; i++) setTimeout(() => burst(rand(0, W), rand(0, W), { n: 12, colors: ['#d9c3a5', '#b08968'], shape: 'smoke', speed: 0.6, glow: false, grow: s * 0.2 }), i * 150); break;
      case 'hearts': rainOf('hearts', 2600, 3); for (const p of pts) burst(p[0], p[1], { n: 16, colors: ['#ff6b8b', '#f06595', '#ffc9de'], shape: 'heart', speed: 0.7, gravity: -0.4, life: 1.4, glow: false }); break;
      case 'sakura': rainOf('sakura', 3500, 3); break;
      case 'darkness': tintOn('rgba(10,0,20,.62)', 2600); for (const p of any) setTimeout(() => textPop(p[0], p[1], '👁'), 400); break;
      case 'holy':
        for (const p of any) { beam([p[0], -20], p, '#fff3bf', 0.5, 1.2); burst(p[0], p[1], { n: 24, colors: PAL.holy, shape: 'star', speed: 0.8, gravity: -0.3, life: 1.3 }); }
        flash('rgba(255,250,220,.35)', 400);
        break;
      case 'portal': for (const p of any) portal(p); break;
      case 'rain': rainOf('rain', 2600, 5); tintOn('rgba(30,40,70,.25)', 2600); break;
      case 'storm': rainOf('storm', 3000, 5); break;
      case 'laser': { const a = f.from ? xy(f.from) : [0, rand(0, W)]; for (const p of any) { beam(a, p, c || '#ff3b3b', 0.12, 0.6); setTimeout(() => burst(p[0], p[1], { n: 24, colors: ['#fff', '#ff8787', c || '#ff3b3b'] }), 150); } break; }
      case 'confetti': rainOf('confetti', 2200, 6); break;
      case 'slash': for (const p of any) { slash(p[0], p[1]); setTimeout(() => slash(p[0], p[1], true), 120); } break;
      case 'smoke': for (const p of any) kill({ style: 'smoke', to: sqAt(p) }); break;
      case 'wave': wave(c); break;
      case 'tornado': for (const p of any) tornado(p); break;
      case 'sparkle': for (const p of any) burst(p[0], p[1], { n: 20, colors: PAL.magic.concat(PAL.gold), shape: 'star', speed: 0.7, life: 1.2 }); break;
      case 'ghosts': for (let i = 0; i < 5; i++) setTimeout(ghostRise, i * 250); tintOn('rgba(40,0,60,.3)', 2200); break;
      case 'stars': rainOf('stars', 2200, 4); break;
      case 'flash': flash(c || 'rgba(255,255,255,.7)', 400); break;
      case 'notebook': {
        const img = sprite('notebook', '', 'pop-center');
        img.style.width = s * 2.2 + 'px';
        setTimeout(() => img.remove(), 2200);
        flash('rgba(0,0,0,.35)', 700);
        for (const p of pts) setTimeout(() => textPop(p[0], p[1] - s * 0.3, '✍', 'big'), 900);
        break;
      }
      case 'bubbles': rainOf('bubbles', 2600, 4); break;
      case 'leaves': rainOf('leaves', 3000, 3); break;
      case 'money': rainOf('money', 2600, 3); break;
      case 'music': rainOf('music', 2600, 2); break;
      case 'poison': for (const p of any) kill({ style: 'poison', to: sqAt(p) }); rainOf('poison', 2400, 2); break;
      case 'blackhole': for (const p of any) blackhole(p); break;
    }
    if (f.text) { const p = any[0]; textPop(p[0], p[1] - s * 0.6, f.text, 'caption'); }
  }
  function sqAt(p) {
    const col = Math.floor(p[0] / S()), row = Math.floor(p[1] / S());
    const x = flip ? 7 - col : col, y = flip ? row : 7 - row;
    return FILES[Math.max(0, Math.min(7, x))] + (Math.max(0, Math.min(7, y)) + 1);
  }
  function emitFire(p, dur) {
    emit(() => {
      for (let i = 0; i < 3; i++) add({ x: p[0] + rand(-S() * 0.35, S() * 0.35), y: p[1] + S() * 0.35, vx: rand(-0.2, 0.2), vy: rand(-2.2, -1), max: rand(0.4, 0.8), size: S() * rand(0.12, 0.22), grow: -S() * 0.1, color: pick(PAL.fire), shape: 'glow', drag: 0.99 });
    }, dur);
  }
  function meteor(p) {
    const s = S();
    const a = [p[0] + s * 3, -s * 2];
    const t0 = performance.now(), dur = 550;
    emit(() => {
      const t = Math.min(1, (performance.now() - t0) / dur);
      const x = a[0] + (p[0] - a[0]) * t, y = a[1] + (p[1] - a[1]) * t;
      for (let i = 0; i < 3; i++) add({ x: x + rand(-3, 3), y: y + rand(-3, 3), vx: 1.5, vy: -1.5, max: 0.4, size: s * rand(0.15, 0.3), grow: -s * 0.2, color: pick(PAL.fire), shape: 'glow' });
    }, dur);
    setTimeout(() => kill({ style: 'explode', to: sqAt(p) }), dur);
  }
  function portal(p) {
    const d = document.createElement('div');
    d.className = 'fx-portal';
    d.style.left = p[0] + 'px'; d.style.top = p[1] + 'px';
    d.style.width = d.style.height = S() * 1.2 + 'px';
    layer.appendChild(d);
    setTimeout(() => d.remove(), 1600);
    emit(() => { const a = rand(0, 6.28), r = S() * 0.7; add({ x: p[0] + Math.cos(a) * r, y: p[1] + Math.sin(a) * r, vx: -Math.cos(a) * 1.2, vy: -Math.sin(a) * 1.2, max: 0.5, size: S() * 0.06, color: pick(PAL.magic), shape: 'star' }); }, 1200);
  }
  function tornado(p) {
    const t0 = performance.now();
    emit(() => {
      const t = (performance.now() - t0) / 1000;
      for (let i = 0; i < 3; i++) {
        const h = rand(0, S() * 2.2), r = S() * (0.15 + h / (S() * 2.2) * 0.7);
        const a = t * 9 + rand(0, 6.28);
        add({ x: p[0] + Math.cos(a) * r, y: p[1] + S() * 0.4 - h, max: 0.3, size: S() * 0.1, color: pick(PAL.smoke), shape: 'smoke', alpha: 0.6, glow: false });
      }
    }, 1600);
    shake(0.5, 1200);
  }
  function blackhole(p) {
    emit(() => { for (let i = 0; i < 4; i++) { const a = rand(0, 6.28), r = S() * rand(1, 2.5); add({ x: p[0] + Math.cos(a) * r, y: p[1] + Math.sin(a) * r, vx: -Math.cos(a) * r / 30, vy: -Math.sin(a) * r / 30, drag: 1, max: 0.5, size: S() * 0.05, color: pick(PAL.dark.concat(['#fff'])), shape: 'dot' }); } }, 1600);
    const d = document.createElement('div');
    d.className = 'fx-hole'; d.style.left = p[0] + 'px'; d.style.top = p[1] + 'px'; d.style.width = d.style.height = S() * 0.8 + 'px';
    layer.appendChild(d); setTimeout(() => d.remove(), 1800);
  }
  function wave(color) {
    const d = document.createElement('div');
    d.className = 'fx-wave';
    if (color) d.style.setProperty('--wave', color);
    layer.appendChild(d);
    setTimeout(() => d.remove(), 1600);
    rainOf('bubbles', 1400, 4);
  }
  function tintOn(color, ms) {
    tint.style.background = color;
    tint.classList.add('on');
    clearTimeout(tintOn.t);
    tintOn.t = setTimeout(() => tint.classList.remove('on'), ms);
  }

  /* ───── атмосфера ───── */
  function setAmbient(list) {
    const want = new Set((list || []).map((a) => a.effect));
    for (const [k, v] of ambient) if (!want.has(k)) { v.stop = true; ambient.delete(k); }
    for (const k of want) {
      if (ambient.has(k)) continue;
      const rec = { stop: false };
      ambient.set(k, rec);
      if (k === 'darkness') { wrap.classList.add('amb-dark'); rec.cleanup = () => wrap.classList.remove('amb-dark'); }
      const loop = () => { ensure(); if (rec.stop) { rec.cleanup && rec.cleanup(); return; } rainOf(k === 'darkness' ? 'stars' : k, 1000, k === 'rain' || k === 'storm' ? 3 : 1); rec.t = setTimeout(loop, 1000); };
      loop();
    }
  }

  /* ───── цикл отрисовки ───── */
  function start() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  function frame(now) {
    try { step(now); } catch (e) { console.error(e); parts = []; beams = []; bolts = []; emitters = []; for (const f of flights) { if (!f.sprite) f.node.style.transform = ''; f.done && f.done(); } flights = []; running = false; }
  }
  function step(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const k = dt * 60;
    emitters = emitters.filter((e) => { if (now > e.end) return false; e.fn(); return true; });
    for (const f of flights) {
      const t = Math.min(1, (now - f.t0) / f.dur);
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const x = f.a[0] + (f.b[0] - f.a[0]) * e, y = f.a[1] + (f.b[1] - f.a[1]) * e - Math.sin(Math.PI * t) * f.h;
      const sc = 1 + (f.scale - 1) * Math.sin(Math.PI * t);
      if (f.sprite) {
        f.node.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scaleX(${f.b[0] < f.a[0] ? -1 : 1}) scale(${sc})`;
      } else {
        f.node.style.transform = `translate(${x - f.b[0]}px, ${y - f.b[1]}px) scale(${sc})`;
      }
      if (f.trail && t < 1) for (let i = 0; i < 2; i++) trailAt(x, y + S() * 0.1, f.trail);
      f.t = t;
    }
    flights = flights.filter((f) => { if (f.t >= 1) { if (!f.sprite) f.node.style.transform = ''; f.node.classList && f.node.classList.remove('flying'); f.done && f.done(); return false; } return true; });

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, W);
    for (const b of beams) {
      b.life += dt;
      const a = 1 - b.life / b.max;
      if (a <= 0) continue;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = b.color; ctx.lineCap = 'round';
      ctx.shadowColor = b.color; ctx.shadowBlur = 18;
      ctx.lineWidth = S() * b.width * (0.6 + a * 0.6);
      ctx.beginPath(); ctx.moveTo(b.a[0], b.a[1]); ctx.lineTo(b.b[0], b.b[1]); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, S() * b.width * 0.3);
      ctx.stroke();
      ctx.restore();
    }
    beams = beams.filter((b) => b.life < b.max);
    for (const b of bolts) {
      b.life += dt;
      const a = 1 - b.life / b.max;
      if (a <= 0) continue;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = '#fff'; ctx.shadowColor = b.color; ctx.shadowBlur = 20; ctx.lineWidth = 3; ctx.lineJoin = 'round';
      ctx.beginPath(); b.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
      ctx.restore();
    }
    bolts = bolts.filter((b) => b.life < b.max);
    for (const p of parts) {
      p.life += dt;
      p.vx = (p.vx + p.ax * k) * Math.pow(p.drag, k);
      p.vy = (p.vy + p.ay * k) * Math.pow(p.drag, k);
      p.x += p.vx * k; p.y += p.vy * k;
      p.rot += p.vr * dt;
      const t = p.life / p.max;
      if (t >= 1) continue;
      const size = Math.max(0.5, p.size + p.grow * t);
      const alpha = p.alpha * (t < 0.15 ? t / 0.15 : 1 - Math.max(0, (t - 0.5) / 0.5));
      try { drawP(p, size, alpha); } catch { p.life = p.max; }
    }
    parts = parts.filter((p) => p.life < p.max && p.y < W + 60 && p.y > -80 && p.x > -80 && p.x < W + 80);
    if (parts.length > 1400) parts.splice(0, parts.length - 1400);
    if (parts.length || beams.length || bolts.length || flights.length || emitters.length) requestAnimationFrame(frame);
    else { running = false; ctx.clearRect(0, 0, W, W); }
  }
  function drawP(p, size, alpha) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.translate(p.x, p.y);
    if (p.rot) ctx.rotate(p.rot);
    ctx.fillStyle = p.color; ctx.strokeStyle = p.color;
    switch (p.shape) {
      case 'glow': {
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size);
        g.addColorStop(0, p.color); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, size, 0, 6.283); ctx.fill();
        break;
      }
      case 'smoke': { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size); g.addColorStop(0, p.color); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, size, 0, 6.283); ctx.fill(); break; }
      case 'ring': ctx.lineWidth = Math.max(1, 6 * alpha); ctx.beginPath(); ctx.arc(0, 0, size, 0, 6.283); ctx.stroke(); break;
      case 'star': ctx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? size * 0.35 : size; const a = i * Math.PI / 4; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); break;
      case 'flake': ctx.lineWidth = Math.max(1, size * 0.25); ctx.beginPath(); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; ctx.moveTo(Math.cos(a) * size, Math.sin(a) * size); ctx.lineTo(-Math.cos(a) * size, -Math.sin(a) * size); } ctx.stroke(); break;
      case 'petal': ctx.beginPath(); ctx.ellipse(0, 0, size, size * 0.55, 0, 0, 6.283); ctx.fill(); break;
      case 'heart': ctx.beginPath(); ctx.moveTo(0, size * 0.35); ctx.bezierCurveTo(-size, -size * 0.4, -size * 0.4, -size, 0, -size * 0.45); ctx.bezierCurveTo(size * 0.4, -size, size, -size * 0.4, 0, size * 0.35); ctx.fill(); break;
      case 'bubble': ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, size, 0, 6.283); ctx.stroke(); ctx.globalAlpha *= 0.25; ctx.fill(); break;
      case 'line': ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-size * 0.15, -size); ctx.stroke(); break;
      case 'rect': ctx.fillRect(-size, -size * 0.5, size * 2, size); break;
      case 'bill': ctx.fillRect(-size, -size * 0.5, size * 2, size); ctx.fillStyle = '#b2f2bb'; ctx.fillRect(-size * 0.3, -size * 0.3, size * 0.6, size * 0.6); break;
      case 'note': ctx.font = `bold ${size * 1.6}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('♪', 0, 0); break;
      default: ctx.beginPath(); ctx.arc(0, 0, size, 0, 6.283); ctx.fill();
    }
    ctx.restore();
  }

  /* ───── публичное API ───── */
  return {
    setFlip(v) { flip = v; },
    play(list, opts = {}) {
      if (!ensure()) return;
      let delay = 0;
      for (const f of list || []) {
        const d = delay;
        if (f.kind === 'scene') setTimeout(() => scene(f), d), (delay += 220);
        else if (f.kind === 'kill') setTimeout(() => kill(f), d + (opts.killDelay || 0)), (delay += 160);
        else if (f.kind === 'say') setTimeout(() => say(f.sq, f.text, f.mood), d + 250);
        else if (f.kind === 'fly' && opts.node) {
          const node = opts.node(f.to);
          if (node) { node.classList.add('flying'); fly(node, xy(f.from), xy(f.to), f.trail); }
        }
      }
    },
    say, setAmbient, xy,
  };
}
