// Прогон движка: случайные партии с желаниями из встроенного толкователя.
import { newGame, doMove, legalMoves, applyWish, publicState, cleanEffect } from './engine.js';
import { offlineWish } from './wishes.js';

const WISHES = ['дракон', 'тсундере', 'тетрадь смерти', 'метеор', 'ледниковый период', 'лава', 'великая стена', 'щит', 'клоны',
  'армия', 'зомби', 'ниндзя', 'ангел', 'демон', 'za warudo', 'портал', 'кот', 'собака', 'шпион', 'землетрясение', 'гром',
  'чума', 'единорог', 'бомба', 'годзилла', 'принцесса', 'я выиграл', 'огурец-философ', 'летающая макаронина', 'бабушка с пирожками',
  'неко', 'вампир', 'ведьма', 'волшебник гарри', 'кракен', 'нло', 'робот', 'голем', 'слайм', 'феникс', 'лиса', 'волк', 'змея', 'курица',
  'любовь', 'вечеринка', 'чёрная дыра', 'полный хаос', 'убей ферзя', 'сожги ладью', 'заморозь коня', 'воскреси ферзя', 'скелеты', 'призрак', 'лес'];

let games = 0, plies = 0, wishes = 0;
const results = {};
const titles = new Set();
for (let gi = 0; gi < 60; gi++) {
  const s = newGame();
  let guard = 0;
  while (!s.result && guard++ < 500) {
    if (s.phase === 'wish') {
      const text = WISHES[Math.floor(Math.random() * WISHES.length)];
      const eff = cleanEffect(offlineWish(text, s, s.wisher));
      titles.add(eff.title);
      applyWish(s, s.wisher, text, eff);
      wishes++;
      continue;
    }
    const moves = legalMoves(s, s.turn);
    if (!moves.length) throw new Error('no moves but game not over at ply ' + s.ply);
    const caps = moves.filter((m) => m.m.cap);
    const m = caps.length && Math.random() < 0.5 ? caps[Math.floor(Math.random() * caps.length)] : moves[Math.floor(Math.random() * moves.length)];
    const err = doMove(s, s.turn, m.from, m.to, 'Q');
    if (err) throw new Error('legal move rejected: ' + err + ' ' + m.from + m.to);
    plies++;
    publicState(s);
  }
  games++;
  const k = s.result ? `${s.result.winner || 'draw'}:${s.result.reason}` : 'unfinished';
  results[k] = (results[k] || 0) + 1;
}
console.log({ games, plies, wishes, distinctWishTitles: titles.size, results });
