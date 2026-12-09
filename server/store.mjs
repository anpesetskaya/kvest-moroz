/* ХРАНИЛИЩЕ: коды, доступы и счётчики. Коды и токены лежат только в виде хешей. Личных данных нет. */
import {DatabaseSync} from 'node:sqlite';
import {createHash, createHmac, randomBytes} from 'node:crypto';
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', DAYS = 60, MAX = {build: 15, edit: 150};
class No extends Error { constructor(m, code) { super(m); this.code = code; } }
export const hash = s => createHash('sha256').update(String(s)).digest('hex');
export const normal = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export function openDb(file) {
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS codes(hash TEXT PRIMARY KEY, batch TEXT, made TEXT, used TEXT, owner TEXT);
    CREATE TABLE IF NOT EXISTS access(hash TEXT PRIMARY KEY, team INT, source TEXT, made INT, build INT DEFAULT 0, edit INT DEFAULT 0);
    CREATE TABLE IF NOT EXISTS counts(day TEXT, name TEXT, n INT, PRIMARY KEY(day, name));
    CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT);
    CREATE TABLE IF NOT EXISTS feedback(made TEXT, rate TEXT, age TEXT, text TEXT, contact TEXT);`);
  db.prepare("INSERT OR IGNORE INTO meta VALUES('secret',?)").run(randomBytes(32).toString('hex'));
  return db;
}
export function makeCodes(db, n, batch) {
  const out = [], put = db.prepare('INSERT INTO codes(hash,batch,made) VALUES(?,?,?)');
  while (out.length < n) { let c = ''; for (const b of randomBytes(40)) if (b < 248 && c.length < 10) c += ABC[b % 31]; if (c.length < 10) continue; put.run(hash(c), batch, new Date().toISOString().slice(0, 10)); out.push(c.slice(0, 5) + '-' + c.slice(5)); }
  return out;
}
const grant = (db, token, team, source) => db.prepare('INSERT OR IGNORE INTO access(hash,team,source,made) VALUES(?,?,?,?)').run(hash(token), team ? 1 : 0, source, Date.now());
export function issue(db, team, source) { const t = randomBytes(32).toString('hex'); grant(db, t, team, source); return t; }
/* Код гасится одним запросом к базе, поэтому двое одновременно его не используют.
   key хранится в телефоне: если связь оборвалась сразу после погашения, тот же телефон получит тот же доступ ещё раз. */
export function redeem(db, code, key) {
  const c = normal(code); if (!/^[0-9a-f]{32}$/.test(String(key || ''))) throw new No('Непонятный запрос.', 400);
  if (c.length !== 10) throw new No('В коде 10 букв и цифр, например ABCDE-FGHJK.', 400);
  const h = hash(c), who = hash(key), won = db.prepare('UPDATE codes SET used=?, owner=? WHERE hash=? AND used IS NULL').run(new Date().toISOString().slice(0, 10), who, h).changes === 1;
  if (won) count(db, 'code_used'); else { const r = db.prepare('SELECT owner FROM codes WHERE hash=?').get(h); if (!r) throw new No('Такого кода нет. Проверьте буквы и цифры.', 404); if (r.owner !== who) throw new No('Этот код уже использован.', 409); }
  const t = createHmac('sha256', db.prepare("SELECT v FROM meta WHERE k='secret'").get().v).update(c + ':' + key).digest('hex'); grant(db, t, true, 'code'); return t;
}
export function allow(db, token, kids, what) {
  const a = db.prepare('SELECT * FROM access WHERE hash=?').get(hash(token || '')); if (!a) throw new No('Доступ не оплачен.', 402);
  if (Date.now() - a.made > DAYS * 864e5) throw new No('Срок доступа закончился.', 402);
  if (kids > 1 && !a.team) throw new No('Оплачен квест для одного ребёнка.', 402);
  if (a[what] >= MAX[what]) throw new No('Слишком много изменений у одного квеста.', 429);
  db.prepare(`UPDATE access SET ${what === 'build' ? 'build=build+1' : 'edit=edit+1'} WHERE hash=?`).run(a.hash);
}
export function note(db, f) { const c = (v, n) => String(v || '').replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, n); db.prepare('INSERT INTO feedback VALUES(?,?,?,?,?)').run(new Date().toISOString(), c(f.rate, 20), c(f.age, 40), c(f.text, 2000), c(f.contact, 120)); }
export function count(db, name) { db.prepare('INSERT INTO counts VALUES(?,?,1) ON CONFLICT(day,name) DO UPDATE SET n=n+1').run(new Date().toISOString().slice(0, 10), name); }
