/* node server/codes.mjs new 30 "Компания"   напечатать 30 новых кодов (сохраните список: в базе только хеши)
   node server/codes.mjs stats               сколько кодов использовано и воронка по дням
   node server/codes.mjs feedback            последние 50 отзывов */
import path from 'node:path'; import {fileURLToPath} from 'node:url'; import {openDb, makeCodes} from './store.mjs';
const db = openDb(process.env.DB || path.join(path.dirname(fileURLToPath(import.meta.url)), 'data.sqlite')), [cmd, n, batch] = process.argv.slice(2);
if (cmd === 'new' && +n > 0 && +n <= 1000 && batch) console.log(makeCodes(db, +n, batch).join('\n'));
else if (cmd === 'stats') {
  console.table(db.prepare('SELECT batch пакет, count(*) всего, count(used) использовано FROM codes GROUP BY batch').all());
  const steps = ['letter_created', 'quest_continue', 'quest_direct', 'form_done', 'pay_open', 'paid', 'code_used', 'quest_done'], all = Object.fromEntries(db.prepare('SELECT name, sum(n) n FROM counts GROUP BY name').all().map(r => [r.name, r.n]));
  console.table(steps.map(s => ({шаг: s, всего: all[s] || 0})));
  console.table(Object.entries(all).filter(([k]) => /^(hint|answer)_/.test(k)).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({'где просят помощь': k, раз: v})));
} else if (cmd === 'feedback') console.table(db.prepare('SELECT substr(made,1,16) когда, rate оценка, age возраст, text текст, contact контакт FROM feedback ORDER BY made DESC LIMIT 50').all());
else console.log('node server/codes.mjs new 30 "Компания"\nnode server/codes.mjs stats\nnode server/codes.mjs feedback');
