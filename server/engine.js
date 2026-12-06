// Игровой движок: шахматы + пассивки фигур + исполнение желаний.
// Сервер авторитетен: клиент получает только публичное состояние и список ходов.

export const FILES = 'abcdefgh';
export const WISH_EVERY = 5;
const MAX_PLIES = 400;

export const sqName = (x, y) => FILES[x] + (y + 1);
export function parseSq(s) {
  if (typeof s !== 'string' || s.length !== 2) return null;
  const x = FILES.indexOf(s[0].toLowerCase());
  const y = Number(s[1]) - 1;
  if (x < 0 || !(y >= 0 && y < 8)) return null;
  return [x, y];
}
const inB = (x, y) => x >= 0 && x < 8 && y >= 0 && y < 8;
export const opp = (c) => (c === 'w' ? 'b' : 'w');
const rnd = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clampInt = (v, lo, hi, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
const clampNum = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
const str = (v, max, d = '') => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max) : d);

export const BASE = {
  P: { name: 'Пешка', value: 1, passive: 'Штык', desc: 'Бьёт не только по диагонали, но и прямо вперёд.' },
  N: { name: 'Конь', value: 3, passive: 'Неуловимый', desc: 'Пешки не могут его взять.' },
  B: { name: 'Слон', value: 3, passive: 'Паломник', desc: 'Может сделать шаг на 1 клетку по прямой (без взятия) и сменить цвет поля.' },
  R: { name: 'Ладья', value: 5, passive: 'Таран', desc: 'Перепрыгивает через одну свою фигуру на пути.' },
  Q: { name: 'Ферзь', value: 9, passive: 'Последний вздох', desc: 'Фигура, взявшая ферзя, погибает вместе с ним.' },
  K: { name: 'Король', value: 100, passive: 'Рывок', desc: 'Один раз за партию может пойти на 2 клетки в любую сторону. Неуязвим для желаний.' },
};

const ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const ALL = [...ORTH, ...DIAG];
const KNIGHT = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const DIRS = {
  orth: ORTH, diag: DIAG, all: ALL, knight: KNIGHT,
  forward: [[0, 1]], back: [[0, -1]], sideways: [[1, 0], [-1, 0]],
  'forward-diag': [[1, 1], [-1, 1]], 'back-diag': [[1, -1], [-1, -1]],
  camel: [[1, 3], [3, 1], [-1, 3], [-3, 1], [1, -3], [3, -1], [-1, -3], [-3, -1]],
  zebra: [[2, 3], [3, 2], [-2, 3], [-3, 2], [2, -3], [3, -2], [-2, -3], [-3, -2]],
  'two-orth': [[2, 0], [-2, 0], [0, 2], [0, -2]], 'two-diag': [[2, 2], [2, -2], [-2, 2], [-2, -2]],
};
const STD = {
  N: [{ v: KNIGHT }],
  B: [{ v: DIAG, slide: true }, { v: ORTH, mode: 'move' }],
  R: [{ v: ORTH, slide: true, ram: true }],
  Q: [{ v: ALL, slide: true }],
  K: [{ v: ALL }],
};

export const ART_KEYS = ['dragon', 'girl', 'kaiju', 'zombie', 'ninja', 'cat', 'dog', 'unicorn', 'bomb', 'angel', 'demon', 'ghost',
  'robot', 'wizard', 'knight', 'slime', 'giant', 'ufo', 'shinigami', 'princess', 'shadow', 'soldier', 'phoenix', 'kraken',
  'vampire', 'spirit', 'skeleton', 'fox', 'snake', 'wolf', 'notebook', 'boy', 'witch', 'chicken', 'tree', 'golem', 'catgirl', 'nerd'];
export const SCENES = ['flyover', 'fire', 'meteor', 'lightning', 'explosion', 'snow', 'quake', 'hearts', 'sakura', 'darkness', 'holy',
  'portal', 'rain', 'laser', 'confetti', 'slash', 'smoke', 'wave', 'tornado', 'sparkle', 'ghosts', 'stars', 'flash', 'notebook',
  'bubbles', 'leaves', 'money', 'music', 'poison', 'blackhole'];
export const AMBIENTS = ['snow', 'rain', 'embers', 'sakura', 'hearts', 'darkness', 'stars', 'ghosts', 'leaves', 'bubbles', 'money', 'music', 'confetti', 'storm', 'poison'];
export const STYLES = ['fire', 'bite', 'slash', 'laser', 'lightning', 'explode', 'magic', 'stomp', 'heart', 'ice', 'poison', 'notebook', 'shot', 'smoke'];
export const TRAILS = ['fire', 'smoke', 'sparkle', 'hearts', 'ice', 'shadow', 'stars', 'leaves', 'bubbles', 'poison'];
const SCENE_SET = new Set(SCENES), AMB_SET = new Set(AMBIENTS), STYLE_SET = new Set(STYLES), TRAIL_SET = new Set(TRAILS), ART_SET = new Set(ART_KEYS);

export function cleanSvg(v) {
  if (typeof v !== 'string') return '';
  const t = v.trim();
  if (!/^<svg[\s>]/i.test(t) || t.length > 9000 || !/<\/svg>\s*$/i.test(t)) return '';
  if (/<script|<foreignObject|<iframe|<image|<use|<a[\s>]|\son\w+\s*=|javascript:|data:|@import|href\s*=|url\(\s*['"]?(?!#)/i.test(t)) return '';
  return t;
}

const TERRAIN = {
  wall: 'Стена: через неё нельзя пройти и на неё нельзя встать.',
  lava: 'Лава: фигура, оставшаяся здесь после хода, сгорает. Король сюда не ступит.',
  ice: 'Лёд: фигура на льду не может ходить.',
  sanctuary: 'Святая земля: фигуру здесь нельзя взять и нельзя навредить ей желанием.',
  swamp: 'Топь: фигура в топи ходит только на 1 клетку.',
};

/* ───────────── создание партии ───────────── */

export function newGame() {
  const s = {
    pieces: {}, board: [...Array(8)].map(() => Array(8).fill(null)),
    terrain: [...Array(8)].map(() => Array(8).fill(null)),
    turn: 'w', ply: 0, nextId: 1, ep: null, skip: { w: 0, b: 0 }, delayed: [],
    log: [], logId: 0, wishCount: 0, phase: 'play', wisher: null, result: null,
    lastMove: null, fx: [], passes: 0, lastWish: null, ambient: [],
  };
  const back = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  for (let x = 0; x < 8; x++) {
    addPiece(s, { kind: back[x] }, 'w', x, 0);
    addPiece(s, { kind: 'P' }, 'w', x, 1);
    addPiece(s, { kind: 'P' }, 'b', x, 6);
    addPiece(s, { kind: back[x] }, 'b', x, 7);
  }
  log(s, 'Партия началась. Каждые 5 ходов один из игроков загадывает желание — начинают белые.', 'sys');
  return s;
}

function addPiece(s, def, owner, x, y) {
  const id = 'p' + s.nextId++;
  const kind = def.kind || 'X';
  const base = BASE[kind];
  const p = {
    id, owner, kind, x, y,
    name: def.name || (base ? base.name : 'Существо'),
    icon: def.icon || null,
    desc: def.desc || '',
    value: def.value || (base ? base.value : 4),
    moves: def.moves || [],
    extra: def.extra || [],
    shield: def.shield || 0, frozen: def.frozen || 0, immune: !!def.immune,
    lifetime: def.lifetime || null, disobey: def.disobey || 0,
    triggers: def.triggers || [], tick: 0, moved: false, dashUsed: false,
    special: !!def.special,
    art: def.art || '', svg: def.svg || '', big: !!def.big, trail: def.trail || '', attack: def.attack || '',
    quotes: def.quotes || [],
  };
  s.pieces[id] = p;
  s.board[y][x] = id;
  return p;
}

export function log(s, text, kind = 'info') {
  s.log.push({ id: ++s.logId, ply: s.ply, text, kind });
  if (s.log.length > 120) s.log.splice(0, s.log.length - 120);
}

const COLOR_NAME = { w: 'белых', b: 'чёрных', n: 'ничейный' };
export function label(p) {
  const who = p.owner === 'n' ? ' (ничейный)' : p.owner === 'w' ? ' белых' : ' чёрных';
  return `${p.icon ? p.icon + ' ' : ''}${p.name}${who} (${sqName(p.x, p.y)})`;
}

/* ───────────── генерация ходов ───────────── */

const terrainAt = (s, x, y) => s.terrain[y][x];
const frozenNow = (s, p) => p.frozen > 0 || (terrainAt(s, p.x, p.y) || {}).kind === 'ice';

function canCapture(s, p, t) {
  if (!t || t.owner === p.owner || t.immune) return false;
  const tr = terrainAt(s, t.x, t.y);
  if (tr && tr.kind === 'sanctuary') return false;
  if (t.kind === 'N' && p.kind === 'P') return false;
  if (p.kind === 'K' && tr && tr.kind === 'lava') return false;
  return true;
}

function walk(s, p, pat, out) {
  const sign = p.owner === 'b' ? -1 : 1;
  const swamp = (terrainAt(s, p.x, p.y) || {}).kind === 'swamp';
  const max = swamp ? 1 : pat.slide ? (pat.max || 7) : 1;
  for (const [dx, dy0] of pat.v) {
    const dy = dy0 * sign;
    let x = p.x, y = p.y, rammed = false;
    for (let i = 0; i < max; i++) {
      x += dx; y += dy;
      if (!inB(x, y)) break;
      const tr = terrainAt(s, x, y);
      if (tr && tr.kind === 'wall') { if (pat.jump) continue; break; }
      const id = s.board[y][x];
      if (!id) {
        if (pat.mode !== 'capture' && !(p.kind === 'K' && tr && tr.kind === 'lava')) out.push({ x, y });
        continue;
      }
      const t = s.pieces[id];
      if (pat.mode !== 'move' && canCapture(s, p, t)) out.push({ x, y, cap: id });
      if (pat.jump) continue;
      if (pat.ram && t.owner === p.owner && !rammed) { rammed = true; continue; }
      break;
    }
  }
}

function pawnMoves(s, p, out) {
  const f = p.owner === 'w' ? 1 : -1;
  const start = p.owner === 'w' ? 1 : 6;
  const free = (x, y) => inB(x, y) && !s.board[y][x] && (terrainAt(s, x, y) || {}).kind !== 'wall';
  const y1 = p.y + f;
  if (!inB(p.x, y1)) return;
  if (free(p.x, y1)) {
    out.push({ x: p.x, y: y1 });
    if (p.y === start && free(p.x, p.y + 2 * f) && (terrainAt(s, p.x, p.y) || {}).kind !== 'swamp') out.push({ x: p.x, y: p.y + 2 * f, dbl: true });
  } else if (s.board[y1][p.x]) {
    const t = s.pieces[s.board[y1][p.x]];
    if (canCapture(s, p, t)) out.push({ x: p.x, y: y1, cap: t.id });
  }
  for (const dx of [-1, 1]) {
    const x = p.x + dx;
    if (!inB(x, y1)) continue;
    const id = s.board[y1][x];
    if (id) { const t = s.pieces[id]; if (canCapture(s, p, t)) out.push({ x, y: y1, cap: id }); }
    else if (s.ep && s.ep.x === x && s.ep.y === y1 && s.ep.owner !== p.owner) {
      const v = s.pieces[s.ep.victim];
      if (v && v.x === x && v.y === p.y && canCapture(s, p, v)) out.push({ x, y: y1, ep: v.id });
    }
  }
}

function pseudo(s, p, special = true) {
  const out = [];
  if (p.owner === 'n' || frozenNow(s, p)) return out;
  if (p.kind === 'P') pawnMoves(s, p, out);
  else if (STD[p.kind]) for (const pat of STD[p.kind]) walk(s, p, pat, out);
  else for (const pat of p.moves) walk(s, p, pat, out);
  for (const pat of p.extra) walk(s, p, pat, out);
  if (p.kind === 'K' && special) kingSpecials(s, p, out);
  const last = p.owner === 'w' ? 7 : 0;
  if (p.kind === 'P') for (const m of out) if (m.y === last) m.promo = true;
  return out;
}

function kingSpecials(s, k, out) {
  // Рокировка
  if (!k.moved) {
    for (const side of [-1, 1]) {
      const rx = side === 1 ? 7 : 0;
      const rid = s.board[k.y][rx];
      const r = rid && s.pieces[rid];
      if (!r || r.kind !== 'R' || r.owner !== k.owner || r.moved) continue;
      let ok = true;
      for (let x = Math.min(k.x, rx) + 1; x < Math.max(k.x, rx); x++) {
        if (s.board[k.y][x] || (terrainAt(s, x, k.y) || {}).kind === 'wall') { ok = false; break; }
      }
      const tx = k.x + 2 * side;
      if (ok && inB(tx, k.y) && !(terrainAt(s, tx, k.y) || {}).kind) out.push({ x: tx, y: k.y, castle: rid, rookTo: k.x + side, via: [k.x + side, k.y] });
    }
  }
  // Рывок
  if (!k.dashUsed) {
    for (const [dx, dy] of ALL) {
      const mx = k.x + dx, my = k.y + dy, tx = k.x + 2 * dx, ty = k.y + 2 * dy;
      if (!inB(tx, ty) || s.board[my][mx] || (terrainAt(s, mx, my) || {}).kind === 'wall') continue;
      const tr = terrainAt(s, tx, ty);
      if (tr && (tr.kind === 'wall' || tr.kind === 'lava')) continue;
      const id = s.board[ty][tx];
      if (!id) out.push({ x: tx, y: ty, dash: true, via: [mx, my] });
      else if (canCapture(s, k, s.pieces[id])) out.push({ x: tx, y: ty, dash: true, cap: id, via: [mx, my] });
    }
  }
}

function findKing(s, c) {
  for (const id in s.pieces) { const p = s.pieces[id]; if (p.kind === 'K' && p.owner === c) return p; }
  return null;
}

export function inCheck(s, c) {
  const k = findKing(s, c);
  if (!k) return true;
  for (const id in s.pieces) {
    const q = s.pieces[id];
    if (q.owner !== opp(c)) continue;
    for (const m of pseudo(s, q, false)) if (m.cap === k.id) return true;
  }
  return false;
}

function simClone(s) {
  const pieces = {};
  for (const id in s.pieces) pieces[id] = { ...s.pieces[id] };
  return { pieces, board: s.board.map((r) => r.slice()), terrain: s.terrain, ep: s.ep };
}

function simMove(c, p, m) {
  p = c.pieces[p.id];
  const tid = m.cap || m.ep;
  if (tid) {
    const t = c.pieces[tid];
    if (t.shield > 0) { t.shield--; return; }
    c.board[t.y][t.x] = null; delete c.pieces[tid];
    if (t.kind === 'Q') { c.board[p.y][p.x] = null; delete c.pieces[p.id]; return; }
  }
  c.board[p.y][p.x] = null; p.x = m.x; p.y = m.y; c.board[m.y][m.x] = p.id;
  if (m.castle) { const r = c.pieces[m.castle]; c.board[r.y][r.x] = null; r.x = m.rookTo; c.board[r.y][r.x] = r.id; }
}

function isLegal(s, p, m) {
  if (m.castle || m.dash) {
    if (inCheck(s, p.owner)) return false;
    const c = simClone(s);
    simMove(c, p, { x: m.via[0], y: m.via[1] });
    if (inCheck(c, p.owner)) return false;
  }
  const c = simClone(s);
  simMove(c, p, m);
  if (!findKing(c, p.owner)) return false;
  return !inCheck(c, p.owner);
}

export function legalMoves(s, color) {
  const res = [];
  for (const id in s.pieces) {
    const p = s.pieces[id];
    if (p.owner !== color) continue;
    for (const m of pseudo(s, p)) if (isLegal(s, p, m)) res.push({ id, from: sqName(p.x, p.y), to: sqName(m.x, m.y), m });
  }
  return res;
}

/* ───────────── смерть, триггеры, ход ───────────── */

function killPiece(s, id, reason, ctx = { depth: 0 }) {
  const p = s.pieces[id];
  if (!p) return false;
  s.board[p.y][p.x] = null;
  delete s.pieces[id];
  s.fx.push({ sq: sqName(p.x, p.y), kind: 'death' });
  if (p.kind === 'K') {
    if (!s.result) s.result = { winner: opp(p.owner), reason: 'Король пал' };
    return true;
  }
  if (reason) log(s, reason, 'death');
  runTriggers(s, p, 'death', ctx.depth + 1);
  return true;
}

function runTriggers(s, p, when, depth = 0) {
  if (depth > 3 || !p.triggers || !p.triggers.length) return;
  for (const t of p.triggers) {
    if (t.when !== when) continue;
    if (when === 'turnEnd') { if ((p.tick % (t.every || 1)) !== 0) continue; }
    if (t.chance != null && Math.random() > t.chance) continue;
    if (t.text) log(s, `${p.icon ? p.icon + ' ' : ''}${p.name}: ${t.text}`, 'trigger');
    execOps(s, t.ops, { owner: p.owner, src: p, depth: depth + 1 });
    if (s.result) return;
  }
}

const REFUSALS = [
  'Н-не то чтобы мне хотелось туда идти, бака!',
  'Хмф. Сам иди.',
  'Я не обязана тебя слушаться!',
  'Не сейчас. Я занята.',
  'Попроси вежливее… нет, всё равно не пойду.',
];

export function doMove(s, color, from, to, promo) {
  if (s.result) return 'Партия уже окончена';
  if (s.phase !== 'play') return 'Сейчас загадывают желание';
  if (s.turn !== color) return 'Сейчас не ваш ход';
  const all = legalMoves(s, color);
  const mv = all.find((l) => l.from === from && l.to === to);
  if (!mv) return 'Так ходить нельзя';
  s.fx = [];
  const p = s.pieces[mv.id];
  const m = mv.m;
  s.ep = null;

  if (p.disobey > 0 && !inCheck(s, color) && Math.random() < p.disobey) {
    const line = p.quotes.length && Math.random() < 0.5 ? p.quotes[rnd(p.quotes.length)] : REFUSALS[rnd(REFUSALS.length)];
    log(s, `${p.icon ? p.icon + ' ' : ''}${p.name} отказывается ходить: «${line}» Ход потерян.`, 'trigger');
    s.fx.push({ sq: from, kind: 'refuse' }, { kind: 'say', sq: from, text: line, mood: 'angry' });
    s.lastMove = { from, to: from };
    endPly(s, color);
    return null;
  }

  const fromSq = from;
  const tid = m.cap || m.ep;
  if (tid) {
    const t = s.pieces[tid];
    if (t.shield > 0) {
      t.shield--;
      log(s, `🛡 ${label(t)} отражает удар — щит треснул${t.shield ? `, осталось ${t.shield}` : ''}.`, 'effect');
      s.fx.push({ sq: sqName(t.x, t.y), kind: 'shield' });
      p.moved = true;
      s.lastMove = { from: fromSq, to: sqName(t.x, t.y) };
      endPly(s, color);
      return null;
    }
    const wasQ = t.kind === 'Q';
    const tLabel = label(t);
    if (p.attack) s.fx.push({ kind: 'kill', style: p.attack, from: fromSq, to: sqName(t.x, t.y) });
    killPiece(s, tid, null);
    log(s, `${label(p)} берёт: ${tLabel}.`, 'capture');
    if (wasQ && s.pieces[p.id] && !s.result) {
      killPiece(s, p.id, `👑 Последний вздох ферзя: ${label(p)} погибает вместе с ним.`);
    }
    if (s.pieces[p.id] && !s.result) runTriggers(s, p, 'capture', 1);
  }
  if (s.pieces[p.id] && !s.result) {
    s.board[p.y][p.x] = null;
    p.x = m.x; p.y = m.y;
    s.board[m.y][m.x] = p.id;
    if (m.castle) {
      const r = s.pieces[m.castle];
      s.board[r.y][r.x] = null; r.x = m.rookTo; s.board[r.y][r.x] = r.id; r.moved = true;
      log(s, `${color === 'w' ? 'Белые' : 'Чёрные'} рокируются.`, 'move');
    }
    if (!tid && !m.castle && !m.dash) log(s, `${color === 'w' ? 'Белые' : 'Чёрные'}: ${p.icon ? p.icon + ' ' : ''}${p.name} ${fromSq}–${to}`, 'move');
    if (m.dash) { p.dashUsed = true; log(s, `👑 Король ${COLOR_NAME[color]} совершает Рывок на ${to}.`, 'effect'); }
    if (m.dbl) s.ep = { x: m.x, y: color === 'w' ? m.y - 1 : m.y + 1, owner: color, victim: p.id };
    if (m.promo) {
      const k = ['Q', 'R', 'B', 'N'].includes(promo) ? promo : 'Q';
      p.kind = k; p.name = BASE[k].name; p.value = BASE[k].value; p.icon = null; p.moves = [];
      log(s, `Пешка превращается: ${p.name} на ${to}.`, 'effect');
    }
    p.moved = true;
  }
  s.lastMove = { from: fromSq, to };
  if (s.pieces[p.id] && (p.trail || p.big)) s.fx.push({ kind: 'fly', id: p.id, from: fromSq, to, trail: p.trail });
  if (s.pieces[p.id] && p.quotes.length && Math.random() < 0.4) s.fx.push({ kind: 'say', sq: to, text: p.quotes[rnd(p.quotes.length)] });
  endPly(s, color);
  return null;
}

function endPly(s, color) {
  if (s.result) return finish(s);
  for (const id in s.pieces) { const p = s.pieces[id]; if (p.owner === color && p.frozen > 0) p.frozen--; }
  // лава
  for (const id of Object.keys(s.pieces)) {
    const p = s.pieces[id];
    if (!p || p.kind === 'K') continue;
    const tr = terrainAt(s, p.x, p.y);
    if (tr && tr.kind === 'lava' && !p.immune) killPiece(s, id, `🔥 ${label(p)} сгорает в лаве.`);
  }
  // триггеры конца хода
  for (const id of Object.keys(s.pieces)) {
    const p = s.pieces[id];
    if (!p || !(p.owner === color || p.owner === 'n')) continue;
    p.tick++;
    runTriggers(s, p, 'turnEnd', 0);
    if (s.result) return finish(s);
  }
  // время жизни
  for (const id of Object.keys(s.pieces)) {
    const p = s.pieces[id];
    if (!p || p.lifetime == null) continue;
    p.lifetime--;
    if (p.lifetime <= 0) killPiece(s, id, `⌛ ${label(p)} исчезает: время вышло.`);
  }
  // местность
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const t = s.terrain[y][x];
    if (t && t.ttl != null && --t.ttl <= 0) s.terrain[y][x] = null;
  }
  // атмосфера
  s.ambient = (s.ambient || []).filter((a) => (a.ttl == null ? true : --a.ttl > 0));
  // отложенные эффекты
  const due = [];
  s.delayed = s.delayed.filter((d) => (--d.plies <= 0 ? (due.push(d), false) : true));
  for (const d of due) {
    if (d.label) log(s, `⏳ ${d.label}`, 'effect');
    execOps(s, d.ops, { owner: d.owner, src: null, depth: 1 });
    if (s.result) return finish(s);
  }
  s.ply++;
  s.turn = opp(color);
  if (checkKings(s)) return finish(s);
  if (s.ply >= MAX_PLIES) { s.result = { winner: null, reason: 'Лимит ходов' }; return finish(s); }
  if (s.ply % WISH_EVERY === 0) {
    s.phase = 'wish';
    s.wisher = s.wishCount % 2 === 0 ? 'w' : 'b';
    return;
  }
  startTurn(s);
}

function checkKings(s) {
  if (s.result) return true;
  const w = findKing(s, 'w'), b = findKing(s, 'b');
  if (!w || !b) { s.result = { winner: w ? 'w' : b ? 'b' : null, reason: 'Король пал' }; return true; }
  return false;
}

function finish(s) {
  s.phase = 'over';
  const r = s.result;
  if (r) log(s, r.winner ? `${r.winner === 'w' ? 'Белые' : 'Чёрные'} побеждают — ${r.reason.toLowerCase()}.` : `Ничья — ${r.reason.toLowerCase()}.`, 'sys');
}

function startTurn(s) {
  s.phase = 'play';
  const c = s.turn;
  const check = inCheck(s, c);
  // Противник под ударом прямо на нашем ходу — можно взять короля, это решает ход.
  if (s.skip[c] > 0 && !check) {
    s.skip[c]--;
    log(s, `⏸ ${c === 'w' ? 'Белые' : 'Чёрные'} пропускают ход.`, 'effect');
    s.lastMove = null;
    return endPly(s, c);
  }
  const moves = legalMoves(s, c);
  if (moves.length) { s.passes = 0; return; }
  if (check) { s.result = { winner: opp(c), reason: 'Мат' }; return finish(s); }
  s.passes++;
  if (s.passes >= 2) { s.result = { winner: null, reason: 'Ни у кого нет ходов' }; return finish(s); }
  log(s, `${c === 'w' ? 'У белых' : 'У чёрных'} нет ходов — ход переходит сопернику.`, 'sys');
  endPly(s, c);
}

/* ───────────── желания ───────────── */

// Уровни смягчения: 1 — без прямого вреда, 2 — без новых фигур, 3 — только зрелище.
function softenOps(ops, level) {
  const HARM = new Set(['destroy', 'convert', 'teleport', 'skipTurn', 'swap', 'wander']);
  const SPAWN = new Set(['spawn', 'transform', 'buff', 'terrain', 'clearTerrain']);
  const out = [];
  for (const op of ops || []) {
    if (op.op === 'delay') { const inner = softenOps(op.ops, level); if (inner.length) out.push({ ...op, ops: inner }); continue; }
    if (HARM.has(op.op)) continue;
    if (level >= 2 && SPAWN.has(op.op)) {
      if ((op.op === 'spawn' || op.op === 'transform') && op.piece && level === 2) out.push({ op: 'scene', effect: 'flyover', art: op.piece.art, svg: op.piece.svg });
      continue;
    }
    if (level >= 1 && (op.op === 'spawn' || op.op === 'transform') && op.piece) {
      out.push({ ...op, piece: { ...op.piece, triggers: op.piece.triggers.map((t) => ({ ...t, ops: softenOps(t.ops, 1) })).filter((t) => t.ops.length) } });
      continue;
    }
    out.push(op);
  }
  if (level >= 3 && !out.some((o) => o.op === 'scene')) out.push({ op: 'scene', effect: 'sparkle', at: { zone: 'any', count: 6 } });
  return out;
}

function findHero(ops) {
  for (const op of ops || []) {
    if ((op.op === 'spawn' || op.op === 'transform') && op.piece && (op.piece.art || op.piece.svg || op.piece.icon)) {
      return { art: op.piece.art, svg: op.piece.svg, icon: op.piece.icon, name: op.piece.name };
    }
    if (op.op === 'scene' && (op.art || op.svg)) return { art: op.art, svg: op.svg, icon: '', name: '' };
  }
  return null;
}

export function wishTimeout(s) {
  if (s.phase !== 'wish' && s.phase !== 'resolving') return;
  log(s, `${s.wisher === 'w' ? 'Белые' : 'Чёрные'} не загадали желание.`, 'sys');
  s.wishCount++;
  s.wisher = null;
  startTurn(s);
}

export function applyWish(s, color, text, effect) {
  const snap = structuredClone(s);
  s.fx = [];
  // Желание исполняется всегда: если оно мгновенно решает партию, исполняется всё более мягкая версия.
  const levels = [effect.ops, softenOps(effect.ops, 1), softenOps(effect.ops, 2), softenOps(effect.ops, 3)];
  let level = 0;
  for (; level < levels.length; level++) {
    if (level > 0) { for (const k of Object.keys(s)) delete s[k]; Object.assign(s, structuredClone(snap)); s.fx = []; }
    log(s, `✨ Желание ${COLOR_NAME[color]}: «${text}»`, 'wish');
    if (effect.title) log(s, `${effect.title}${effect.flavor ? ' — ' + effect.flavor : ''}`, 'wishres');
    const ctx = { owner: color, src: null, depth: 0, budget: { spawn: 6, destroy: 3, ops: 40 } };
    try { execOps(s, levels[level], ctx); } catch (e) { console.error('wish exec', e); }
    const broken = s.result || !findKing(s, 'w') || !findKing(s, 'b') || inCheck(s, opp(s.turn)) || (inCheck(s, s.turn) && legalMoves(s, s.turn).length === 0);
    if (!broken) break;
  }
  if (level > 0) log(s, 'Мироздание немного смягчило желание, чтобы партия не закончилась в одно мгновение.', 'sys');
  const hero = findHero(levels[Math.min(level, levels.length - 1)]);
  s.lastWish = { by: color, text, title: effect.title || 'Желание', flavor: effect.flavor || '', id: s.wishCount, hero };
  s.wishCount++;
  s.wisher = null;
  s.result = null;
  startTurn(s);
}

function rel(ctxOwner, side) {
  switch (side) {
    case 'own': return ctxOwner === 'n' ? ['n'] : [ctxOwner];
    case 'enemy': return ctxOwner === 'n' ? ['w', 'b'] : [opp(ctxOwner)];
    case 'neutral': return ['n'];
    case 'white': return ['w'];
    case 'black': return ['b'];
    case 'players': return ['w', 'b'];
    default: return ['w', 'b', 'n'];
  }
}

function centerOf(s, spec, ctx) {
  if (spec && typeof spec.at === 'string') { const q = parseSq(spec.at); if (q) return q; }
  if (spec && typeof spec.around === 'string' && s.pieces[spec.around]) { const p = s.pieces[spec.around]; return [p.x, p.y]; }
  if (ctx.src && s.pieces[ctx.src.id]) return [ctx.src.x, ctx.src.y];
  return null;
}

function protectedFrom(s, p, ctx) {
  if (p.owner === ctx.owner) return false;
  if (p.immune) return true;
  const tr = terrainAt(s, p.x, p.y);
  return !!(tr && tr.kind === 'sanctuary');
}

function resolveTargets(s, spec, ctx, hostile) {
  spec = spec || {};
  let list = Object.values(s.pieces).filter((p) => p.kind !== 'K');
  if (spec.self) list = ctx.src && s.pieces[ctx.src.id] ? [s.pieces[ctx.src.id]] : [];
  if (Array.isArray(spec.ids)) list = list.filter((p) => spec.ids.includes(p.id));
  if (Array.isArray(spec.squares)) { const set = new Set(spec.squares.map(String).map((x) => x.toLowerCase())); list = list.filter((p) => set.has(sqName(p.x, p.y))); }
  if (spec.side) { const ok = rel(ctx.owner, spec.side); list = list.filter((p) => ok.includes(p.owner)); }
  if (Array.isArray(spec.kinds) && spec.kinds.length) list = list.filter((p) => spec.kinds.includes(p.kind));
  if (spec.near) {
    const c = centerOf(s, spec.near, ctx);
    const r = clampInt(spec.near.radius, 1, 3, 1);
    if (!c) list = [];
    else list = list.filter((p) => Math.max(Math.abs(p.x - c[0]), Math.abs(p.y - c[1])) <= r && !(ctx.src && p.id === ctx.src.id));
  }
  if (hostile) list = list.filter((p) => !protectedFrom(s, p, ctx));
  const pick = spec.pick || (spec.ids || spec.squares || spec.self ? 'all' : 'random');
  if (pick === 'strongest') list.sort((a, b) => b.value - a.value || Math.random() - 0.5);
  else if (pick === 'weakest') list.sort((a, b) => a.value - b.value || Math.random() - 0.5);
  else if (pick === 'random') shuffle(list);
  const count = pick === 'all' ? clampInt(spec.count, 1, 16, 16) : clampInt(spec.count, 1, 8, 1);
  return list.slice(0, count);
}

function resolveSquares(s, spec, ctx, needEmpty) {
  spec = spec || {};
  const okSq = (x, y) => !needEmpty || (!s.board[y][x] && (terrainAt(s, x, y) || {}).kind !== 'wall');
  let res = [];
  if (Array.isArray(spec.squares)) {
    for (const q of spec.squares) { const p = parseSq(q); if (p && okSq(p[0], p[1])) res.push(p); }
    if (res.length || !spec.fallback) return res.slice(0, 8);
  }
  const all = [];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (okSq(x, y)) all.push([x, y]);
  res = all;
  if (spec.near || (!spec.zone && ctx.src)) {
    const c = centerOf(s, spec.near || {}, ctx);
    const r = clampInt((spec.near || {}).radius, 1, 3, 1);
    if (c) res = res.filter(([x, y]) => Math.max(Math.abs(x - c[0]), Math.abs(y - c[1])) <= r && !(x === c[0] && y === c[1]));
  }
  const owner = ctx.owner === 'n' ? 'w' : ctx.owner;
  const zone = spec.zone || 'any';
  if (zone === 'own') res = res.filter(([, y]) => (owner === 'w' ? y <= 3 : y >= 4));
  else if (zone === 'enemy') res = res.filter(([, y]) => (owner === 'w' ? y >= 4 : y <= 3));
  else if (zone === 'center') res = res.filter(([x, y]) => x >= 2 && x <= 5 && y >= 2 && y <= 5);
  else if (zone === 'edge') res = res.filter(([x, y]) => x === 0 || x === 7 || y === 0 || y === 7);
  else if (zone === 'middle') res = res.filter(([, y]) => y >= 2 && y <= 5);
  shuffle(res);
  return res.slice(0, clampInt(spec.count, 1, 8, 1));
}

function ownerFor(ctx, rel1) {
  if (rel1 === 'neutral') return 'n';
  if (ctx.owner === 'n') return 'n';
  if (rel1 === 'enemy') return opp(ctx.owner);
  return ctx.owner;
}

export function execOps(s, ops, ctx) {
  if (!Array.isArray(ops)) return;
  ctx.budget = ctx.budget || { spawn: 4, destroy: 3, ops: 25 };
  for (const op of ops) {
    if (s.result || ctx.budget.ops-- <= 0) return;
    try { execOp(s, op, ctx); } catch (e) { console.error('op failed', op && op.op, e); }
  }
}

function execOp(s, op, ctx) {
  if (!op || typeof op !== 'object') return;
  switch (op.op) {
    case 'message': if (op.text) log(s, str(op.text, 200), 'effect'); break;
    case 'spawn': {
      const owner = ownerFor(ctx, op.owner);
      const cnt = Math.min(clampInt(op.count || (op.at && op.at.count), 1, 4, 1), ctx.budget.spawn);
      const sqs = resolveSquares(s, { ...op.at, count: cnt, fallback: true }, ctx, true);
      for (const [x, y] of sqs) {
        if (ctx.budget.spawn-- <= 0) break;
        const p = addPiece(s, { ...op.piece, special: true }, owner, x, y);
        s.fx.push({ sq: sqName(x, y), kind: 'spawn' });
        log(s, `Появляется ${label(p)}.`, 'effect');
      }
      break;
    }
    case 'destroy': {
      const ts = resolveTargets(s, op.target, ctx, true);
      for (const t of ts) {
        if (ctx.budget.destroy-- <= 0) break;
        const style = op.style || (ctx.src && ctx.src.attack) || 'magic';
        const from = ctx.src && s.pieces[ctx.src.id] ? sqName(ctx.src.x, ctx.src.y) : null;
        s.fx.push({ kind: 'kill', style, from, to: sqName(t.x, t.y) });
        if (t.shield > 0) { t.shield--; log(s, `🛡 ${label(t)} выдерживает удар.`, 'effect'); s.fx.push({ sq: sqName(t.x, t.y), kind: 'shield' }); continue; }
        killPiece(s, t.id, `💀 ${label(t)} ${str(op.verb, 40) || 'погибает'}.`, ctx);
      }
      break;
    }
    case 'transform': {
      const ts = resolveTargets(s, op.target, ctx, true);
      for (const t of ts) {
        const d = op.piece || {};
        const before = label(t);
        if (d.kind && d.kind !== 'K') t.kind = d.kind;
        if (d.name) t.name = d.name;
        t.icon = d.icon || (t.kind === 'X' ? t.icon || '✨' : null);
        if (d.desc != null) t.desc = d.desc;
        if (d.value) t.value = d.value;
        if (d.moves && d.moves.length) t.moves = d.moves;
        if (t.kind === 'X' && !t.moves.length) t.moves = [{ v: ALL }];
        for (const k of ['shield', 'frozen', 'lifetime', 'disobey']) if (d[k] != null) t[k] = d[k];
        if (d.immune != null) t.immune = d.immune;
        if (d.triggers) t.triggers = d.triggers;
        if (d.extra) t.extra = d.extra;
        for (const k of ['art', 'svg', 'big', 'trail', 'attack', 'quotes']) if (d[k] != null) t[k] = d[k];
        t.special = true;
        s.fx.push({ sq: sqName(t.x, t.y), kind: 'spawn' });
        log(s, `${before} превращается: ${label(t)}.`, 'effect');
      }
      break;
    }
    case 'buff': {
      const hostile = !!(op.frozen || op.disobey || op.lifetime);
      const ts = resolveTargets(s, op.target, ctx, hostile);
      for (const t of ts) {
        const parts = [];
        if (op.shield) { t.shield = Math.min(3, t.shield + op.shield); parts.push(`щит ${t.shield}`); }
        if (op.frozen) { t.frozen = Math.max(t.frozen, op.frozen); parts.push(`заморожен на ${op.frozen} х.`); }
        if (op.immune) { t.immune = true; parts.push('неуязвим'); }
        if (op.lifetime) { t.lifetime = op.lifetime; parts.push(`исчезнет через ${op.lifetime} х.`); }
        if (op.disobey) { t.disobey = op.disobey; parts.push('своенравен'); }
        if (op.value) t.value = op.value;
        if (op.extraMoves && op.extraMoves.length) { t.extra = [...t.extra, ...op.extraMoves].slice(0, 6); parts.push('новые ходы'); }
        if (op.addTriggers && op.addTriggers.length) { t.triggers = [...t.triggers, ...op.addTriggers].slice(0, 4); parts.push('новая способность'); }
        if (op.name) t.name = op.name;
        if (op.icon) t.icon = op.icon;
        if (op.desc) t.desc = (t.desc ? t.desc + ' ' : '') + op.desc;
        t.special = true;
        s.fx.push({ sq: sqName(t.x, t.y), kind: hostile ? 'curse' : 'buff' });
        log(s, `${label(t)}: ${parts.join(', ') || 'изменён'}.`, 'effect');
      }
      break;
    }
    case 'convert': {
      const ts = resolveTargets(s, op.target, ctx, true);
      for (const t of ts.slice(0, 2)) {
        const to = op.to === 'switch' ? (t.owner === 'n' ? ctx.owner : opp(t.owner)) : ownerFor(ctx, op.to || 'own');
        if (to === t.owner) continue;
        const before = label(t);
        t.owner = to; t.special = true;
        s.fx.push({ sq: sqName(t.x, t.y), kind: 'buff' });
        log(s, `${before} переходит на сторону ${COLOR_NAME[to] === 'ничейный' ? 'хаоса' : COLOR_NAME[to]}.`, 'effect');
      }
      break;
    }
    case 'teleport': {
      const ts = resolveTargets(s, op.target, ctx, true);
      for (const t of ts.slice(0, 4)) {
        const [dst] = resolveSquares(s, { ...op.to, count: 1, fallback: true }, { ...ctx, src: ctx.src || t }, true);
        if (!dst) continue;
        const from = sqName(t.x, t.y);
        s.board[t.y][t.x] = null; t.x = dst[0]; t.y = dst[1]; s.board[t.y][t.x] = t.id;
        s.fx.push({ sq: from, kind: 'curse' }, { sq: sqName(t.x, t.y), kind: 'spawn' });
        log(s, `🌀 ${t.icon ? t.icon + ' ' : ''}${t.name} переносится с ${from} на ${sqName(t.x, t.y)}.`, 'effect');
      }
      break;
    }
    case 'wander': {
      const ts = resolveTargets(s, op.target || { self: true }, ctx, false);
      for (const t of ts.slice(0, 3)) {
        const r = clampInt(op.radius, 1, 3, 1);
        const opts = [];
        for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
          const x = t.x + dx, y = t.y + dy;
          if ((!dx && !dy) || !inB(x, y) || (terrainAt(s, x, y) || {}).kind === 'wall') continue;
          const id = s.board[y][x];
          if (!id) opts.push([x, y, null]);
          else if (op.capture) { const v = s.pieces[id]; if (v.kind !== 'K' && v.owner !== t.owner && !protectedFrom(s, v, { owner: t.owner })) opts.push([x, y, id]); }
        }
        if (!opts.length) continue;
        const prey = opts.filter((o) => o[2]);
        let pick;
        if (prey.length && Math.random() < 0.75) pick = prey[rnd(prey.length)];
        else if (op.seek) {
          const foes = Object.values(s.pieces).filter((q) => q.owner !== t.owner && q.id !== t.id);
          const dist = (x, y) => Math.min(99, ...foes.map((q) => Math.max(Math.abs(q.x - x), Math.abs(q.y - y))));
          const free = opts.filter((o) => !o[2]).sort((a, b) => dist(a[0], a[1]) - dist(b[0], b[1]));
          pick = free.length ? free[0] : opts[rnd(opts.length)];
        } else pick = opts[rnd(opts.length)];
        const [x, y, vid] = pick;
        const fromSq = sqName(t.x, t.y);
        if (vid) {
          const v = s.pieces[vid];
          s.fx.push({ kind: 'kill', style: t.attack || 'bite', from: fromSq, to: sqName(x, y) });
          if (v.shield > 0) { v.shield--; log(s, `🛡 ${label(v)} отбивается от ${t.name}.`, 'effect'); continue; }
          killPiece(s, vid, `${t.icon ? t.icon + ' ' : ''}${t.name} ${str(op.verb, 30) || 'пожирает'}: ${label(v)}.`, ctx);
        }
        if (!s.pieces[t.id]) continue;
        s.board[t.y][t.x] = null; t.x = x; t.y = y; s.board[y][x] = t.id;
        s.fx.push({ kind: 'fly', id: t.id, from: fromSq, to: sqName(x, y), trail: t.trail });
      }
      break;
    }
    case 'terrain': {
      const kind = op.kind;
      const sqs = resolveSquares(s, { ...op.at, fallback: true }, ctx, kind === 'wall');
      let n = 0;
      for (const [x, y] of sqs.slice(0, 6)) {
        const id = s.board[y][x];
        if (kind === 'lava' && id && s.pieces[id].kind === 'K') continue;
        if (kind === 'wall' && id) continue;
        s.terrain[y][x] = { kind, ttl: op.duration || null, by: ctx.owner };
        s.fx.push({ sq: sqName(x, y), kind: 'terrain' });
        n++;
      }
      const names = { wall: 'стены', lava: 'лава', ice: 'лёд', sanctuary: 'святая земля', swamp: 'топь' };
      if (n) log(s, `На доске появляется ${names[kind]} (${n} кл.${op.duration ? `, на ${op.duration} х.` : ''}).`, 'effect');
      break;
    }
    case 'clearTerrain': {
      const sqs = resolveSquares(s, { ...op.at, fallback: true, count: 8 }, ctx, false);
      for (const [x, y] of sqs) s.terrain[y][x] = null;
      break;
    }
    case 'delay': {
      if (s.delayed.length >= 12) break;
      s.delayed.push({ plies: op.plies, ops: op.ops, owner: ctx.owner, label: op.label || '' });
      break;
    }
    case 'scene': {
      const sqs = op.at ? resolveSquares(s, { ...op.at, fallback: true }, ctx, false).map(([x, y]) => sqName(x, y)) : [];
      const srcSq = ctx.src && s.pieces[ctx.src.id] ? sqName(ctx.src.x, ctx.src.y) : null;
      const from = op.from === 'self' ? srcSq : op.from || null;
      const to = op.to === 'self' ? srcSq : op.to || null;
      if (s.fx.filter((f) => f.kind === 'scene').length < 8) s.fx.push({ kind: 'scene', effect: op.effect, sqs, from, to, color: op.color || null, art: op.art || '', svg: op.svg || '', text: op.text || '' });
      break;
    }
    case 'ambient': {
      s.ambient = (s.ambient || []).filter((a) => a.effect !== op.effect).slice(-1);
      s.ambient.push({ effect: op.effect, ttl: op.duration || null });
      break;
    }
    case 'say': {
      const ts = resolveTargets(s, op.target || { self: true }, ctx, false);
      for (const t of ts.slice(0, 2)) s.fx.push({ kind: 'say', sq: sqName(t.x, t.y), text: op.text, mood: op.mood || '' });
      if (!ts.length && op.text) log(s, `💬 ${op.text}`, 'effect');
      break;
    }
    case 'swap': {
      const [a] = resolveTargets(s, op.a, ctx, true);
      const [b] = resolveTargets(s, op.b, ctx, true).filter((q) => !a || q.id !== a.id);
      if (!a || !b) break;
      const as = sqName(a.x, a.y), bs = sqName(b.x, b.y);
      [a.x, b.x] = [b.x, a.x]; [a.y, b.y] = [b.y, a.y];
      s.board[a.y][a.x] = a.id; s.board[b.y][b.x] = b.id;
      s.fx.push({ kind: 'fly', id: a.id, from: as, to: bs, trail: 'sparkle' }, { kind: 'fly', id: b.id, from: bs, to: as, trail: 'sparkle' });
      log(s, `🔄 ${a.name} и ${b.name} меняются местами.`, 'effect');
      break;
    }
    case 'skipTurn': {
      const side = op.side === 'own' ? ctx.owner : ctx.owner === 'n' ? (Math.random() < 0.5 ? 'w' : 'b') : opp(ctx.owner);
      if (side === 'n') break;
      s.skip[side] = Math.min(1, s.skip[side] + 1);
      log(s, `⏸ ${side === 'w' ? 'Белые' : 'Чёрные'} пропустят следующий ход.`, 'effect');
      break;
    }
  }
}

/* ───────────── санитизация эффекта (из ИИ или офлайна) ───────────── */

const OPS = new Set(['message', 'spawn', 'destroy', 'transform', 'buff', 'convert', 'teleport', 'wander', 'terrain', 'clearTerrain', 'delay', 'skipTurn', 'scene', 'ambient', 'say', 'swap']);
const cleanColor = (c) => (typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c.trim()) ? c.trim() : null);
const cleanSq = (v) => (typeof v === 'string' && (v === 'self' || parseSq(v)) ? v.toLowerCase() : null);
const KINDS = new Set(['P', 'N', 'B', 'R', 'Q', 'X']);
const SIDES = new Set(['own', 'enemy', 'neutral', 'white', 'black', 'players', 'any']);

function cleanMove(m) {
  if (!m || typeof m !== 'object') return null;
  let v = [];
  const dirs = Array.isArray(m.dirs) ? m.dirs : m.dirs ? [m.dirs] : [];
  for (const d of dirs) if (DIRS[d]) v.push(...DIRS[d]);
  if (Array.isArray(m.v)) for (const p of m.v) if (Array.isArray(p) && p.length === 2) {
    const dx = clampInt(p[0], -7, 7, 0), dy = clampInt(p[1], -7, 7, 0);
    if (dx || dy) v.push([dx, dy]);
  }
  v = v.slice(0, 24);
  if (!v.length) return null;
  const mode = ['both', 'move', 'capture'].includes(m.mode) ? m.mode : 'both';
  return { v, slide: !!m.slide, max: clampInt(m.max, 1, 7, 7), jump: !!m.jump, mode };
}
const cleanMoves = (a) => (Array.isArray(a) ? a.map(cleanMove).filter(Boolean).slice(0, 6) : []);

function cleanTarget(t) {
  if (!t || typeof t !== 'object') return { pick: 'random', side: 'enemy' };
  const o = {};
  if (t.self) o.self = true;
  if (Array.isArray(t.ids)) o.ids = t.ids.map((x) => str(x, 8)).slice(0, 8);
  if (Array.isArray(t.squares)) o.squares = t.squares.map((x) => str(x, 2)).slice(0, 8);
  if (SIDES.has(t.side)) o.side = t.side;
  if (Array.isArray(t.kinds)) o.kinds = t.kinds.filter((k) => KINDS.has(k));
  if (t.near && typeof t.near === 'object') o.near = { radius: clampInt(t.near.radius, 1, 3, 1), at: str(t.near.at, 2) || undefined, around: str(t.near.around, 8) || undefined };
  if (['all', 'random', 'strongest', 'weakest'].includes(t.pick)) o.pick = t.pick;
  if (t.count != null) o.count = clampInt(t.count, 1, 8, 1);
  return o;
}

function cleanSquares(a) {
  if (!a || typeof a !== 'object') return { zone: 'any', count: 1 };
  const o = {};
  if (Array.isArray(a.squares)) o.squares = a.squares.map((x) => str(x, 2)).slice(0, 8);
  if (a.near && typeof a.near === 'object') o.near = { radius: clampInt(a.near.radius, 1, 3, 1), at: str(a.near.at, 2) || undefined, around: str(a.near.around, 8) || undefined };
  if (['own', 'enemy', 'center', 'edge', 'middle', 'any'].includes(a.zone)) o.zone = a.zone;
  o.count = clampInt(a.count, 1, 8, 1);
  return o;
}

function cleanTrigger(t, depth) {
  if (!t || typeof t !== 'object') return null;
  const when = ['turnEnd', 'capture', 'death'].includes(t.when) ? t.when : 'turnEnd';
  const ops = cleanOps(t.ops, depth + 1);
  if (!ops.length) return null;
  return { when, every: clampInt(t.every, 1, 10, when === 'turnEnd' ? 2 : 1), chance: t.chance != null ? clampNum(t.chance, 0.05, 1, 1) : null, text: str(t.text, 90), ops };
}

export function cleanPiece(d, depth = 0) {
  d = d && typeof d === 'object' ? d : {};
  const kind = KINDS.has(d.kind) ? d.kind : 'X';
  const o = {
    kind, name: str(d.name, 28) || (BASE[kind] ? BASE[kind].name : 'Существо'),
    icon: str(d.icon, 8) || (kind === 'X' && !ART_SET.has(d.art) && !cleanSvg(d.svg) ? '✨' : null), desc: str(d.desc, 220),
    value: clampInt(d.value, 1, 9, BASE[kind] ? BASE[kind].value : 4),
    moves: cleanMoves(d.moves), extra: cleanMoves(d.extraMoves),
    shield: clampInt(d.shield, 0, 3, 0), frozen: clampInt(d.frozen, 0, 3, 0), immune: !!d.immune,
    lifetime: d.lifetime ? clampInt(d.lifetime, 2, 40, 10) : null, disobey: clampNum(d.disobey, 0, 0.6, 0),
    triggers: depth > 1 ? [] : (Array.isArray(d.triggers) ? d.triggers.map((t) => cleanTrigger(t, depth)).filter(Boolean).slice(0, 3) : []),
    art: ART_SET.has(d.art) ? d.art : '', svg: cleanSvg(d.svg), big: !!d.big,
    trail: TRAIL_SET.has(d.trail) ? d.trail : '', attack: STYLE_SET.has(d.attack) ? d.attack : '',
    quotes: Array.isArray(d.quotes) ? d.quotes.map((q) => str(q, 70)).filter(Boolean).slice(0, 5) : [],
  };
  if (kind === 'X' && !o.moves.length) o.moves = [{ v: ALL, slide: false, max: 1, jump: false, mode: 'both' }];
  return o;
}

function cleanOps(ops, depth = 0) {
  if (!Array.isArray(ops) || depth > 2) return [];
  const out = [];
  for (const op of ops.slice(0, 12)) {
    if (!op || !OPS.has(op.op)) continue;
    const o = { op: op.op };
    switch (op.op) {
      case 'message': o.text = str(op.text, 200); break;
      case 'spawn': o.piece = cleanPiece(op.piece, depth); o.owner = ['own', 'enemy', 'neutral'].includes(op.owner) ? op.owner : 'own'; o.at = cleanSquares(op.at); o.count = clampInt(op.count || o.at.count, 1, 4, 1); break;
      case 'destroy': o.target = cleanTarget(op.target); o.verb = str(op.verb, 40); o.style = STYLE_SET.has(op.style) ? op.style : ''; break;
      case 'scene': if (!SCENE_SET.has(op.effect)) continue; o.effect = op.effect; if (op.at) o.at = cleanSquares(op.at); o.from = cleanSq(op.from); o.to = cleanSq(op.to); o.color = cleanColor(op.color); o.art = ART_SET.has(op.art) ? op.art : ''; o.svg = cleanSvg(op.svg); o.text = str(op.text, 60); break;
      case 'ambient': if (!AMB_SET.has(op.effect)) continue; o.effect = op.effect; o.duration = op.duration ? clampInt(op.duration, 2, 40, 10) : 10; break;
      case 'say': o.target = op.target ? cleanTarget(op.target) : { self: true }; o.text = str(op.text, 80); o.mood = ['angry', 'love', 'happy', 'scared', 'evil'].includes(op.mood) ? op.mood : ''; if (!o.text) continue; break;
      case 'swap': o.a = cleanTarget(op.a); o.b = cleanTarget(op.b); break;
      case 'transform': o.target = cleanTarget(op.target); o.piece = cleanPiece(op.piece, depth); break;
      case 'buff':
        o.target = cleanTarget(op.target);
        if (op.shield) o.shield = clampInt(op.shield, 1, 3, 1);
        if (op.frozen) o.frozen = clampInt(op.frozen, 1, 3, 1);
        if (op.immune) o.immune = true;
        if (op.lifetime) o.lifetime = clampInt(op.lifetime, 2, 40, 10);
        if (op.disobey) o.disobey = clampNum(op.disobey, 0.1, 0.6, 0.3);
        if (op.value) o.value = clampInt(op.value, 1, 9, 4);
        o.extraMoves = cleanMoves(op.extraMoves);
        o.addTriggers = depth > 1 ? [] : (Array.isArray(op.addTriggers) ? op.addTriggers.map((t) => cleanTrigger(t, depth)).filter(Boolean).slice(0, 2) : []);
        o.name = str(op.name, 28); o.icon = str(op.icon, 8); o.desc = str(op.desc, 160);
        break;
      case 'convert': o.target = cleanTarget(op.target); o.to = ['own', 'enemy', 'neutral', 'switch'].includes(op.to) ? op.to : 'own'; break;
      case 'teleport': o.target = cleanTarget(op.target); o.to = cleanSquares(op.to); break;
      case 'wander': o.target = op.target ? cleanTarget(op.target) : { self: true }; o.radius = clampInt(op.radius, 1, 3, 1); o.capture = !!op.capture; o.seek = !!op.seek; o.verb = str(op.verb, 30); break;
      case 'terrain': if (!TERRAIN[op.kind]) continue; o.kind = op.kind; o.at = cleanSquares(op.at); o.duration = op.duration ? clampInt(op.duration, 2, 30, 8) : null; break;
      case 'clearTerrain': o.at = cleanSquares(op.at); break;
      case 'delay': o.plies = clampInt(op.plies, 1, 20, 2); o.ops = cleanOps(op.ops, depth + 1); o.label = str(op.label, 140); if (!o.ops.length) continue; break;
      case 'skipTurn': o.side = op.side === 'own' ? 'own' : 'enemy'; break;
    }
    out.push(o);
  }
  return out;
}

export function cleanEffect(e) {
  e = e && typeof e === 'object' ? e : {};
  return { title: str(e.title, 60) || 'Желание исполнено', flavor: str(e.flavor, 260), ops: cleanOps(e.ops) };
}

/* ───────────── описание для ИИ и клиента ───────────── */

export function describeForAI(s) {
  const rows = [];
  for (const p of Object.values(s.pieces)) {
    const extras = [];
    if (p.special && p.desc) extras.push(p.desc);
    if (p.shield) extras.push(`shield ${p.shield}`);
    if (p.frozen) extras.push(`frozen ${p.frozen}`);
    if (p.immune) extras.push('immune');
    if (p.lifetime) extras.push(`lifetime ${p.lifetime}`);
    rows.push(`${p.id} ${sqName(p.x, p.y)} ${p.owner === 'w' ? 'white' : p.owner === 'b' ? 'black' : 'neutral'} ${p.kind} "${p.name}"${extras.length ? ' [' + extras.join('; ') + ']' : ''}`);
  }
  const terr = [];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (s.terrain[y][x]) terr.push(`${sqName(x, y)}:${s.terrain[y][x].kind}`);
  return `Ply ${s.ply}. Side to move after the wish: ${s.turn === 'w' ? 'white' : 'black'}.\nPieces (id square owner kind name):\n${rows.join('\n')}\nTerrain: ${terr.join(', ') || 'none'}`;
}

function describeMoves(p) {
  if (p.kind !== 'X' && !p.extra.length) return '';
  const pats = p.kind === 'X' ? p.moves : p.extra;
  const parts = pats.map((m) => {
    const key = Object.entries(DIRS).find(([, v]) => v.length === m.v.length && v.every((a, i) => a[0] === m.v[i][0] && a[1] === m.v[i][1]));
    const dirN = { orth: 'по прямой', diag: 'по диагонали', all: 'во все стороны', knight: 'буквой «Г»', forward: 'вперёд', back: 'назад', sideways: 'вбок', 'forward-diag': 'вперёд по диагонали', 'back-diag': 'назад по диагонали', camel: 'прыжком 1×3', zebra: 'прыжком 2×3', 'two-orth': 'прыжком на 2 по прямой', 'two-diag': 'прыжком на 2 по диагонали' };
    let t = key ? dirN[key[0]] : 'особым узором';
    if (m.slide) t += m.max < 7 ? ` до ${m.max} кл.` : ' на любое расстояние';
    else t += ' на 1 шаг';
    if (m.jump) t += ', сквозь фигуры';
    if (m.mode === 'move') t += ', без взятия';
    if (m.mode === 'capture') t += ', только взятие';
    return t;
  });
  return (p.kind === 'X' ? 'Ходит: ' : 'Доп. ходы: ') + parts.join('; ') + '.';
}

export function publicState(s) {
  const pieces = Object.values(s.pieces).map((p) => ({
    id: p.id, sq: sqName(p.x, p.y), owner: p.owner, kind: p.kind, name: p.name, icon: p.icon,
    desc: p.desc, value: p.value, shield: p.shield, frozen: p.frozen, immune: p.immune,
    lifetime: p.lifetime, disobey: p.disobey, special: p.special, dashUsed: p.dashUsed,
    moveText: describeMoves(p), art: p.art, svg: p.svg, big: p.big, trail: p.trail, attack: p.attack,
    triggers: p.triggers.map((t) => ({ text: t.text, when: t.when, every: t.every, chance: t.chance })),
  }));
  const terrain = [];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const t = s.terrain[y][x]; if (t) terrain.push({ sq: sqName(x, y), kind: t.kind, ttl: t.ttl }); }
  const legal = {};
  if (s.phase === 'play' && !s.result) {
    for (const l of legalMoves(s, s.turn)) (legal[l.from] = legal[l.from] || []).push({ to: l.to, promo: !!l.m.promo });
  }
  const check = s.phase !== 'over' && findKing(s, s.turn) && inCheck(s, s.turn) ? sqName(findKing(s, s.turn).x, findKing(s, s.turn).y) : null;
  return {
    pieces, terrain, turn: s.turn, ply: s.ply, phase: s.phase, wisher: s.wisher,
    nextWishIn: WISH_EVERY - (s.ply % WISH_EVERY), nextWisher: s.wishCount % 2 === 0 ? 'w' : 'b',
    log: s.log.slice(-80), lastMove: s.lastMove, check, result: s.result, legal, fx: s.fx,
    skip: s.skip, delayed: s.delayed.map((d) => ({ plies: d.plies, label: d.label })), lastWish: s.lastWish,
    terrainInfo: TERRAIN, ambient: s.ambient || [],
  };
}
