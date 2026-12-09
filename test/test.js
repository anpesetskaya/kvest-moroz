/* node test/test.js — тексты и все сочетания: 69 составов команды × принтер × длина маршрута × много случайных анкет */
const P = require('../data/places.js'), T = require('../data/tasks.js'), TH = require('../data/theme-newyear.js'), E = require('../js/engine.js');
let bad = 0; const why = {}, fail = m => { bad++; why[m] = (why[m] || 0) + 1; };
for (const p of P) {
  for (const k of ['r3','m3','c3','r5','m5','r7','m7','r10','hide','hint','name']) if (!p[k]) fail(p.id + ' нет ' + k);
  const stem = p.word.toLowerCase().slice(0, Math.max(4, p.word.length - 2));
  for (const k of ['r3','r5','m5','r7','m7','r10']) if (p[k].toLowerCase().includes(stem) && p.id !== 'toys') fail(`${p.id}.${k}: ответ в тексте`);
  for (const l of p.word) if (!T.pics[l] && !'ЕЬЮХ'.includes(l)) fail(p.id + ' нет картинки на ' + l);
}
for (const l in T.pics) if (T.pics[l].w[0].toUpperCase() !== l) fail('картинка ' + l);
const teams = []; const B = [3, 5, 7, 10], rec = (a, i) => { if (a.length) teams.push(a); if (a.length < 4) for (let j = i; j < 4; j++) rec(a.concat(B[j]), j); }; rec([], 0);
const rnd = a => a[Math.floor(Math.random() * a.length)], mix = a => a.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const per = +process.argv[2] || 100; let n = 0, near = 0, idle = 0, parts = 0, edits = 0, changed = 0;
for (const t of teams) for (const printer of [true, false]) for (const len of [5, 6, 7, 8]) for (let i = 0; i < per; i++) {
  const gift = rnd(P.filter(p => p.gift)).id; n++;
  const inp = {kids: mix(t).map((band, j) => ({name: 'АБВГ'[j], band})), interests: mix(TH.interests.map(x => x.id)).slice(0, i % 3), pet: i % 2 ? 'Рекс' : '', petKind: 'dog', printer, gifts: rnd(['own', 'one']), big: i % 7 === 0, places: mix(P.map(p => p.id).filter(x => x !== gift)).slice(0, len), gift, seed: n}; if (i % 2) inp.first = inp.places[2];
  let q; try { q = E.build(inp); } catch (e) { fail(t + (printer ? ' P' : ' N') + len + ' ' + e.message.replace(/карточка \d+/g, 'карточка')); continue; }
  q.path.forEach((id, j) => { if (j && E.place[id].near.includes(q.path[j - 1])) near++; });
  q.steps.forEach(s => s.parts.forEach(p => { parts++; if (p.task.kind === 'patrol') idle++; }));
  if (/\{\w+\}|undefined|NaN/.test(JSON.stringify(q))) fail('незаполненное место в тексте');
  if (inp.first && q.path[0] !== inp.first) fail('письмо ведёт не туда');
  // правки: случайные замены и удаления, остальные карточки не должны измениться
  for (let e = 0, w = q; e < 4; e++) {
    const N = w.cards.length, op = N > 5 && Math.random() < .5 ? 'drop' : 'swap', at = 1 + Math.floor(Math.random() * (op === 'drop' ? N - 1 : N)); let x;
    try { x = E.edit(w, op, at); } catch (er) { fail('правка ' + op + ' ' + t + (printer ? ' P ' : ' N ') + er.message.replace(/\d+/g, '#')); break; }
    edits++; const body = s => JSON.stringify([s.to, s.parts, s.common]);
    if (op === 'swap' && body(x.steps[at]) === body(w.steps[at])) fail('замена ничего не поменяла');
    if (op === 'drop' && (x.cards.length !== N - 1 || x.path.includes(w.path[at]))) fail('удаление не удалило');
    const same = w.steps.filter((s, j) => j !== at && x.steps.some(z => body(z) === body(s))).length; if (same < w.steps.length - 4) fail('правка задела лишние карточки'); changed += w.steps.length - 1 - same;
    w = x;
  }
  if (i % 25 === 0) { const c = JSON.parse(JSON.stringify(q)); c.steps[3].to = c.path[4]; if (E.check(c).ok) fail('проверка пропустила поломку'); }
}
console.log('Мест', P.length, '| составов', teams.length, '| квестов', n, '| роль «дозор»', Math.round(idle / parts * 100) + '%', '| соседние места подряд', near, '| правок', edits, '| заодно обновлено соседних', changed, '| ошибок', bad); if (bad) console.log(why);
process.exit(bad ? 1 : 0);
