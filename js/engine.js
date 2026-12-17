/* ДВИЖОК: анкета → квест. Не знает ни про экран, ни про оформление.
   check() решает каждую карточку заново по тому, что на ней видно, и сверяет с маршрутом. */
var Engine = (function (PLACES, TASKS, THEME) {
  var byId = {}, byWord = {}, ABC = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ', CNT = {5: 'пять', 6: 'шесть', 7: 'семь', 8: 'восемь'}, SCENES = {5: [1, 2, 4, 6, 8], 6: [1, 2, 4, 6, 7, 8], 7: [1, 2, 3, 4, 6, 7, 8], 8: [1, 2, 3, 4, 5, 6, 7, 8]}, PREFIX = 'КУРС';
  PLACES.forEach(function (p) { byId[p.id] = p; byWord[p.word] = p; });
  var ALL = PLACES.map(function (p) { return p.id; });

  function rng(seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function fill(s, v) { return s.replace(/\{(\w+)\}/g, function (m, k) { return v[k] === undefined ? m : v[k]; }); }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
  function list(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' и ' + a[a.length - 1]; }

  /* ---------- шифры ---------- */
  function reverse(w) { return w.split('').reverse().join(''); }
  function pairs(w) { return w.replace(/(.)(.)/g, '$2$1'); }
  function shift(w, k) { return w.split('').map(function (l) { return ABC[(ABC.indexOf(l) + k + 33) % 33]; }).join(''); }
  function encode(m, w) { return m.t === 'reverse' ? reverse(w) : m.t === 'pairs' ? pairs(w) : shift(w, m.k); }
  function decode(m, w) { return m.t === 'shift' ? shift(w, -m.k) : encode(m, w); }
  function modeText(m) {
    return m.t === 'reverse' ? 'Прочитай с конца, справа налево.' :
      m.t === 'pairs' ? 'В каждой паре буквы поменялись местами. Поменяй обратно. Буква без пары стоит на своём месте.' :
      'Каждую букву замени на ту, что стоит в алфавите на ' + m.k + ' раньше.';
  }
  function gridCode(l) { var i = ABC.indexOf(l); return (Math.floor(i / 6) + 1) * 10 + i % 6 + 1; }

  /* ---------- правила «вычеркни» ---------- */
  function hit(r, w) {   // правило вычёркивает слово?
    if (r.t === 'group') return TASKS.groups[r.x].items.some(function (i) { return i.w === w; });
    var u = w.toUpperCase();
    return r.t === 'has' ? u.indexOf(r.x) >= 0 : r.t === 'no' ? u.indexOf(r.x) < 0 : r.t === 'even' ? u.length % 2 === 0 : r.t === 'odd' ? u.length % 2 === 1 : u.length < r.x;
  }
  function crossText(r) { return r.t === 'group' ? 'Вычеркни ' + TASKS.groups[r.x].say + '.' : r.t === 'has' ? 'Вычеркни слова с буквой «' + r.x + '».' : r.t === 'no' ? 'Вычеркни слова без буквы «' + r.x + '».' : r.t === 'even' ? 'Вычеркни слова, в которых чётное число букв.' : r.t === 'odd' ? 'Вычеркни слова, в которых нечётное число букв.' : 'Вычеркни слова короче ' + r.x + ' букв.'; }
  function factText(r) { return r.t === 'has' ? 'В названии нет буквы «' + r.x + '».' : r.t === 'no' ? 'В названии есть буква «' + r.x + '».' : r.t === 'even' ? 'Число букв нечётное.' : r.t === 'odd' ? 'Число букв чётное.' : 'Букв не меньше ' + r.x + '.'; }
  function wordOf(i) { return i.place ? byId[i.place].word.toLowerCase() : i.w; }
  function left(items, rules) { return items.filter(function (i) { return !rules.some(function (r) { return hit(r, wordOf(i)); }); }); }
  function needed(items, rules) {   // без любого из правил ответ не получается
    return left(items, rules).length === 1 && rules.every(function (r) { return left(items, rules.filter(function (x) { return x !== r; })).length > 1; });
  }

  /* порядок типов: для 6 и 7 карточек вынимаем лишнее из восьмёрки, чтобы соседние не повторялись */
  function pattern(set, pre, N) {
    if (set[pre + N]) return set[pre + N].split(' ');
    var all = set[pre + 8].split(' ');
    for (var i = 6; i > 0; i--) for (var j = i; j > 0; j--) {
      if (N === 6 && i === j) continue;
      var a = all.filter(function (x, k) { return k !== i && (N === 7 || k !== j); });
      if (a.every(function (x, k) { return !k || a[k - 1] !== x; })) return a;
    }
  }
  function allowed(band, printer) { return TASKS.allowed[band].split(' ').filter(function (k) { return printer || k.slice(-1) !== '*'; }).map(function (k) { return k.replace('*', ''); }); }

  /* ---------- сборка ---------- */
  function build(input) { return attempt(input, input.seed || 1, function () { return null; }); }

  /* Правка готового квеста: op 'swap' меняет задание n, 'drop' убирает его вместе с местом. Остальные карточки не меняются. */
  function edit(q, op, n) {
    var N = q.cards.length, input = JSON.parse(JSON.stringify(q.input)), seed = (input.seed || 1) + 104729 * (1 + (q.edits || 0));
    if (!(n >= 1 && n <= N)) throw new Error('такой карточки нет');
    if (op === 'drop') {
      if (N <= TASKS.minCards) throw new Error('меньше ' + TASKS.minCards + ' карточек не получится');
      if (n === N) throw new Error('последняя карточка ведёт к подарку, её можно только заменить');
      input.places = input.places.filter(function (id) { return id !== q.path[n]; });
    }
    var keep = q.steps.filter(function (s, i) { return op !== 'drop' || i !== n; }), last = keep.length - 1;
    var out = attempt(input, seed, function (pick) {
      var types = keep.map(function (s) { return s.type; }), old = keep.slice();
      var renew = function (i) {
        var was = types[i], pool = (q.team ? ['pair', 'together', 'cross', 'glue'] : allowed(q.low, q.printer)).filter(function (t) { return t !== was && t !== types[i - 1] && t !== types[i + 1] && (t !== 'meta' || i === last); });
        types[i] = pool.length ? pick(pool) : was; old[i] = null;
      };
      if (op === 'swap') renew(n);
      else {
        if (types[last] === 'meta') old[last] = null;
        for (var i = 1; i <= last; i++) if (types[i] === types[i - 1]) renew(i);
      }
      return {path: keep.map(function (s) { return s.to; }), types: types, old: old, owners: q.owners, clues: old[last] ? keep.map(function (s) { return s.clue; }) : null};
    }, function (x) { var b = function (s) { return JSON.stringify([s.parts, s.common]); }; return op === 'drop' || b(x.steps[n]) !== b(q.steps[n]); });
    out.edits = (q.edits || 0) + 1; out.id = q.id.split('-')[0] + '-' + out.edits; return out;
  }

  function attempt(input, seed0, plan, fine) {
    for (var i = 0; i < 40; i++) {
      var q = null, r;
      try { q = compose(input, seed0 + i * 7919, plan); r = check(q); if (r.ok && fine && !fine(q)) r = {ok: false, errors: ['другого задания для этого места нет']}; } catch (e) { r = {ok: false, errors: [e.message]}; }
      if (r.ok) { q.report = r; return q; }
    }
    var err = new Error('Цепочка не сложилась: ' + r.errors.join('; ')); err.errors = r.errors; throw err;
  }

  function compose(input, seed, planner) {
    var R = rng(seed), N = input.places.length;
    var int = function (a, b) { return a + Math.floor(R() * (b - a + 1)); };
    var mix = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = int(0, i), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
    var pick = function (a) { return a[int(0, a.length - 1)]; };
    var deck = function (a) { var d = []; return function () { if (!d.length) d = mix(a); return d.pop(); }; };   // без повторов, пока не кончатся
    var many = function (n, f) { return Array.from({length: n}, f); };

    var kids = input.kids.map(function (k) { return {name: k.name, band: k.band}; }).sort(function (a, b) { return a.band - b.band; });
    var K = kids.length, team = K > 1, printer = !!input.printer, low = kids[0].band, top = kids[K - 1].band;
    if (!SCENES[N]) throw new Error('нужно от ' + TASKS.minCards + ' до ' + TASKS.maxCards + ' мест, сейчас ' + N);
    var types = team ? pattern(TASKS.team, '', N) : pattern(TASKS.solo[low], printer ? 'P' : 'N', N), plan = planner(pick);
    var spellers = kids.filter(function (k) { return k.band >= 5; }), solvers = kids.filter(function (k) { return k.band >= 7; });
    if (team && !spellers.length) types = types.map(function (t) { return t === 'glue' ? (printer ? 'tiles' : 'pair') : t; });
    if (team && !printer && !spellers.length) types = types.map(function (t, i) { return t === 'pair' && types[i - 1] === 'cross' ? 'together' : t; }).map(function (t, i, a) { return i && a[i - 1] === t ? 'pair' : t; });

    if (team) types.forEach(function (t, i) { if (i && t === types[i - 1]) types[i] = ['together', 'cross', 'pair'].filter(function (x) { return x !== types[i - 1] && x !== types[i + 1]; })[0]; });

    var maxGlue = sum(spellers.map(function (k) { return k.band === 5 ? (spellers.length === 1 ? 5 : 3) : 7; }));
    function bad(type, p) {   // слово не подходит этому типу задания
      var L = p.word.length;
      if (type === 'letters') return low === 5 ? L > (printer ? 6 : 5) || /Ь/.test(p.word) : L > 7;
      if (type === 'double') return L > 7;
      if (type === 'meta') return L > N - 1;
      if (type === 'glue') return L > Math.min(8, maxGlue) || L < spellers.length;
      return false;
    }
    /* порядок мест: слова под свои задания, соседей по комнате не ставим подряд */
    var best = null, cost = 1e9;
    for (var t = 0; t < 500 && cost > 0; t++) {
      var rest = input.first ? input.places.filter(function (x) { return x !== input.first; }) : input.places;
      var path = (input.first && rest.length < input.places.length ? [input.first] : []).concat(mix(rest), input.gift), c = 0;
      path.forEach(function (id, i) { if (bad(types[i], byId[id])) c += 10; if (i && byId[id].near.indexOf(path[i - 1]) >= 0) c += 1; });
      if (c < cost) { cost = c; best = path; }
    }
    path = best;
    if (plan) { path = plan.path; types = plan.types; }
    path.forEach(function (id, i) {   // совсем не подошло: меняем тип на простой
      if (!(plan && plan.old[i]) && bad(types[i], byId[id])) types[i] = (team ? ['pair', 'cross', 'together'] : low === 10 ? ['columns', 'shift', 'grid', 'riddle'] : ['riddle', 'move', 'count']).filter(function (x) { return x !== types[i - 1] && x !== types[i + 1]; })[0];
    });

    /* ложные варианты берём из мест, где карточек нет: ошибка не сломает цепочку */
    var spare = ALL.filter(function (id) { return path.indexOf(id) < 0; });
    var decoys = function (n) { return mix(spare).slice(0, n); };
    var likes = input.interests.map(function (id) { return THEME.interests.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean);
    var ask3 = deck(TASKS.ask3), ask5 = deck(TASKS.ask5), ask10 = deck(TASKS.ask10), story = deck(TASKS.story7), shift10 = deck(TASKS.shift10), patrol = deck(TASKS.patrol), patrol10 = deck(TASKS.patrol10), flips = deck(['reverse', 'pairs']);

    /* ---------- кусочки ---------- */
    function opts(n, to, rows) {
      var near = many(40, function (_, i) { return i + 1; }).filter(function (x) { return x !== n && Math.abs(x - n) <= Math.max(3, rows - 1); });
      var nums = rows === 3 ? [1, 2, 3].filter(function (x) { return x !== n; }) : mix(near).slice(0, rows - 1);
      return {b: 'opts', items: decoys(rows - 1).map(function (id, i) { return {num: nums[i], place: id}; }).concat({num: n, place: to}).sort(function (a, b) { return a.num - b.num; })};
    }
    function keyBlock(word, codes) {
      var own = uniq(word.split('')), extra = mix('АОИЕРНТСКЛМП'.split('').filter(function (c) { return own.indexOf(c) < 0; })).slice(0, 2);
      var all = mix(own.concat(extra)), cs = mix(codes).slice(0, all.length);
      var items = all.map(function (l, i) { return {code: cs[i], letter: l}; });
      if (typeof cs[0] === 'number') items.sort(function (a, b) { return a.code - b.code; });
      return {b: 'key', items: items};
    }
    function codeOf(key, l) { return key.items.filter(function (k) { return k.letter === l; })[0].code; }
    function letterPics(ls) { return ls.map(function (l) { var p = TASKS.pics[l]; return p ? {pic: p.id, w: p.w} : {open: l}; }); }
    function spell(ls) { return ls.map(function (l) { var p = TASKS.pics[l]; return p ? p.w : l; }).join(', '); }
    function openNote(ls) { return ls.some(function (l) { return !TASKS.pics[l]; }) ? 'Отдельная буква уже открыта.' : ''; }
    function symbolCode(ls) {
      var key = keyBlock(ls.join(''), printer ? TASKS.symbols : many(12, function (_, i) { return i + 1; }));
      return [key, {b: 'code', items: ls.map(function (l) { return codeOf(key, l); })}];
    }
    function easy(a, op, b) { return op === '+' ? a % 10 + b % 10 < 10 : !(a >= 10 && a % 10 < b % 10); }
    function sumsCode(w) {
      var key = keyBlock(w, many(15, function (_, i) { return i + 4; }));
      return [{b: 'sums', items: w.split('').map(function (l) {
        var r = codeOf(key, l), x;
        for (var g = 0; g < 60; g++) {   // без перехода через десяток
          if (R() < .5) { x = int(1, r - 1); if (easy(x, '+', r - x)) return {a: x, op: '+', b: r - x}; }
          else { x = int(1, 20 - r); if (easy(r + x, '−', x)) return {a: r + x, op: '−', b: x}; }
        }
        return r > 10 ? {a: 10, op: '+', b: r - 10} : {a: r + 10, op: '−', b: 10};
      })}, key];
    }
    /* задание «добудь число» для любого возраста; hi ограничивает ответ */
    function number(band, hi, icon, name) {
      if (band === 3 || band === 5) {
        if (!printer) { var a, g = 0; do { a = (band === 3 ? ask3 : ask5)(); } while (a.a > (hi || 10) && g++ < 20);
          if (a.a > hi) { var f = int(1, hi); return {n: f, text: 'Подними пальцы, вот столько: ' + f + '.', blocks: [], say: 'выходит ' + f}; }
          return {n: a.a, text: a.q, blocks: [], say: 'выходит ' + a.a}; }
        var n = int(band === 3 ? 1 : Math.min(3, hi || 4), Math.min(band === 3 ? 3 : 10, hi || 10));
        return {n: n, text: 'Посчитай ' + name + '.', blocks: [{b: 'many', items: Array(n).fill(icon), count: icon}], say: 'выходит ' + n};
      }
      if (band === 10) { var q = ask10(); return {n: q.a, text: q.q, blocks: [], say: 'выходит ' + q.a}; }
      var r, x, y, z, g2 = 0; do { r = int(team ? 3 : 6, team ? 10 : 15); z = int(2, 5); x = int(5, 12); y = r + z - x; } while ((y < 2 || y === z || !easy(x, '+', y) || !easy(x + y, '−', z)) && g2++ < 500);
      return {n: r, text: fill(story(), {a: x, b: y, c: z}), sum: [x, y, z], blocks: [], say: x + ' + ' + y + ' − ' + z + ' = ' + r};
    }
    var like = likes[0], thing = like ? [like.icon, like.many] : ['flake', 'снежинки'], thing2 = likes[1] ? [likes[1].icon, likes[1].many] : ['flake', 'снежинки'];
    var things = deck([thing, thing2, ['flake', 'снежинки'], ['gift', 'подарки']].filter(function (x, i, a) { return a.findIndex(function (y) { return y[0] === x[0]; }) === i; }));

    function groupItems(g, n) { return mix(TASKS.groups[g].items.filter(function (i) { return !printer || i.pic; })).slice(0, n).map(function (i) { return printer ? {w: i.w, pic: i.pic} : {w: i.w}; }); }
    function letterRule(w) {
      var k = int(0, 4), ls = 'АОИКТСЛРУ'.split('');
      if (k === 0 || k === 4) return {t: 'has', x: pick(ls.filter(function (l) { return w.indexOf(l) < 0; }))};
      if (k === 1) return {t: 'no', x: pick(w.split('').filter(function (l) { return 'ЬЁ'.indexOf(l) < 0; }))};
      if (k === 2) return {t: w.length % 2 ? 'even' : 'odd'};
      return w.length > 4 ? {t: 'short', x: 5} : {t: 'has', x: pick(ls.filter(function (l) { return w.indexOf(l) < 0; }))};
    }
    /* набор слов, где каждое правило нужно и остаётся ровно одно место */
    function crossSet(p, bands, per) {
      var off = bands.length > 2 ? int(0, bands.length - 1) : -1;
      for (var g = 0; g < 3000; g++) {   // во второй половине попыток один из большой команды уходит в дозор
        var groups = mix(Object.keys(TASKS.groups)), rules = bands.map(function (b) { return b < 7 ? (groups.length ? {t: 'group', x: groups.pop()} : null) : letterRule(p.word); });
        if (g > 1500 && off >= 0) rules[off] = null;
        var rs = rules.filter(Boolean), items = [{place: p.id}];
        if (uniq(rs.map(function (r) { return r.t + r.x; })).length !== rs.length || rs.filter(function (r) { return r.t !== 'group' && hit(r, p.word); }).length) continue;
        rs.forEach(function (r) { if (r.t === 'group') items = items.concat(groupItems(r.x, per)); });
        var L = rs.filter(function (r) { return r.t !== 'group'; }).length;
        if (L) items = items.concat(decoys(Math.min(spare.length, L + 2)).map(function (id) { return {place: id}; }));
        if (needed(items, rs)) return {rules: rules, items: mix(items)};
      }
      throw new Error('не подобрались слова для «вычеркни»');
    }

    /* ---------- задания для одного ---------- */
    var make = {
      riddle: function (p, b) { return {text: p['r' + b], blocks: []}; },
      move: function (p, b) { return {text: p['m' + Math.min(b, 7)], blocks: []}; },
      choice: function (p) { return {text: p.c3, blocks: []}; },
      look: function (p) { return {text: 'Найди дома такое же!', say: 'на картинке ' + p.word.toLowerCase(), blocks: [{b: 'look', place: p.id}]}; },
      half: function (p) { return {text: 'Половинка спряталась в сугроб. Что это? Иди туда!', say: 'половинка картинки', blocks: [{b: 'half', place: p.id}]}; },
      tiles: function (p) { var o; do { o = mix([0, 1, 2, 3]); } while (o.some(function (x, i) { return x === i; })); return {text: 'Картинка рассыпалась на четыре части. Что было нарисовано? Можно разрезать и сложить.', say: 'кусочки складываются в картинку', blocks: [{b: 'tiles', place: p.id, order: o}]}; },
      letters: function (p, b) {
        var ls = p.word.split('');
        return {say: spell(ls), note: openNote(ls), blocks: [{b: printer ? 'pics' : 'words', items: letterPics(ls)}],
          text: printer ? (b === 5 ? 'Назови картинки. С какой буквы начинается каждая? Сложи буквы в слово.' : 'Возьми первую букву каждой картинки и прочитай слово.')
                        : (b === 5 ? 'Слушай слова по одному и говори первую букву. Взрослый их запишет. Что получилось?' : 'Возьми первую букву каждого слова и прочитай, что вышло.')};
      },
      count: function (p, b) {
        var c = number(b, b === 3 ? 3 : 10, thing[0], thing[1]);
        return {text: c.text + ' ' + (b > 5 ? 'Ответ покажет, куда идти.' : 'Найди внизу такое же число. Туда и идём!'), say: c.say, sum: c.sum, n: c.n, blocks: c.blocks.concat(opts(c.n, p.id, b === 3 ? 3 : b === 5 ? 4 : 5))};
      },
      only: function (p) {
        var n = int(4, 7), other = thing2[0];
        return {text: 'Посчитай только снеговиков. Остальные просто зашли в гости. Такое же число внизу покажет, куда идти.', say: 'выходит ' + n, n: n, blocks: [{b: 'many', items: mix(Array(n).fill('snegovik').concat(Array(int(2, 4)).fill(other))), count: 'snegovik'}, opts(n, p.id, 4)]};
      },
      shapes: function (p) {
        var len = 4, main; do { main = many(len, function () { return pick(TASKS.simple); }); } while (uniq(main).length < 2);
        var codes = [main], g = 0;
        while (codes.length < 4 && g++ < 500) {   // ложный код отличается одним-двумя знаками
          var c = main.slice(); many(codes.length === 1 ? 1 : 2, function () { c[int(0, len - 1)] = pick(TASKS.simple); });
          if (!codes.some(function (x) { return x.join() === c.join(); })) codes.push(c);
        }
        return {text: 'Вот секретный код. Найди внизу точно такой же, до последнего значка. Рядом с ним место, куда идти.', say: 'код совпадает полностью', blocks: [{b: 'target', code: main}, {b: 'codes', items: mix(decoys(3).map(function (id, i) { return {code: codes[i + 1], place: id}; }).concat({code: main, place: p.id}))}]};
      },
      cipher: function (p) { return {text: 'Замени каждый ' + (printer ? 'значок' : 'номер') + ' буквой из ключа.', blocks: symbolCode(p.word.split(''))}; },
      odd: function (p, b) {
        if (b === 5) { var s = crossSet(p, [5, 5], printer ? 2 : 2); return {text: s.rules.map(crossText).join(' ') + ' Что осталось? Туда и идём!', rules: s.rules, say: 'остальное вычёркивается', blocks: [{b: 'items', items: s.items}]}; }
        var like = {Щ: 'ШЦ', Ц: 'ЩШ', Ы: 'ЬБ', Э: 'ЗЕ', Ю: 'Ю', Ж: 'ЖХ'}, no = [];
        mix(TASKS.noise).forEach(function (n) { if (no.length < 2 && !(like[n] + n).split('').some(function (l) { return p.word.indexOf(l) >= 0; }) && !no.some(function (m) { return (like[m] || '').indexOf(n) >= 0; })) no.push(n); });
        var out = [];
        p.word.split('').forEach(function (l, i) { many(p.word.length > 7 ? 1 : int(i ? 1 : 0, 2), function () { out.push(pick(no)); }); out.push(l); });
        no.forEach(function (x) { out.push(x); });
        return {text: 'Метель подбросила лишние буквы. Вычеркни все ' + no[0] + ' и все ' + no[1] + ', остальное прочитай.', blocks: [{b: 'soup', items: out, no: no}]};
      },
      flip: function (p) { var m = {t: flips()}; return {text: modeText(m), blocks: [{b: 'scram', mode: m, text: encode(m, p.word)}]}; },
      double: function (p) { return {text: 'Шаг первый: реши примеры и найди буквы по ключу. Шаг второй: прочитай их с конца.', flip: true, say: 'по ключу выйдет ' + reverse(p.word), blocks: sumsCode(reverse(p.word))}; },
      grid: function (p) { return {text: 'Первая цифра — строка, вторая — столбец. На пересечении стоит буква.', blocks: [{b: 'grid'}, {b: 'coords', items: p.word.split('').map(gridCode)}]}; },
      shift: function (p) { var s = shift10(); return {text: 'Буквы сдвинуты вперёд по алфавиту. Сдвиг равен ' + s.q + '. Верни каждую букву назад. Сначала выйдет слово «курс», за ним место.', k: s.a, say: 'сдвиг ' + s.a, blocks: [{b: 'scram', mode: {t: 'shift', k: s.a}, text: shift(PREFIX + p.word, s.a)}, {b: 'abc'}]}; },
      columns: function (p) {
        var w = PREFIX + p.word; while (w.length % 4) w += 'Ъ'; var g = ['', '', '', '']; w.split('').forEach(function (l, i) { g[i % 4] += l; });
        return {text: 'Текст записали строками в таблицу из четырёх столбцов, а потом выписали каждый столбец сверху вниз. Верни буквы в таблицу и читай по строкам. Первое слово «курс», Ъ в конце не считается.', blocks: [{b: 'groups', items: g}]};
      },
      logic: function (p) {
        for (var g = 0; g < 4000; g++) {
          var rules = [letterRule(p.word), letterRule(p.word), letterRule(p.word)], items = mix(decoys(5).map(function (id) { return {place: id}; }).concat({place: p.id}));
          if (uniq(rules.map(function (r) { return r.t + r.x; })).length === 3 && needed(items, rules)) return {text: 'Донесение в одном из этих мест. Известно три факта:\n' + rules.map(function (r, i) { return (i + 1) + ') ' + factText(r); }).join('\n'), rules: rules, say: 'остальные места не проходят', blocks: [{b: 'items', items: items}]};
        }
        throw new Error('логика не подобралась');
      },
      liar: function (p) {
        for (var g = 0; g < 4000; g++) {
          var ids = mix(decoys(2).concat(p.id)), notes = ids.map(function () { return {no: R() < .5, place: pick(ids)}; }), x = truth(ids, notes);
          if (x.length === 1 && x[0] === p.id && uniq(notes.map(function (n) { return n.no + n.place; })).length === 3 && uniq(notes.map(function (n) { return n.place; })).length > 1) return {text: 'На карточке три записки с трёх мест. Правду говорит только одна. Где донесение?', say: 'в других случаях правдивых записок не одна', blocks: [{b: 'notes', ids: ids, items: notes}]};
        }
        throw new Error('записки не подобрались');
      },
      meta: function (p) {   // буквы ответа помечены на карточках 1…N−1
        var w = p.word.split(''), cards = mix(many(N - 1, function (_, i) { return i + 1; })), order = cards.slice(0, w.length);
        clues = {}; order.forEach(function (n, i) { clues[n] = w[i]; }); cards.slice(w.length).forEach(function (n) { clues[n] = pick('ДМРЯБ'.split('')); });
        return {text: 'На каждой карточке в углу была улика, одна буква. Возьми буквы с карточек в этом порядке:', say: w.join(', '), blocks: [{b: 'meta', items: order}]};
      }
    };
    var clues = null;
    function task(kind, p, b) { var t = make[kind](p, b); t.kind = kind; return t; }

    /* ---------- командная карточка ---------- */
    var turn = int(0, K - 1), guard = function (k) { return {kind: 'patrol', text: k && k.band >= 7 ? patrol10() : patrol(), blocks: []}; };
    function teamStep(type, p, i) {
      var who = function (n) { return kids[(turn + i + n) % K]; }, parts = {}, out = {common: [], join: ''};
      var put = function (k, t) { parts[kids.indexOf(k)] = t; };
      if (type === 'pair') {
        var A = who(0), B = who(1);
        put(A, task('riddle', p, A.band));
        put(B, B.band === 10 ? (A.band === 10 ? task('flip', p, 10) : task('riddle', p, 10)) : task('move', p, B.band));
        out.mode = 'same'; out.join = 'Ответы совпали? Идите туда вместе!';
      } else if (type === 'together') {
        var S = solvers.length ? solvers[i % solvers.length] : null, total = 0, hi = S ? 6 : Math.floor(10 / K);
        kids.forEach(function (k) {
          if (k === S) return; var th = things(), c = number(k.band, k.band === 3 ? Math.min(3, hi) : hi, th[0], th[1]); total += c.n;
          put(k, {kind: 'number', text: c.text + (S ? ' Скажи число команде.' : ''), n: c.n, sum: c.sum, say: c.say, blocks: c.blocks});
        });
        if (S) {
          var m = S.band === 10 ? {t: 'shift', k: int(1, 3)} : {t: flips()}, d = decoys(2), nums = mix([-3, -2, -1, 1, 2, 3].map(function (x) { return total + x; }).filter(function (x) { return x > 0; })).slice(0, 2);
          var rows = d.map(function (id, j) { return {num: nums[j], text: encode(m, byId[id].word)}; }).concat({num: total, text: encode(m, p.word)}).sort(function (a, b) { return a.num - b.num; });
          put(S, {kind: 'rows', text: (K > 2 ? 'Сложи числа всей команды. Возьми строчку с этим числом. ' : 'Возьми строчку с числом, которое назовёт напарник. ') + modeText(m), say: 'строчка ' + total, blocks: [{b: 'rows', mode: m, items: rows}].concat(m.t === 'shift' ? {b: 'abc'} : [])});
          out.mode = 'row'; out.join = 'Слово прочитано? Идите туда вместе!';
        } else { out.mode = 'sum'; out.ask = 'Теперь посчитайте всё вместе. Какое число вышло?'; out.common = [opts(total, p.id, 4)]; out.total = total; out.join = 'Нашли число? Идите туда вместе!'; }
      } else if (type === 'cross') {
        var s = crossSet(p, kids.map(function (k) { return k.band; }), 2);
        kids.forEach(function (k, j) { put(k, s.rules[j] ? {kind: 'cross', text: crossText(s.rules[j]), rules: [s.rules[j]], blocks: []} : guard(k)); });
        out.mode = 'cross'; out.ask = 'Каждый вычёркивает своё. Что останется?'; out.common = [{b: 'items', items: s.items}]; out.join = 'Осталось одно? Идите туда вместе!';
      } else if (type === 'glue') {
        var ls = p.word.split(''), n = spellers.map(function () { return 1; }), w = spellers.map(function (k) { return k.band === 5 ? 2 : 3; });
        for (var r = ls.length - n.length; r > 0; r--) { var b = -1; n.forEach(function (x, j) { if (spellers[j].band === 5 && x >= 3 && spellers.length > 1) return; if (b < 0 || x / w[j] < n[b] / w[b]) b = j; }); n[b < 0 ? 0 : b]++; }
        var pos = 0, names = [];
        spellers.forEach(function (k, j) {
          var part = ls.slice(pos, pos + n[j]); pos += n[j]; names.push(k.name);
          var t = k.band === 5 ? {text: (printer ? 'Назови картинки.' : 'Слушай слова.') + ' Какая у каждой первая буква?', say: spell(part) + ' = ' + part.join(''), note: openNote(part), blocks: [{b: printer ? 'pics' : 'words', items: letterPics(part)}]} :
            k.band === 7 ? {text: 'Замени ' + (printer ? 'значки' : 'номера') + ' буквами из ключа.', say: part.join(''), blocks: symbolCode(part)} :
            {text: 'Первая цифра — строка, вторая — столбец.', say: part.join(''), blocks: [{b: 'grid'}, {b: 'coords', items: part.map(gridCode)}]};
          if (k.band === 5 && !printer) t.text = 'Слушай слова. Какая у каждого первая буква?';
          t.kind = 'chunk'; put(k, t);
        });
        kids.forEach(function (k) { if (!parts[kids.indexOf(k)]) put(k, guard(k)); });
        out.mode = 'glue'; out.order = spellers.map(function (k) { return kids.indexOf(k); });
        out.join = names.length > 1 ? 'Сложите буквы по порядку: ' + names.join(', ') + '. Вышло слово? Идите туда!' : 'Вышло слово? Идите туда вместе!';
      } else {   // tiles: команда малышей собирает одну картинку
        out.mode = 'tiles'; out.ask = 'Картинка рассыпалась! Что на ней было?'; out.common = task('tiles', p, 3).blocks; out.join = 'Узнали? Идите туда вместе!';
      }
      kids.forEach(function (k, j) { if (!parts[j]) put(k, guard(k)); });
      if (i === N - 1) kids.forEach(function (k, j) { if (parts[j].kind === 'patrol') parts[j] = {kind: 'patrol', text: 'Ты открываешь тайник первым! Жди, пока команда найдёт место, и веди всех туда.', blocks: []}; });
      out.parts = kids.map(function (k, j) { return {kid: k, task: parts[j]}; });
      out.finder = who(2).name;
      return out;
    }

    /* ---------- строки сверху карточки ---------- */
    var pet = (input.pet || '').trim(), v = {p: pet}, story8 = THEME.lines.slice(), own = {};
    var il = likes.length ? (likes[1] ? [likes[0].lines[0], likes[1].lines[0]] : likes[0].lines) : [];
    if (il[0]) { story8[5] = il[0]; own[6] = likes[0].icon; } if (il[1]) { story8[2] = il[1]; own[3] = (likes[1] || likes[0]).icon; }
    if (pet) { var pl = THEME.pet[input.petKind] || THEME.pet.other; story8[1] = fill(pl[0], v); story8[4] = fill(pl[1], v); }
    var scenes = SCENES[N];

    /* хозяин личной вещи в команде: по очереди */
    var owners = {}, o = 0; path.forEach(function (id) { if (team && byId[id].own) owners[id] = plan && plan.owners[id] || kids[o++ % K].name; });

    var steps = path.map(function (id, i) {
      var p = byId[id], d = plan && plan.old[i] ? plan.old[i] : team ? teamStep(types[i], p, i) : {mode: 'one', common: [], join: '', parts: [{kid: kids[0], task: task(types[i], p, low)}]};
      var sc = i ? scenes[i - 1] : 0;
      return {n: i, type: types[i], from: i ? path[i - 1] : null, to: id, line: i ? story8[sc - 1] : '', scene: sc, pic: own[sc] || '', stamp: i ? THEME.stamps[sc - 1] : THEME.stamps[0],
        mode: d.mode, ask: d.ask || '', common: d.common, total: d.total, order: d.order, join: d.join, finder: d.finder || '', parts: d.parts, owner: owners[id] || '', hint: p.hint, last: i === N, clue: plan && plan.clues && types[N] === 'meta' ? plan.clues[i] : ''};
    });
    if (clues) steps.forEach(function (s) { if (clues[s.n]) s.clue = clues[s.n]; });

    var L = THEME.letter[team ? 'team' : {3: 'tiny', 5: 'young', 7: 'old', 10: 'teen'}[low]], F = THEME.final;
    var nv = {n: kids[0].name, names: list(kids.map(function (k) { return k.name; })), cnt: CNT[N]}, f = function (x) { return fill(x, nv); };
    var ranks = mix(TASKS.ranks);
    return {
      version: TASKS.version, total: N, id: String(1000 + seed % 9000), input: input, kids: kids, team: team, printer: printer, path: path, steps: steps, owners: owners, low: low, top: top,
      letter: {hello: f(L.hello), body: [f(L.body[0])].concat(praise(input, team, kids[0].name, low), L.body.slice(1).map(f),low > 3 && K < 3 && like ? like.letter : [], (low > 3 || team) && K < 4 && pet ? fill(THEME.pet.letter, v) : []), rules: L.rules, lead: L.lead},
      cards: steps.slice(1),
      final: {title: F.title, text: F.text, extra: like ? like.end : '', gift: input.big ? F.big : team ? (input.gifts === 'own' ? F.own : F.shared) : '', sign: F.sign,
        kids: kids.map(function (k, i) { return {name: k.name, rank: F.rankBase + ', ' + (team ? (i === 0 && like ? like.rank : ranks[i % ranks.length]) : like ? like.rank : ranks[0])}; })}
    };
  }

  /* похвала: выбранные поводы и свои слова родителя */
  function praise(input, team, name, low) {   // своими словами родитель пишет про одного ребёнка (того, кому было письмо), в команде называем его по имени
    var p = input.praise || {}, ps = (p.ids || []).map(function (id) { return THEME.praise.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean);
    var marks = !ps.length ? [] : low === 3 && !team ? ['Я знаю: ' + list(ps.map(function (x) { return x.say; })) + '. Молодец!'] : ['В ' + (team ? 'вашем' : 'твоём') + ' деле особая отметка: ' + list(ps.map(function (x) { return x.short; })) + '. Такие агенты нам и нужны.'];
    return marks.concat(p.text ? [team ? name + ', про тебя я знаю вот что: ' + p.text : 'И ещё я знаю вот что: ' + p.text] : []);
  }

  /* ---------- проверка: решаем карточку как ребёнок ---------- */
  function truth(ids, notes) { return ids.filter(function (x) { return notes.filter(function (n) { return n.no ? n.place !== x : n.place === x; }).length === 1; }); }
  function block(t, b) { return (t.blocks || t).filter(function (x) { return x.b === b; })[0]; }
  function one(l, what) { if (l.length !== 1) throw new Error(what + ': подходит вариантов ' + l.length); return l[0]; }
  function wordTo(w) { if (!byWord[w]) throw new Error('нет такого места: ' + w); return byWord[w].id; }
  function course(w) { w = w.replace(/Ъ+$/, ''); if (w.indexOf(PREFIX)) throw new Error('нет слова «курс»'); return w.slice(PREFIX.length); }
  function numberOf(t) {
    var m = block(t, 'many'), f; if (m) return m.items.filter(function (x) { return x === m.count; }).length;
    if (t.sum) { t.sum.forEach(function (n) { if (t.text.indexOf(String(n)) < 0) throw new Error('числа нет в условии'); }); return t.sum[0] + t.sum[1] - t.sum[2]; }
    if ((f = /вот столько: (\d+)/.exec(t.text))) return +f[1];
    return one(TASKS.ask3.concat(TASKS.ask5, TASKS.ask10).filter(function (a) { return t.text.indexOf(a.q) === 0; }), 'вопрос').a;
  }
  function viaKey(t, codes) {
    var k = block(t, 'key');
    if (uniq(k.items.map(function (x) { return x.code; })).length !== k.items.length) throw new Error('в ключе повтор');
    return codes.map(function (c) { return one(k.items.filter(function (x) { return x.code === c; }), 'ключ').letter; }).join('');
  }
  function read(t, q) {
    var b, w;
    if ((b = block(t, 'pics') || block(t, 'words'))) return b.items.map(function (x) { return x.open || x.w[0].toUpperCase(); }).join('');
    if ((b = block(t, 'code'))) return viaKey(t, b.items);
    if ((b = block(t, 'sums'))) { w = viaKey(t, b.items.map(function (s) { var r = s.op === '+' ? s.a + s.b : s.a - s.b; if (s.a > 20 || r < 1 || r > 20) throw new Error('пример вне 20'); return r; })); return t.flip ? reverse(w) : w; }
    if ((b = block(t, 'soup'))) return b.items.filter(function (l) { return b.no.indexOf(l) < 0; }).join('');
    if ((b = block(t, 'scram'))) { w = decode(b.mode, b.text); if (b.mode.t !== 'shift') return w; one(uniq(TASKS.shift10.filter(function (s) { return t.text.indexOf(s.q + '.') >= 0; }).map(function (s) { return s.a === b.mode.k; })).filter(Boolean), 'сдвиг'); return course(w); }
    if ((b = block(t, 'coords'))) return b.items.map(function (c) { return ABC[(Math.floor(c / 10) - 1) * 6 + c % 10 - 1]; }).join('');
    if ((b = block(t, 'groups'))) { w = ''; for (var i = 0; i < b.items[0].length; i++) b.items.forEach(function (g) { w += g[i]; }); return course(w); }
    if ((b = block(t, 'meta'))) return b.items.map(function (n) { return q.steps[n].clue; }).join('');
    throw new Error('непонятное задание ' + t.kind);
  }
  var AUTHORED = ['r3', 'm3', 'c3', 'r5', 'm5', 'r7', 'm7', 'r10'];
  function solve(t, q) {
    var b;
    if (!t.blocks.length) return one(PLACES.filter(function (p) { return AUTHORED.some(function (k) { return p[k] === t.text; }); }), 'загадка').id;
    if ((b = block(t, 'opts'))) { var n = numberOf(t); return one(b.items.filter(function (x) { return x.num === n; }), 'число ' + n).place; }
    if ((b = block(t, 'target'))) return one(block(t, 'codes').items.filter(function (x) { return x.code.join() === b.code.join(); }), 'код').place;
    if ((b = block(t, 'items'))) return one(left(b.items, t.rules), 'вычеркни').place;
    if ((b = block(t, 'notes'))) return one(truth(b.ids, b.items), 'записки');
    if ((b = block(t, 'look') || block(t, 'half') || block(t, 'tiles'))) { if (b.order && b.order.slice().sort().join() !== '0,1,2,3') throw new Error('потерян кусочек'); return b.place; }
    return wordTo(read(t, q));
  }
  function solveStep(s, q) {
    var ts = s.parts.map(function (p) { return p.task; }), act = ts.filter(function (t) { return t.kind !== 'patrol'; }), b;
    if (s.mode === 'glue') return wordTo(s.order.map(function (i) { return read(ts[i], q); }).join(''));
    if (s.mode === 'row') {
      var S = one(ts.filter(function (t) { return t.kind === 'rows'; }), 'шифровальщик'), n = sum(act.filter(function (t) { return t !== S; }).map(numberOf)); b = block(S, 'rows');
      return wordTo(decode(b.mode, one(b.items.filter(function (x) { return x.num === n; }), 'строка ' + n).text));
    }
    if (s.mode === 'sum') { var m = sum(act.map(numberOf)); return one(block(s.common, 'opts').items.filter(function (x) { return x.num === m; }), 'число ' + m).place; }
    if (s.mode === 'cross') { var rs = act.map(function (t) { return t.rules[0]; }); if (!needed(block(s.common, 'items').items, rs)) throw new Error('чьё-то правило лишнее'); return left(block(s.common, 'items').items, rs)[0].place; }
    if (s.mode === 'tiles') return block(s.common, 'tiles').place;
    var a = act.map(function (t) { return solve(t, q); });
    if (uniq(a).length !== 1) throw new Error('ответы не совпали');
    return a[0];
  }
  var PICTURES = ['pics', 'many', 'look', 'half', 'tiles'];
  function check(q) {
    var err = [], inp = q.input, N = inp.places.length, add = function (c, m) { if (!c) err.push(m); };
    add(N >= TASKS.minCards && N <= TASKS.maxCards && uniq(inp.places).length === N, 'нужно от 5 до 8 разных мест');
    add(q.cards.length === N && q.cards.every(function (c, i) { return c.n === i + 1; }), 'карточки потеряны или лишние');
    add(inp.places.indexOf(inp.gift) < 0, 'подарок спрятан там же, где карточка');
    add(q.kids.length >= 1 && q.kids.length <= TASKS.maxKids, 'детей от 1 до ' + TASKS.maxKids);
    add(uniq(q.kids.map(function (k) { return k.name.toLowerCase(); })).length === q.kids.length, 'имена совпали');
    add(byId[inp.gift] && byId[inp.gift].gift, 'сюда нельзя спрятать подарок');
    add(q.path.length === N + 1 && uniq(q.path).length === N + 1, 'место повторяется');
    add(q.path[N] === inp.gift, 'последняя карточка ведёт не к подарку');
    q.path.slice(0, N).forEach(function (id) { add(inp.places.indexOf(id) >= 0, 'место не выбрано родителем: ' + id); });
    q.steps.forEach(function (s, i) {
      add(s.to === q.path[i] && s.from === (i ? q.path[i - 1] : null), 'разрыв после шага ' + i);
      add(!i || s.type !== q.steps[i - 1].type, 'тип задания повторился подряд: ' + s.type);
      add(s.hint && byId[s.to] && byId[s.to].word, 'нет ответа или подсказки: ' + i);
      s.parts.forEach(function (p) { var k = p.task.kind; add(q.team ? (TASKS.teamKinds[k] || []).indexOf(p.kid.band) >= 0 : allowed(p.kid.band, q.printer).indexOf(k) >= 0, 'задание не по возрасту: ' + k + ', ' + p.kid.band); });
      add(i === N || JSON.stringify([s.common, s.parts.map(function (p) { return p.task.blocks; })]).indexOf('"place":"' + inp.gift + '"') < 0, 'место подарка видно раньше времени: ' + i);
      add(s.parts.length === q.kids.length, 'кто-то остался без дела');
      try { var got = solveStep(s, q); add(got === s.to, 'карточка ' + i + ' ведёт в ' + got); } catch (e) { err.push('карточка ' + i + ' (' + s.type + '): ' + e.message); }
      s.parts.map(function (p) { return p.task.blocks; }).concat([s.common]).forEach(function (bs) {
        bs.forEach(function (b) {
          add(q.printer || (PICTURES.indexOf(b.b) < 0 && !(b.items || []).some(function (x) { return x && x.pic && b.b === 'items'; })), 'картинка без принтера');
          if (['opts', 'codes', 'items'].indexOf(b.b) >= 0) b.items.forEach(function (x) { add(!x.place || x.place === s.to || q.path.indexOf(x.place) < 0, 'ложный вариант ведёт к чужой карточке'); });
        });
      });
    });
    return {ok: !err.length, errors: err, steps: q.steps.length};
  }
  return {build: build, edit: edit, check: check, solveStep: solveStep, place: byId, ABC: ABC, list: list};
})(typeof module !== 'undefined' ? require('../data/places.js') : PLACES, typeof module !== 'undefined' ? require('../data/tasks.js') : TASKS, typeof module !== 'undefined' ? require('../data/theme-newyear.js') : THEME);
if (typeof module !== 'undefined') module.exports = Engine;
