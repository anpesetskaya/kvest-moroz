/* СЕРВЕР без внешних библиотек. Node 22.13+.   DEMO=1 node server/server.mjs
   Платный квест собирается здесь и отдаётся только по токену доступа. Имён детей сервер не получает и не хранит.
   Переменные: PORT, DB, DEMO=1 (демо-оплата), PRICE_ONE, PRICE_TEAM, PRICE_CODE, CONTACT, FEEDBACK_TG */
import http from 'node:http';
import {readFileSync, existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {randomBytes} from 'node:crypto';
import path from 'node:path';
import {openDb, hash, normal, redeem, issue, allow, count, note } from './store.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url);
const PLACES = require('../data/places.js'), TASKS = require('../data/tasks.js'), THEME = require('../data/theme-newyear.js'), EX = require('../data/examples.js'), Engine = require('../js/engine.js');
const E = process.env, DEMO = E.DEMO === '1', db = openDb(E.DB || path.join(ROOT, 'server', 'data.sqlite'));
const prices = {one: +E.PRICE_ONE || 490, team: +E.PRICE_TEAM || 690, code: +E.PRICE_CODE || 390, pack: 30};

/* браузер получает места без загадок и вместо движка заглушку */
const pub = PLACES.map(p => { const o = {}; for (const k of ['id', 'word', 'name', 'own', 'near', 'hide', 'gift', 'hint', ...(TASKS.starters.includes(p.id) ? ['r3', 'r5', 'r7', 'r10'] : [])]) if (p[k] !== undefined) o[k] = p[k]; return o; });
const made = {
  '/config.js': `var CONFIG=${JSON.stringify({api: '/api', demo: DEMO, prices, contact: E.CONTACT || '', feedback: E.FEEDBACK_TG || ''})};`,
  '/data/places.js': `var PLACES=${JSON.stringify(pub)};`,
  '/js/engine.js': `var Engine={place:{},ABC:${JSON.stringify(Engine.ABC)}};PLACES.forEach(function(p){Engine.place[p.id]=p});`
};
const FILES = ['/index.html', '/sw.js', '/css/fonts.css', '/css/app.css', '/data/tasks.js', '/data/theme-newyear.js', '/data/examples.js', '/js/icons.js', '/js/figart.js', '/js/art.js', '/js/view.js', '/js/pdf.js', '/js/api.js', '/js/app.js'];
const MIME = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css'};
const HEAD = {'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-cache', 'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:"};

class Bad extends Error { constructor(m, code = 400) { super(m); this.code = code; } }
const ids = PLACES.map(p => p.id), likes = THEME.interests.map(x => x.id), praise = THEME.praise.map(x => x.id);
/* из анкеты берём только известные значения, вместо имён всегда метки */
function tidy(x) {
  if (!x || !Array.isArray(x.kids) || !Array.isArray(x.places)) throw new Bad('Анкета заполнена не полностью.');
  const kids = x.kids.slice(0, TASKS.maxKids).map((k, i) => { if (!TASKS.bands[k && k.band]) throw new Bad('Не указан возраст.'); return {name: `⟦${i}⟧`, band: +k.band}; });
  const pick = (a, ok, n) => (Array.isArray(a) ? a : []).filter(v => ok.includes(v)).slice(0, n);
  if (!kids.length) throw new Bad('Нет ни одного ребёнка.');
  return {kids, interests: pick(x.interests, likes, 2), pet: x.pet ? '⟦p⟧' : '', petKind: ['cat', 'dog'].includes(x.petKind) ? x.petKind : 'other', printer: !!x.printer, places: pick(x.places, ids, 8), gift: ids.includes(x.gift) ? x.gift : '', gifts: x.gifts === 'own' ? 'own' : 'one', big: !!x.big,
    first: ids.includes(x.first) ? x.first : '', praise: {ids: pick(x.praise && x.praise.ids, praise, 3), text: x.praise && x.praise.text ? '⟦h⟧' : ''}, seed: Math.abs(x.seed | 0) || 1};
}
function build(fn) { try { return fn(); } catch (e) { throw new Bad(e.message, 422); } }
const EVENT = new RegExp('^(letter_created|quest_continue|quest_direct|form_done|pay_open|paid|quest_done|(hint|answer)_(' + Object.keys(THEME.tasks).join('|') + '))$');

const api = {
  preview(b) { const q = build(() => Engine.build(tidy(b.input))), s = q.steps.slice(0, 3); return {quest: {...q, path: [], owners: {}, report: null, final: null, steps: s, cards: s.slice(1)}}; },
  quest(b) { const x = tidy(b.input); allow(db, b.token, x.kids.length, 'build'); return {quest: build(() => Engine.build(x))}; },
  edit(b) {
    const q = b.quest; if (!q || !q.input || !Array.isArray(q.steps) || !['swap', 'drop'].includes(b.op)) throw new Bad('Непонятная правка.');
    allow(db, b.token, q.input.kids.length, 'edit');
    const r = build(() => Engine.check(q)); if (!r.ok) throw new Bad('квест повреждён, соберите его заново', 422);
    return {quest: build(() => Engine.edit(q, b.op, b.n | 0))};
  },
  example(b) { if (!Object.hasOwn(EX, b.id)) throw new Bad('Такого примера нет.', 404); return {quest: Engine.build(EX[b.id])}; },
  /* Настоящая оплата: здесь создать платёж у провайдера, а issue() вызвать только из его подписанного уведомления */
  pay(b) { if (!DEMO) throw new Bad('Оплата ещё не подключена.', 501); return {token: issue(db, !!b.team, 'demo')}; },
  redeem(b) { return {token: redeem(db, b.code, b.key)}; },
  event(b) { if (EVENT.test(b.name)) count(db, b.name); return {}; },
  feedback(b) { if (!String(b.text || '').trim() && !b.rate) throw new Bad('Напишите хоть пару слов.'); note(db, b); count(db, 'feedback'); return {}; }
};
/* защита от перебора: счётчик на адрес в памяти, на диск адреса не пишутся */
const hits = new Map(); setInterval(() => hits.clear(), 60000).unref();
const LIMIT = {redeem: 10, preview: 40, quest: 30, edit: 60, example: 40, pay: 20, event: 200, feedback: 5};
function body(req) { return new Promise((ok, no) => { let s = '', n = 0; req.on('data', c => { n += c.length; if (n > 3e5) { no(new Bad('Слишком большой запрос.', 413)); req.destroy(); } else s += c; }); req.on('end', () => { try { const j = JSON.parse(s || '{}'); ok(j && typeof j === 'object' ? j : {}); } catch { no(new Bad('Непонятный запрос.')); } }); req.on('error', no); }); }

export const server = http.createServer(async (req, res) => {
  const url = req.url.split('?')[0], send = (code, type, text) => { res.writeHead(code, {...HEAD, 'Content-Type': type + '; charset=utf-8'}); res.end(text); };
  if (url.startsWith('/api/')) {
    const name = url.slice(5);
    try {
      if (req.method !== 'POST' || !Object.hasOwn(api, name)) throw new Bad('Нет такой команды.', 404);
      const who = name + ' ' + (E.TRUST_PROXY === '1' && String(req.headers['x-forwarded-for'] || '').split(',').pop().trim() || req.socket.remoteAddress), n = (hits.get(who) || 0) + 1; hits.set(who, n);
      if (n > LIMIT[name]) throw new Bad('Слишком много попыток. Подождите минуту.', 429);
      send(200, 'application/json', JSON.stringify(api[name](await body(req))));
    } catch (e) { if (!e.code || typeof e.code !== 'number') console.error(name, e.message); send(typeof e.code === 'number' ? e.code : 500, 'application/json', JSON.stringify({error: typeof e.code === 'number' ? e.message : 'На сервере ошибка. Попробуйте ещё раз.'})); }
    return;
  }
  const p = url === '/' ? '/index.html' : url;
  if (made[p]) return send(200, 'text/javascript', made[p]);
  if (FILES.includes(p) && existsSync(ROOT + p)) return send(200, MIME[path.extname(p)], readFileSync(ROOT + p));
  send(404, 'text/plain', 'Нет такой страницы');
});
server.listen(+E.PORT || 8080, () => console.log('Сайт: http://localhost:' + server.address().port + (DEMO ? '  ДЕМО-ОПЛАТА ВКЛЮЧЕНА' : '')));
