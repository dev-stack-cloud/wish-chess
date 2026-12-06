import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { newGame, doMove, applyWish, wishTimeout, publicState, log } from './engine.js';
import { interpretWish, aiEnabled } from './wishes.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.resolve(here, '..', 'public');
const PORT = Number(process.env.PORT) || 3000;
const WISH_SECONDS = 120;
const ROOM_TTL_MS = 6 * 60 * 60 * 1000;

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8',
};

process.on('uncaughtException', (e) => console.error('uncaught', e));
process.on('unhandledRejection', (e) => console.error('unhandled', e));

const server = http.createServer((req, res) => {
  let url, p;
  try { url = new URL(req.url, 'http://x'); p = decodeURIComponent(url.pathname); }
  catch { res.writeHead(400, { 'content-type': 'text/plain' }); return res.end('Bad request'); }
  if (p === '/health') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok'); }
  if (p === '/' || !path.extname(p)) p = '/index.html';
  const file = path.resolve(PUBLIC, '.' + p);
  if (!file.startsWith(PUBLIC + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('Не найдено'); }
    const ext = path.extname(file);
    res.writeHead(200, {
      'content-type': MIME[ext] || 'application/octet-stream',
      'cache-control': ['.html', '.css', '.js'].includes(ext) ? 'no-cache' : 'public, max-age=86400',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'same-origin',
    });
    res.end(data);
  });
});

/* ───────────── комнаты ───────────── */

const rooms = new Map();
const code = () => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c; do { c = ''; for (let i = 0; i < 5; i++) c += a[crypto.randomInt(a.length)]; } while (rooms.has(c)); return c; };
const token = () => crypto.randomBytes(16).toString('hex');

function makeRoom(local) {
  const r = { code: code(), local, game: newGame(), seats: { w: null, b: null }, names: { w: '', b: '' }, clients: new Set(), last: Date.now(), timer: null, deadline: null, rematch: new Set(), round: 1 };
  rooms.set(r.code, r);
  return r;
}

function seatOf(r, tok) {
  if (!tok) return null;
  if (r.local && r.seats.w === tok) return 'both';
  if (r.seats.w === tok) return 'w';
  if (r.seats.b === tok) return 'b';
  return null;
}
const controls = (seat, color) => seat === 'both' || seat === color;

function broadcast(r, extra = {}) {
  const st = publicState(r.game);
  const online = { w: false, b: false };
  for (const c of r.clients) { if (c.seat === 'w' || c.seat === 'both') online.w = true; if (c.seat === 'b' || c.seat === 'both') online.b = true; }
  if (r.local) online.b = online.w;
  const payload = {
    t: 'state', room: r.code, local: r.local, game: st, online, joined: { w: !!r.seats.w, b: !!r.seats.b || r.local },
    names: r.names, deadline: r.deadline, now: Date.now(), rematch: [...r.rematch], round: r.round, wishing: r.game.phase === 'resolving' ? r.pendingWish : null, ...extra,
  };
  for (const c of r.clients) send(c.ws, { ...payload, you: c.seat });
  r.game.fx = [];
}

function send(ws, obj) { if (ws.readyState === 1) ws.send(JSON.stringify(obj)); }

function schedule(r) {
  clearTimeout(r.timer); r.timer = null; r.deadline = null;
  const g = r.game;
  if (g.phase === 'wish') {
    r.deadline = Date.now() + WISH_SECONDS * 1000;
    r.timer = setTimeout(() => { if (r.game === g && g.phase === 'wish') { wishTimeout(g); schedule(r); broadcast(r); } }, WISH_SECONDS * 1000);
  }
}

async function resolveWish(r, color, text) {
  const g = r.game;
  g.phase = 'resolving';
  clearTimeout(r.timer); r.timer = null; r.deadline = null;
  r.pendingWish = { by: color, text };
  broadcast(r);
  let effect;
  try { effect = await interpretWish(text, g, color); } catch (e) { console.error(e); effect = { title: 'Желание затерялось', flavor: 'Джинн чихнул, и желание развеялось.', ops: [] }; }
  if (r.game !== g || g.phase !== 'resolving') return;
  applyWish(g, color, text, effect);
  schedule(r);
  broadcast(r, { reveal: true });
}

function handle(c, msg) {
  if (!msg || typeof msg !== 'object') return;
  if (msg.t === 'create') {
    const r = makeRoom(!!msg.local);
    const tok = token();
    r.seats.w = tok;
    r.names.w = cleanName(msg.name);
    join(c, r, tok);
    return;
  }
  if (msg.t === 'join') {
    const r = rooms.get(String(msg.room || '').toUpperCase());
    if (!r) return send(c.ws, { t: 'error', code: 'noroom', msg: 'Комната не найдена или уже закрыта.' });
    let tok = typeof msg.token === 'string' ? msg.token : null;
    if (!seatOf(r, tok)) {
      if (!r.local && !r.seats.b) { tok = token(); r.seats.b = tok; r.names.b = cleanName(msg.name); log(r.game, 'Соперник присоединился. Удачной игры!', 'sys'); }
      else tok = null;
    }
    join(c, r, tok);
    return;
  }
  const r = c.room;
  if (!r) return;
  r.last = Date.now();
  const g = r.game;
  switch (msg.t) {
    case 'move': {
      if (!controls(c.seat, g.turn)) return send(c.ws, { t: 'error', msg: 'Сейчас не ваш ход.' });
      if (!r.local && !r.seats.b) return send(c.ws, { t: 'error', msg: 'Дождитесь соперника.' });
      const err = doMove(g, g.turn, String(msg.from), String(msg.to), String(msg.promo || 'Q'));
      if (err) return send(c.ws, { t: 'error', msg: err });
      schedule(r);
      broadcast(r);
      break;
    }
    case 'wish': {
      if (g.phase !== 'wish' || !controls(c.seat, g.wisher)) return;
      const text = String(msg.text || '').replace(/\s+/g, ' ').trim().slice(0, 200);
      if (!text) return;
      resolveWish(r, g.wisher, text);
      break;
    }
    case 'skipWish': {
      if (g.phase !== 'wish' || !controls(c.seat, g.wisher)) return;
      wishTimeout(g); schedule(r); broadcast(r);
      break;
    }
    case 'typing': {
      if (g.phase !== 'wish' || !controls(c.seat, g.wisher)) return;
      for (const o of r.clients) if (o !== c) send(o.ws, { t: 'typing' });
      break;
    }
    case 'resign': {
      if (g.result || !c.seat) return;
      const loser = c.seat === 'both' ? g.turn : c.seat;
      g.result = { winner: loser === 'w' ? 'b' : 'w', reason: `${loser === 'w' ? 'Белые' : 'Чёрные'} сдались` };
      g.phase = 'over';
      log(g, `${loser === 'w' ? 'Белые' : 'Чёрные'} сдаются.`, 'sys');
      clearTimeout(r.timer); r.deadline = null;
      broadcast(r);
      break;
    }
    case 'rematch': {
      if (!g.result || !c.seat) return;
      if (c.seat === 'both') r.rematch.add('w').add('b'); else r.rematch.add(c.seat);
      if (r.rematch.has('w') && r.rematch.has('b')) {
        r.rematch.clear();
        r.round++;
        if (!r.local) { [r.seats.w, r.seats.b] = [r.seats.b, r.seats.w]; [r.names.w, r.names.b] = [r.names.b, r.names.w]; }
        for (const o of r.clients) o.seat = seatOf(r, o.token);
        r.game = newGame();
        if (!r.local) log(r.game, 'Реванш! Игроки поменялись цветами.', 'sys');
        schedule(r);
      }
      broadcast(r);
      break;
    }
  }
}

const cleanName = (n) => String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20);

function join(c, r, tok) {
  if (c.room) c.room.clients.delete(c);
  c.room = r; c.token = tok; c.seat = seatOf(r, tok);
  r.clients.add(c);
  r.last = Date.now();
  send(c.ws, { t: 'joined', room: r.code, token: tok, seat: c.seat, local: r.local });
  broadcast(r);
}

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4096 });
wss.on('connection', (ws) => {
  const c = { ws, room: null, token: null, seat: null, bucket: 20, at: Date.now() };
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', (data) => {
    const now = Date.now();
    c.bucket = Math.min(20, c.bucket + (now - c.at) / 250); c.at = now;
    if (c.bucket < 1) return;
    c.bucket--;
    let msg; try { msg = JSON.parse(data); } catch { return; }
    try { handle(c, msg); } catch (e) { console.error('handle', e); send(ws, { t: 'error', msg: 'Что-то пошло не так.' }); }
  });
  ws.on('close', () => { if (c.room) { c.room.clients.delete(c); c.room.last = Date.now(); broadcast(c.room); } });
});

setInterval(() => {
  for (const ws of wss.clients) { if (!ws.isAlive) { ws.terminate(); continue; } ws.isAlive = false; ws.ping(); }
  const now = Date.now();
  for (const [k, r] of rooms) if (!r.clients.size && now - r.last > ROOM_TTL_MS) { clearTimeout(r.timer); rooms.delete(k); }
}, 30_000).unref();

server.listen(PORT, () => {
  console.log(`Шахматы желаний: http://localhost:${PORT}  (желания: ${aiEnabled() ? 'Claude, если доступен ANTHROPIC_API_KEY' : 'встроенный толкователь'})`);
});
