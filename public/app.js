import { createFX } from './fx.js';
import { artUrl } from './art.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

const GLYPH = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };
const FILES = 'abcdefgh';
const PASSIVES = [
  { k: 'P', name: 'Пешка', p: 'Штык', d: 'Бьёт не только по диагонали, но и прямо вперёд.' },
  { k: 'N', name: 'Конь', p: 'Неуловимый', d: 'Пешки не могут его взять.' },
  { k: 'B', name: 'Слон', p: 'Паломник', d: 'Может шагнуть на 1 клетку по прямой (без взятия) и сменить цвет поля.' },
  { k: 'R', name: 'Ладья', p: 'Таран', d: 'Перепрыгивает через одну свою фигуру на пути.' },
  { k: 'Q', name: 'Ферзь', p: 'Последний вздох', d: 'Фигура, взявшая ферзя, погибает вместе с ним.' },
  { k: 'K', name: 'Король', p: 'Рывок', d: 'Один раз за партию может пойти на 2 клетки в любую сторону. Неуязвим для желаний.' },
];
const PASSIVE_BY_KIND = Object.fromEntries(PASSIVES.map((p) => [p.k, p]));
const TERRAIN = {
  wall: ['Стена', 'Через неё нельзя пройти и на неё нельзя встать.'],
  lava: ['Лава', 'Фигура, оставшаяся здесь после хода, сгорает. Король сюда не ступит.'],
  ice: ['Лёд', 'Фигура на льду не может ходить.'],
  sanctuary: ['Святая земля', 'Фигуру здесь нельзя взять и нельзя навредить ей желанием.'],
  swamp: ['Топь', 'Фигура в топи ходит только на 1 клетку.'],
};
const IDEAS = [
  'Дракон, который служит мне', 'Тетрадь смерти', 'Пусть мой слон станет цундере', 'Ледниковый период',
  'Za Warudo — остановить время', 'Зомби-апокалипсис', 'Кот на доске', 'Метеоритный дождь', 'Теневые клоны',
  'Шпион в армии врага', 'Бомба в центре доски', 'Годзилла', 'Святая земля вокруг короля', 'Мои пешки — ниндзя',
  'Великая китайская стена', 'Единорог', 'Портал в тыл врага', 'Чума на их пешки',
];

/* ───────────── состояние ───────────── */

let ws = null, wsReady = false, retry = 0;
let room = null, me = null, S = null;
let selected = null, drag = null, infoSq = null;
let pending = null;
let knownIds = new Set();
let lastLogId = 0, lastWishShown = -1, revealOpen = false, overDismissed = false;
let clockOffset = 0, timerInt = null, typingUntil = 0, lastTypingSent = 0;
let sound = localStorage.getItem('wc:sound') !== 'off';
let prevTurnMine = false;

const controls = (c) => me === 'both' || me === c;
const flip = () => me === 'b';
const colorName = (c) => (c === 'w' ? 'Белые' : 'Чёрные');

/* ───────────── сеть ───────────── */

function connect() {
  if (ws && (ws.readyState === 0 || ws.readyState === 1)) return;
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  ws.onopen = () => {
    wsReady = true; retry = 0;
    if (pending) { send(pending); pending = null; }
    else if (room) send({ t: 'join', room, token: localStorage.getItem('wc:' + room), name: myName() });
  };
  ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } onMsg(m); };
  ws.onclose = () => {
    wsReady = false;
    if (!room && !pending) return;
    setStatus('Связь потеряна. Переподключение…');
    setTimeout(connect, Math.min(8000, 500 * 2 ** retry++));
  };
}
function send(obj) { if (wsReady && ws.readyState === 1) ws.send(JSON.stringify(obj)); else { pending = obj; connect(); } }
const myName = () => ($('nameInput').value || localStorage.getItem('wc:name') || '').trim().slice(0, 20);

function onMsg(m) {
  if (m.t === 'joined') {
    room = m.room; me = m.seat;
    if (m.token) localStorage.setItem('wc:' + room, m.token);
    const url = new URL(location.href); url.searchParams.set('r', room); history.replaceState(null, '', url);
    showScreen('game');
    $('roomCode').textContent = room;
    knownIds = new Set(); lastLogId = 0; overDismissed = false;
    return;
  }
  if (m.t === 'state') { onState(m); return; }
  if (m.t === 'typing') { typingUntil = Date.now() + 2500; renderStatus(); setTimeout(renderStatus, 2600); return; }
  if (m.t === 'error') {
    if (m.code === 'noroom') { room = null; goHome(); toast(m.msg); return; }
    toast(m.msg);
  }
}

function onState(m) {
  const prev = S;
  S = m;
  clockOffset = m.now ? Date.now() - m.now : 0;
  if (prev && prev.round !== m.round) { knownIds = new Set(); overDismissed = false; selected = null; }
  me = m.you;
  const g = m.game;
  // звуки
  if (prev && prev.game.ply !== g.ply && g.lastMove) {
    const capture = prev.game.pieces.length > g.pieces.length;
    play(capture ? 'capture' : 'move');
  }
  const mine = g.phase === 'play' && controls(g.turn) && me !== 'both';
  if (mine && !prevTurnMine && prev) play('turn');
  prevTurnMine = mine;
  if (g.phase !== 'play') selected = null;
  if (selected && !(g.legal[selected] && controls(g.turn))) selected = null;
  render();
  playEffects(g);
  fx.setAmbient(g.ambient);
  if (m.reveal && g.lastWish && g.lastWish.id !== lastWishShown) {
    lastWishShown = g.lastWish.id;
    play('wish');
    const showy = (g.fx || []).some((f) => f.kind === 'scene' || f.kind === 'kill');
    clearTimeout(onState.rt);
    onState.rt = setTimeout(() => showReveal(g.lastWish), showy ? 2200 : 300);
  }
}

const fx = createFX(document.querySelector('.board-wrap'));
function playEffects(g) {
  const list = g.fx || [];
  if (!list.length) return;
  for (const f of list) {
    if (!f.sq || f.kind === 'say') continue;
    const d = squares[f.sq]; if (!d) continue;
    const n = el('div', 'fx ' + f.kind); d.appendChild(n);
    setTimeout(() => n.remove(), 1300);
  }
  fx.setFlip(flip());
  fx.play(list, { node: (sq) => squares[sq] && squares[sq].querySelector('.pc') });
}

/* ───────────── экраны ───────────── */

function showScreen(name) {
  $('home').classList.toggle('hidden', name !== 'home');
  $('game').classList.toggle('hidden', name !== 'game');
  if (name === 'home') $('btnInvite').classList.add('hidden');
  window.scrollTo(0, 0);
}
function goHome() {
  room = null; S = null; me = null; pending = null;
  if (ws) { const w = ws; ws = null; wsReady = false; w.onclose = null; w.close(); }
  history.replaceState(null, '', location.pathname);
  showScreen('home');
}

/* ───────────── отрисовка ───────────── */

const boardEl = $('board');
const squares = {};
function buildBoard() {
  boardEl.innerHTML = '';
  for (let r = 7; r >= 0; r--) for (let f = 0; f < 8; f++) {
    const x = flip() ? 7 - f : f, y = flip() ? 7 - r : r;
    const sq = FILES[x] + (y + 1);
    const d = el('div', 'sq ' + ((x + y) % 2 ? 'l' : 'd'));
    d.dataset.sq = sq;
    squares[sq] = d;
    boardEl.appendChild(d);
  }
  boardEl.dataset.flip = flip() ? '1' : '0';
}

const pieceSrc = (owner, kind) => `/pieces/${owner === 'b' ? 'b' : 'w'}${kind}.svg`;
function pieceNode(p, extraCls = '') {
  const n = el('div', `pc ${p.owner}${p.special ? ' special' : ''}${p.frozen ? ' frozen' : ''} ${extraCls}`);
  const art = p.art || p.svg ? artUrl(p.art, p.svg) : p.kind === 'X' || p.owner === 'n' ? artUrl('spirit') : null;
  if (art) {
    n.classList.add('has-art');
    if (p.big) n.classList.add('big');
    n.appendChild(el('div', 'base'));
    const im = el('img', 'sprite'); im.src = art; im.alt = ''; im.draggable = false;
    n.appendChild(im);
    if (!p.art && !p.svg && p.icon) n.appendChild(el('div', 'emo', p.icon));
    if (p.kind !== 'X' && GLYPH[p.kind]) { const k = el('div', 'kind'); k.style.backgroundImage = `url(${pieceSrc(p.owner === 'n' ? 'w' : p.owner, p.kind)})`; n.appendChild(k); }
  } else {
    const img = el('div', 'img');
    img.style.backgroundImage = `url(${pieceSrc(p.owner, p.kind)})`;
    n.appendChild(img);
    if (p.icon) n.appendChild(el('div', 'emo', p.icon));
  }
  const b = [];
  if (p.shield) b.push('🛡' + (p.shield > 1 ? p.shield : ''));
  if (p.frozen) b.push('❄');
  if (p.immune) b.push('✦');
  if (p.lifetime) b.push('⌛' + p.lifetime);
  if (b.length) { const bd = el('div', 'bdg'); for (const t of b) bd.appendChild(el('span', '', t)); n.appendChild(bd); }
  return n;
}

function render() {
  if (!S) return;
  const g = S.game;
  if (boardEl.dataset.flip !== (flip() ? '1' : '0') || !boardEl.children.length) buildBoard();
  const bySq = Object.fromEntries(g.pieces.map((p) => [p.sq, p]));
  const terr = Object.fromEntries(g.terrain.map((t) => [t.sq, t]));
  const legalTargets = selected && g.legal[selected] ? g.legal[selected] : [];
  const tset = new Map(legalTargets.map((m) => [m.to, m]));
  const canAct = g.phase === 'play' && controls(g.turn) && (S.joined.b || S.local);
  const newIds = new Set();
  for (const sq in squares) {
    const d = squares[sq];
    d.replaceChildren();
    const x = FILES.indexOf(sq[0]), y = +sq[1] - 1;
    const p = bySq[sq];
    const cls = ['sq', (x + y) % 2 ? 'l' : 'd'];
    if (g.lastMove && (g.lastMove.from === sq || g.lastMove.to === sq)) cls.push('last');
    if (selected === sq) cls.push('sel');
    if (g.check === sq) cls.push('check');
    if (tset.has(sq)) cls.push(p ? 'cap' : 'move');
    if (canAct && g.legal[sq]) cls.push('mine');
    if (drag && drag.from === sq && drag.ghost) cls.push('dragging');
    d.className = cls.join(' ');
    const t = terr[sq];
    if (t) { const tn = el('div', 'terrain ' + t.kind); if (t.ttl) tn.appendChild(el('span', 'ttl', t.ttl)); d.appendChild(tn); }
    const fileEdge = flip() ? y === 7 : y === 0, rankEdge = flip() ? x === 7 : x === 0;
    if (rankEdge) d.appendChild(el('span', 'coord rank', String(y + 1)));
    if (fileEdge) d.appendChild(el('span', 'coord file', sq[0]));
    if (p) {
      d.appendChild(pieceNode(p, knownIds.size && !knownIds.has(p.id) ? 'appear' : ''));
      newIds.add(p.id);
    }
  }
  knownIds = newIds;
  animateLastMove(g, bySq);
  renderBars(); renderStatus(); renderWishCard(); renderLog(); renderInfo(); renderOverlay();
}

// Плавный сдвиг фигуры с поля from на поле to после нового хода.
let animatedMove = null, animReady = false;
function animateLastMove(g, bySq) {
  const lm = g.lastMove;
  const key = lm ? `${g.ply}:${lm.from}:${lm.to}` : null;
  if (!animReady) { animReady = true; animatedMove = key; return; }
  if (!lm || key === animatedMove) return;
  animatedMove = key;
  if (lm.from === lm.to || !bySq[lm.to]) return;
  if ((g.fx || []).some((f) => f.kind === 'fly' && f.to === lm.to)) return;
  const node = squares[lm.to] && squares[lm.to].querySelector('.pc');
  if (!node) return;
  const fx = FILES.indexOf(lm.from[0]), fy = +lm.from[1] - 1, tx = FILES.indexOf(lm.to[0]), ty = +lm.to[1] - 1;
  const s = flip() ? -1 : 1;
  const dx = (fx - tx) * s * 100, dy = -(fy - ty) * s * 100;
  if (Math.abs(dx) > 800 || Math.abs(dy) > 800) return;
  node.style.transform = `translate(${dx}%, ${dy}%)`;
  node.getBoundingClientRect();
  node.classList.add('moving');
  node.style.transform = '';
  setTimeout(() => node.classList.remove('moving'), 200);
}

function renderBars() {
  const g = S.game;
  const top = flip() ? 'w' : 'b', bottom = opp(top);
  $('btnInvite').classList.toggle('hidden', !!S.local);
  for (const [id, c] of [['barTop', top], ['barBottom', bottom]]) {
    const bar = $(id);
    bar.replaceChildren();
    bar.className = 'player-bar ' + c;
    const wishing = (g.phase === 'wish' || g.phase === 'resolving') && g.wisher === c;
    const active = !g.result && ((g.phase === 'play' && g.turn === c) || wishing);
    bar.classList.toggle('active', active);
    const ava = el('div', 'ava ' + c);
    const img = el('img'); img.src = pieceSrc(c, 'K'); img.alt = ''; ava.appendChild(img);
    bar.appendChild(ava);
    const nm = el('div', 'who');
    nm.appendChild(el('div', 'pname', S.local ? colorName(c) : S.names[c] || (controls(c) ? 'Вы' : me ? 'Соперник' : 'Игрок')));
    const tag = S.local ? 'за одним экраном' : controls(c) ? `${colorName(c)} · вы` : colorName(c);
    nm.appendChild(el('div', 'ptag', tag));
    bar.appendChild(nm);
    const right = el('div', 'right');
    if (!S.local) {
      const on = S.online[c];
      const joined = c === 'w' ? S.joined.w : S.joined.b;
      const o = el('div', 'online' + (on ? ' on' : ''));
      o.appendChild(el('i'));
      o.appendChild(document.createTextNode(on ? 'в сети' : joined ? 'не в сети' : 'ждём'));
      right.appendChild(o);
    }
    const win = g.result && g.result.winner === c;
    right.appendChild(el('div', 'turn', win ? '🏆' : wishing ? '✨ желание' : active ? (g.check && g.turn === c ? 'шах!' : 'ход') : '—'));
    bar.appendChild(right);
  }
}
const opp = (c) => (c === 'w' ? 'b' : 'w');

function plural(n, a, b, c) { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c; }

function setStatus(main, sub) {
  const s = $('statusLine');
  s.replaceChildren(document.createTextNode(main));
  if (sub) s.appendChild(el('small', '', sub));
}

function renderStatus() {
  if (!S) return;
  const g = S.game;
  let main = '', sub = '';
  if (g.result) {
    main = g.result.winner ? (S.local ? `${colorName(g.result.winner)} победили` : controls(g.result.winner) ? 'Вы победили!' : me ? 'Вы проиграли' : `${colorName(g.result.winner)} победили`) : 'Ничья';
    sub = g.result.reason;
  } else if (!S.local && !S.joined.b) {
    main = 'Ждём соперника'; sub = 'Отправьте другу ссылку-приглашение.';
  } else if (g.phase === 'wish') {
    if (controls(g.wisher)) { main = S.local ? `${colorName(g.wisher)} загадывают желание` : 'Ваше желание!'; sub = 'Напишите что угодно — джинн исполнит.'; }
    else { main = 'Соперник загадывает желание'; sub = Date.now() < typingUntil ? 'печатает…' : 'Ждём…'; }
  } else if (g.phase === 'resolving') {
    main = 'Джинн исполняет желание…';
  } else {
    main = S.local ? `Ход ${g.turn === 'w' ? 'белых' : 'чёрных'}` : controls(g.turn) ? 'Ваш ход' : me ? 'Ход соперника' : `Ход ${g.turn === 'w' ? 'белых' : 'чёрных'}`;
    if (g.check) sub = 'Шах!';
    if (!me && !S.local) sub = 'Вы наблюдаете за партией.';
  }
  setStatus(main, sub);
  const pips = $('pips');
  pips.replaceChildren();
  const done = g.phase === 'wish' || g.phase === 'resolving' ? 5 : 5 - g.nextWishIn;
  for (let i = 0; i < 5; i++) pips.appendChild(el('i', i < done ? 'on' : ''));
  const who = g.phase === 'wish' || g.phase === 'resolving' ? g.wisher : g.nextWisher;
  $('wishNext').textContent = g.result ? '' : g.phase === 'wish' || g.phase === 'resolving'
    ? `Желание ${who === 'w' ? 'белых' : 'чёрных'}`
    : `Желание через ${g.nextWishIn} ${plural(g.nextWishIn, 'ход', 'хода', 'ходов')} · ${who === 'w' ? 'белые' : 'чёрные'}`;
  const live = S.local || S.joined.b;
  document.title = !live ? 'Шахматы желаний' : g.phase === 'play' && controls(g.turn) && !g.result && me !== 'both' ? '● Ваш ход — Шахматы желаний' : g.phase === 'wish' && controls(g.wisher) && me !== 'both' ? '✨ Ваше желание — Шахматы желаний' : 'Шахматы желаний';
}

function renderWishCard() {
  const g = S.game;
  const show = g.phase === 'wish' && controls(g.wisher) && !g.result;
  const card = $('wishCard');
  const was = !card.classList.contains('hidden');
  card.classList.toggle('hidden', !show);
  document.body.classList.toggle('has-sheet', show);
  clearInterval(timerInt);
  if (!show) return;
  card.querySelector('h3').textContent = S.local ? `✨ Желание ${g.wisher === 'w' ? 'белых' : 'чёрных'}` : '✨ Ваше желание';
  if (!was) {
    $('wishText').value = '';
    const ideas = $('ideas'); ideas.replaceChildren();
    const pick = [...IDEAS].sort(() => Math.random() - 0.5).slice(0, 5);
    for (const t of pick) { const b = el('button', '', t); b.type = 'button'; b.onclick = () => { $('wishText').value = t; $('wishText').focus(); }; ideas.appendChild(b); }
    setTimeout(() => {
      if (innerWidth >= 600 && innerWidth < 900 && innerHeight > innerWidth) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (matchMedia('(hover: hover)').matches) $('wishText').focus({ preventScroll: true });
    }, 50);
    $('btnWish').disabled = false;
  }
  const tick = () => {
    const left = Math.max(0, Math.round(((S.deadline || 0) - (Date.now() - clockOffset)) / 1000));
    $('wishTimer').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  };
  tick(); timerInt = setInterval(tick, 500);
}

function renderLog() {
  const g = S.game;
  const last = g.log.length ? g.log[g.log.length - 1].id : 0;
  if (last === lastLogId) return;
  lastLogId = last;
  const ol = $('log');
  const nearBottom = ol.scrollHeight - ol.scrollTop - ol.clientHeight < 60;
  ol.replaceChildren();
  for (const l of g.log) ol.appendChild(el('li', l.kind, l.text));
  if (nearBottom || true) ol.scrollTop = ol.scrollHeight;
}

function renderInfo() {
  const box = $('infoCard');
  box.replaceChildren();
  const g = S && S.game;
  const p = g && infoSq ? g.pieces.find((q) => q.sq === infoSq) : null;
  const t = g && infoSq ? g.terrain.find((q) => q.sq === infoSq) : null;
  if (!p && !t) { box.appendChild(el('div', 'info-empty', 'Нажмите на фигуру или клетку, чтобы узнать о ней.')); return; }
  if (p) {
    const head = el('div', 'info-head');
    const ic = el('div', 'ic'); ic.appendChild(pieceNode(p)); head.appendChild(ic);
    const h = el('div');
    h.appendChild(el('h4', '', p.name));
    h.appendChild(el('div', 'owner', `${p.owner === 'n' ? 'Ничейная сила хаоса' : p.owner === 'w' ? 'Белые' : 'Чёрные'} · ${p.sq}`));
    head.appendChild(h);
    box.appendChild(head);
    const body = el('div', 'info-body');
    const base = PASSIVE_BY_KIND[p.kind];
    if (base) {
      const line = el('div'); line.appendChild(el('span', 'tag', base.p)); line.appendChild(document.createTextNode(base.d)); body.appendChild(line);
      if (p.kind === 'K' && p.dashUsed) body.appendChild(el('div', '', 'Рывок уже использован.'));
    }
    if (p.desc && (p.special || p.kind === 'X')) body.appendChild(el('div', '', p.desc));
    if (p.moveText) body.appendChild(el('div', '', p.moveText));
    for (const tr of p.triggers || []) {
      const when = tr.when === 'capture' ? 'при взятии' : tr.when === 'death' ? 'при гибели' : tr.every > 1 ? `каждые ${tr.every} ${plural(tr.every, 'ход', 'хода', 'ходов')}` : 'каждый ход';
      const line = el('div'); line.appendChild(el('span', 'tag', when)); line.appendChild(document.createTextNode((tr.text || 'особое действие') + (tr.chance && tr.chance < 1 ? ` (шанс ${Math.round(tr.chance * 100)}%)` : '')));
      body.appendChild(line);
    }
    const st = el('div', 'stat');
    if (p.shield) st.appendChild(el('span', '', `🛡 щит: ${p.shield}`));
    if (p.frozen) st.appendChild(el('span', '', `❄ заморожен: ${p.frozen}`));
    if (p.immune) st.appendChild(el('span', '', '✦ неуязвим'));
    if (p.lifetime) st.appendChild(el('span', '', `⌛ исчезнет через ${p.lifetime}`));
    if (p.disobey) st.appendChild(el('span', '', `😤 своенравие ${Math.round(p.disobey * 100)}%`));
    if (st.children.length) body.appendChild(st);
    box.appendChild(body);
  }
  if (t) {
    const [n, d] = TERRAIN[t.kind] || [t.kind, ''];
    const body = el('div', 'info-body');
    const line = el('div'); line.appendChild(el('span', 'tag', n)); line.appendChild(document.createTextNode(d + (t.ttl ? ` Исчезнет через ${t.ttl} ${plural(t.ttl, 'ход', 'хода', 'ходов')}.` : ''))); body.appendChild(line);
    box.appendChild(body);
  }
}

/* ───────────── оверлей ───────────── */

function overlay(build) {
  const ov = $('overlay');
  ov.replaceChildren();
  if (!build) { ov.classList.add('hidden'); return; }
  ov.classList.remove('hidden');
  ov.appendChild(build());
}

function renderOverlay() {
  if (revealOpen) return;
  const g = S.game;
  if (g.result && !overDismissed) return overlay(() => overBox());
  if (!S.local && !S.joined.b && me === 'w') return overlay(() => inviteBox());
  if (g.phase === 'resolving') return overlay(() => {
    const b = el('div', 'ov-box');
    b.appendChild(el('div', 'genie', '🧞'));
    b.appendChild(el('h2', 'dots', 'Джинн исполняет желание'));
    if (S.wishing) b.appendChild(el('div', 'wish-quote', `«${S.wishing.text}»`));
    b.appendChild(el('p', '', S.wishing ? `Желание ${S.wishing.by === 'w' ? 'белых' : 'чёрных'}` : ''));
    return b;
  });
  overlay(null);
}

function inviteBox() {
  const b = el('div', 'ov-box');
  b.appendChild(el('div', 'big-icon', '✉️'));
  b.appendChild(el('h2', '', 'Пригласите друга'));
  b.appendChild(el('p', '', 'Отправьте эту ссылку сопернику. Партия начнётся, как только он откроет её. Вы играете белыми.'));
  const lb = el('div', 'linkbox');
  const inp = el('input'); inp.readOnly = true; inp.value = inviteLink(); inp.onclick = () => inp.select();
  const btn = el('button', 'btn primary small', 'Копировать'); btn.onclick = copyInvite;
  lb.append(inp, btn); b.appendChild(lb);
  if (navigator.share) { const s = el('button', 'btn ghost small', 'Поделиться…'); s.style.marginTop = '8px'; s.onclick = () => navigator.share({ title: 'Шахматы желаний', text: 'Сыграем в шахматы желаний?', url: inviteLink() }).catch(() => {}); b.appendChild(s); }
  return b;
}

function overBox() {
  const g = S.game;
  const b = el('div', 'ov-box reveal');
  const win = g.result.winner;
  const iWon = win && controls(win) && !S.local;
  const icon = el('div', 'big-icon');
  if (!win) icon.textContent = '🤝';
  else if (S.local || !me) { const im = el('img'); im.src = pieceSrc(win, 'K'); im.alt = ''; icon.appendChild(im); }
  else icon.textContent = iWon ? '🏆' : '🏳️';
  b.appendChild(icon);
  b.appendChild(el('h2', '', !win ? 'Ничья' : S.local ? `${colorName(win)} победили` : iWon ? 'Победа!' : me ? 'Поражение' : `${colorName(win)} победили`));
  b.appendChild(el('p', '', g.result.reason));
  const row = el('div', 'row');
  if (me) {
    const mineAsked = S.rematch.includes(me) || (me === 'both' && S.rematch.length);
    const otherAsked = S.rematch.some((c) => !controls(c));
    const r = el('button', 'btn primary', mineAsked ? 'Ждём соперника…' : otherAsked ? 'Принять реванш' : 'Реванш');
    r.disabled = !!mineAsked;
    r.onclick = () => send({ t: 'rematch' });
    row.appendChild(r);
  }
  const v = el('button', 'btn ghost', 'Посмотреть доску');
  v.onclick = () => { overDismissed = true; overlay(null); };
  row.appendChild(v);
  b.appendChild(row);
  return b;
}

function showReveal(w) {
  revealOpen = true;
  overlay(() => {
    const b = el('div', 'ov-box reveal');
    b.appendChild(el('div', 'kicker', `✨ Желание ${w.by === 'w' ? 'белых' : 'чёрных'}`));
    b.appendChild(el('div', 'wish-quote', `«${w.text}»`));
    if (w.hero && (w.hero.art || w.hero.svg)) { const im = el('img', 'hero-art'); im.src = artUrl(w.hero.art, w.hero.svg); im.alt = ''; b.appendChild(im); }
    b.appendChild(el('div', 'reveal-title', w.title));
    if (w.flavor) b.appendChild(el('p', '', w.flavor));
    const ok = el('button', 'btn primary', 'К доске'); ok.onclick = closeReveal;
    b.appendChild(ok);
    return b;
  });
  clearTimeout(showReveal.t);
  showReveal.t = setTimeout(closeReveal, 7000);
}
function closeReveal() { if (!revealOpen) return; revealOpen = false; clearTimeout(showReveal.t); renderOverlay(); }

/* ───────────── взаимодействие с доской ───────────── */

function squareFromPoint(x, y) {
  const t = document.elementFromPoint(x, y);
  const s = t && t.closest && t.closest('.sq');
  return s ? s.dataset.sq : null;
}

boardEl.addEventListener('pointerdown', (e) => {
  if (!S || e.button > 0) return;
  const sqEl = e.target.closest('.sq'); if (!sqEl) return;
  const sq = sqEl.dataset.sq;
  const g = S.game;
  const canAct = g.phase === 'play' && controls(g.turn) && (S.joined.b || S.local) && !g.result;
  if (g.pieces.some((p) => p.sq === sq) || g.terrain.some((t) => t.sq === sq)) { infoSq = sq; renderInfo(); }
  if (!canAct) return;
  if (selected && (g.legal[selected] || []).some((m) => m.to === sq)) { tryMove(selected, sq); return; }
  if (g.legal[sq]) {
    selected = sq;
    drag = { from: sq, x: e.clientX, y: e.clientY, ghost: null, id: e.pointerId };
    render();
    e.preventDefault();
    return;
  }
  selected = null; render();
});

window.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.ghost) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
    const p = S.game.pieces.find((q) => q.sq === drag.from); if (!p) return;
    const size = squares[drag.from].getBoundingClientRect().width;
    const gh = el('div', 'drag-ghost'); gh.style.width = gh.style.height = size + 'px'; gh.style.containerType = 'size';
    gh.appendChild(pieceNode(p)); document.body.appendChild(gh);
    drag.ghost = gh;
    squares[drag.from].classList.add('dragging');
  }
  drag.ghost.style.left = e.clientX + 'px';
  drag.ghost.style.top = e.clientY + 'px';
  const over = squareFromPoint(e.clientX, e.clientY);
  for (const s in squares) squares[s].classList.toggle('hover-target', s === over && (S.game.legal[drag.from] || []).some((m) => m.to === s));
});

window.addEventListener('pointerup', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag; drag = null;
  for (const s in squares) squares[s].classList.remove('hover-target', 'dragging');
  if (!d.ghost) return;
  d.ghost.remove();
  const to = squareFromPoint(e.clientX, e.clientY);
  if (to && to !== d.from && (S.game.legal[d.from] || []).some((m) => m.to === to)) tryMove(d.from, to);
  else render();
});
window.addEventListener('pointercancel', () => { if (drag && drag.ghost) drag.ghost.remove(); drag = null; if (S) render(); });

function tryMove(from, to) {
  const m = (S.game.legal[from] || []).find((x) => x.to === to);
  if (!m) return;
  selected = null;
  if (m.promo) return askPromo((k) => send({ t: 'move', from, to, promo: k }));
  send({ t: 'move', from, to });
  render();
}

function askPromo(cb) {
  const row = $('promoRow'); row.replaceChildren();
  const c = S.game.turn;
  for (const k of ['Q', 'R', 'B', 'N']) {
    const b = el('button');
    b.appendChild(pieceNode({ kind: k, owner: c }));
    b.onclick = () => { $('promoModal').classList.add('hidden'); cb(k); };
    row.appendChild(b);
  }
  $('promoModal').classList.remove('hidden');
}

/* ───────────── звук ───────────── */

let actx = null;
function play(kind) {
  if (!sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const now = actx.currentTime;
    const tone = (f, t0, dur, type = 'sine', vol = 0.12) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.setValueAtTime(f, now + t0);
      g.gain.setValueAtTime(0, now + t0); g.gain.linearRampToValueAtTime(vol, now + t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, now + t0 + dur);
      o.connect(g).connect(actx.destination); o.start(now + t0); o.stop(now + t0 + dur + 0.05);
    };
    if (kind === 'move') { tone(520, 0, 0.08, 'triangle', 0.1); tone(260, 0.01, 0.1, 'sine', 0.08); }
    if (kind === 'capture') { tone(180, 0, 0.18, 'triangle', 0.16); tone(120, 0.02, 0.2, 'sine', 0.12); }
    if (kind === 'turn') tone(880, 0, 0.12, 'sine', 0.05);
    if (kind === 'wish') [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.5, 'sine', 0.07));
  } catch { /* звук недоступен */ }
}
function setSoundIcon() { $('btnSound').textContent = sound ? '🔊' : '🔇'; }

/* ───────────── прочее ───────────── */

function inviteLink() { return `${location.origin}${location.pathname}?r=${room}`; }
async function copyInvite() {
  try { await navigator.clipboard.writeText(inviteLink()); toast('Ссылка скопирована — отправьте её другу'); }
  catch { prompt('Скопируйте ссылку:', inviteLink()); }
}

let toastT;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hidden'), 3200);
}

function fillPassives(target) {
  target.replaceChildren();
  for (const p of PASSIVES) {
    const d = el('div', 'passive');
    const im = el('img'); im.src = pieceSrc('w', p.k); im.alt = ''; d.appendChild(im);
    const t = el('div');
    const h = el('h4', '', p.name + ' · '); h.appendChild(el('span', '', p.p)); t.appendChild(h);
    t.appendChild(el('p', '', p.d));
    d.appendChild(t); target.appendChild(d);
  }
}

// Декоративная доска на главной: середина партии с парой «желаний».
function buildHero() {
  const box = $('heroBoard');
  const pos = {
    a8: 'bR', c8: 'bB', e8: 'bK', f8: 'bB', h8: 'bR', a7: 'bP', b7: 'bP', c7: 'bP', f7: 'bP', g7: 'bP', h7: 'bP',
    c6: 'bN', d6: 'bP', e5: 'bP', f6: 'X:dragon:b', c4: 'wB', e4: 'wP', d4: 'X:girl:w', f3: 'wN', h5: 'X:kaiju:n',
    a2: 'wP', b2: 'wP', c2: 'wP', f2: 'wP', g2: 'wP', h2: 'wP', a1: 'wR', c1: 'wB', d1: 'wQ', e1: 'wK', h1: 'wR',
  };
  const terr = { d5: 'lava', g5: 'ice' };
  for (let r = 7; r >= 0; r--) for (let f = 0; f < 8; f++) {
    const sq = FILES[f] + (r + 1);
    const d = el('div', 'sq ' + ((f + r) % 2 ? 'l' : 'd'));
    if (sq === 'f3' || sq === 'g1') d.classList.add('last');
    if (terr[sq]) d.appendChild(el('div', 'terrain ' + terr[sq]));
    if (f === 0) d.appendChild(el('span', 'coord rank', String(r + 1)));
    if (r === 0) d.appendChild(el('span', 'coord file', FILES[f]));
    const v = pos[sq];
    if (v) {
      const [a, icon, o] = v.split(':');
      d.appendChild(a === 'X' ? pieceNode({ kind: 'X', owner: o, art: icon, big: icon !== 'girl' }) : pieceNode({ kind: v[1], owner: v[0] }));
    }
    box.appendChild(d);
  }
}

function startGame(local) {
  const name = myName();
  if (name) localStorage.setItem('wc:name', name);
  room = null;
  send({ t: 'create', local, name });
}

function init() {
  buildHero();
  fillPassives($('passiveGrid'));
  fillPassives($('rulesPassives'));
  const tl = $('terrainList');
  for (const [k, [n, d]] of Object.entries(TERRAIN)) {
    const li = el('li'); const sw = el('span', 'sw'); sw.appendChild(el('div', 'terrain ' + k)); li.appendChild(sw);
    const tx = el('span'); tx.appendChild(el('b', '', n + '. ')); tx.appendChild(document.createTextNode(d)); li.appendChild(tx);
    tl.appendChild(li);
  }
  $('nameInput').value = localStorage.getItem('wc:name') || '';
  $('btnOnline').onclick = () => startGame(false);
  $('btnLocal').onclick = () => startGame(true);
  $('toHome').onclick = goHome;
  $('btnInvite').onclick = copyInvite;
  $('btnRules').onclick = () => $('rulesModal').classList.remove('hidden');
  $('btnSound').onclick = () => { sound = !sound; localStorage.setItem('wc:sound', sound ? 'on' : 'off'); setSoundIcon(); if (sound) play('turn'); };
  setSoundIcon();
  for (const m of document.querySelectorAll('.modal')) {
    m.addEventListener('click', (e) => { if (e.target === m || e.target.hasAttribute('data-close')) { if (m.id !== 'promoModal') m.classList.add('hidden'); } });
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { $('rulesModal').classList.add('hidden'); closeReveal(); if (selected) { selected = null; render(); } } });

  $('btnWish').onclick = () => {
    const text = $('wishText').value.trim();
    if (!text) { toast('Напишите желание'); $('wishText').focus(); return; }
    $('btnWish').disabled = true;
    send({ t: 'wish', text });
  };
  $('wishText').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('btnWish').click(); } });
  $('wishText').addEventListener('input', () => { if (Date.now() - lastTypingSent > 1500) { lastTypingSent = Date.now(); send({ t: 'typing' }); } });
  $('btnSkipWish').onclick = () => send({ t: 'skipWish' });

  let resignArmed = false, resignT;
  $('btnResign').onclick = () => {
    if (!S || S.game.result || !me) return;
    const label = (t) => { $('btnResign').lastChild.textContent = ' ' + t; };
    if (!resignArmed) { resignArmed = true; label('Точно сдаться?'); resignT = setTimeout(() => { resignArmed = false; label('Сдаться'); }, 3000); return; }
    clearTimeout(resignT); resignArmed = false; label('Сдаться');
    send({ t: 'resign' });
  };

  const r = new URLSearchParams(location.search).get('r');
  if (r) { room = r.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8); showScreen('game'); setStatus('Подключение…'); connect(); }
}

init();
