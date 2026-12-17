/* КАК ВЫГЛЯДИТ КВЕСТ: карточка, письмо, диплом, шпаргалка, листы A4 и текст для переписывания. */
var View = (function () {
  var P = Engine.place;
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  function low(id) { return P[id].word.toLowerCase(); }
  function sym(c) { return typeof c === 'number' ? '<div class="num2">' + c + '</div>' : icon(c); }
  var slot = '<div class="slot"></div>';

  function word(i) { return i.place ? low(i.place) : i.w; }
  function crop(id, box) { return '<svg class="ic" viewBox="' + box + '" aria-hidden="true">' + ICONS[id] + '</svg>'; }
  var blocks = {
    many: function (b) { return '<div class="many">' + b.items.map(function (i) { return icon(i); }).join('') + '</div>'; },
    opts: function (b) { return '<div class="opts n' + b.items.length + '">' + b.items.map(function (o) { return '<div class="opt"><b>' + o.num + '</b>' + icon(o.place) + low(o.place) + '</div>'; }).join('') + '</div>'; },
    pics: function (b) { return '<div class="row fit">' + b.items.map(function (x) { return '<div class="cell">' + (x.open ? '<div class="open">' + x.open + '</div>' : icon(x.pic)) + '<div class="slot">' + (x.open || '') + '</div></div>'; }).join('') + '</div>'; },
    words: function (b) { return '<div class="words">' + b.items.map(function (x) { return x.open ? '«' + x.open + '»' : x.w; }).join(', ') + '</div>'; },
    target: function (b) { return '<div class="target">' + b.code.map(function (c) { return icon(c); }).join('') + '</div>'; },
    codes: function (b) { return '<div class="opts n' + b.items.length + '">' + b.items.map(function (o) { return '<div class="opt"><div class="code">' + o.code.map(function (c) { return icon(c); }).join('') + '</div>' + icon(o.place) + low(o.place) + '</div>'; }).join('') + '</div>'; },
    code: function (b) { return '<div class="row fit">' + b.items.map(function (c) { return '<div class="cell s">' + sym(c) + slot + '</div>'; }).join('') + '</div>'; },
    key: function (b) { return '<div class="keyh">Ключ</div><div class="key">' + b.items.map(function (k) { return '<span>' + (typeof k.code === 'number' ? '<i>' + k.code + '</i>' : icon(k.code)) + '<b>' + k.letter + '</b></span>'; }).join('') + '</div>'; },
    sums: function (b) { return '<div class="row sums">' + b.items.map(function (s) { return '<div class="sumc">' + s.a + ' ' + s.op + ' ' + s.b + slot + '</div>'; }).join('') + '</div>'; },
    items: function (b, q) { var pic = q.printer && q.low < 7; return '<div class="opts n' + b.items.length + (pic ? '' : ' txt') + '">' + b.items.map(function (x) { return '<div class="opt">' + (pic ? icon(x.pic || x.place) : '') + word(x) + '</div>'; }).join('') + '</div>'; },
    soup: function (b) { return '<div class="soup">' + b.items.join('') + '</div>'; },
    scram: function (b) { return '<div class="scram' + (b.text.length > 11 ? ' long' : '') + '">' + b.text + '</div>'; },
    rows: function (b) { return '<div class="rows">' + b.items.map(function (r) { return '<div><b>' + r.num + '</b><span>' + r.text + '</span></div>'; }).join('') + '</div>'; },
    abc: function () { return '<div class="abc">' + Engine.ABC.split('').join(' ') + '</div>'; },
    grid: function () { var o = '<table class="sq"><tr><th></th>', i; for (i = 1; i < 7; i++) o += '<th>' + i + '</th>'; for (i = 0; i < 36; i++) { if (i % 6 === 0) o += '</tr><tr><th>' + (i / 6 + 1) + '</th>'; o += '<td>' + (Engine.ABC[i] || '·') + '</td>'; } return o + '</tr></table>'; },
    coords: function (b) { return '<div class="row fit">' + b.items.map(function (c) { return '<div class="cell s">' + sym(c) + slot + '</div>'; }).join('') + '</div>'; },
    groups: function (b) { return '<div class="scram grp">' + b.items.map(function (g) { return '<span>' + g + '</span>'; }).join('') + '</div>'; },
    notes: function (b) { return '<div class="opts n3 notes">' + b.ids.map(function (id, i) { return '<div class="opt"><b>' + low(id) + '</b>' + noteText(b.items[i], id) + '</div>'; }).join('') + '</div>'; },
    meta: function (b) { return '<div class="row fit">' + b.items.map(function (n) { return '<div class="cell s"><div class="num2">№' + n + '</div>' + slot + '</div>'; }).join('') + '</div>'; },
    look: function (b) { return '<div class="big1">' + icon(b.place) + '</div>'; },
    half: function (b) { return '<div class="big1 half1">' + crop(b.place, '0 0 34 64') + '<i></i></div>'; },
    tiles: function (b) { return '<div class="tiles">' + b.order.map(function (t) { return crop(b.place, (t % 2) * 32 + ' ' + (t > 1 ? 32 : 0) + ' 32 32'); }).join('') + '</div>'; }
  };
  function noteText(n, at) { return n.place === at ? (n.no ? '«Донесения здесь нет»' : '«Донесение здесь»') : (n.no ? '«Там, где ' + low(n.place) + ', донесения нет»' : '«Донесение там, где ' + low(n.place) + '»'); }

  function part(p, q) {
    var t = p.task, guard = t.kind === 'patrol';
    return '<div class="part b' + p.kid.band + (guard ? ' guard' : '') + (t.blocks.length ? '' : ' art') + '">' + (q.team ? '<div class="who">' + esc(p.kid.name) + (guard ? ' <small>в дозоре</small>' : '') + '</div>' : '') + '<div class="q">' + esc(t.text) + '</div>' +
      t.blocks.map(function (b) { return blocks[b.b](b, q); }).join('') + (t.note ? '<p class="note">' + t.note + '</p>' : '') + '</div>';
  }
  function body(s, q) {
    return '<div class="parts ' + (q.team ? 'team k' + q.kids.length : 'solo') + '">' + s.parts.map(function (p) { return part(p, q); }).join('') + '</div>' +
      (s.common.length ? '<div class="common"><div class="q">' + s.ask + '</div>' + s.common.map(function (b) { return blocks[b.b](b, q); }).join('') + '</div>' : '');
  }
  function foot(s, q) {
    var o = (s.owner ? 'Это вещь агента по имени ' + esc(s.owner) + '. ' : '');
    return q.team ? '<p class="join">' + s.join.replace(/[<>&]/g, '') + ' ' + o + (s.finder && !s.last ? '<span>Следующую карточку достаёт ' + esc(s.finder) + '.</span>' : '') + '</p>' : '';
  }
  function route(s, N) {
    var left = N - s.n, w = left === 1 ? 'карточка' : left < 5 ? 'карточки' : 'карточек';
    return '<div class="route"><span class="rt">' + (left ? 'До подарка ещё ' + left + ' ' + w : 'Последняя! Дальше тайник') + '</span><span class="prog" aria-hidden="true"><i style="width:' + Math.round(s.n / N * 100) + '%"></i></span></div>';
  }
  function counts(s, id) { return s.parts.some(function (p) { return p.task.blocks.some(function (b) { return b.b === 'many' && b.items.indexOf(id) >= 0; }); }); }
  function card(s, q) {
    var pic = s.pic && !counts(s, s.pic) ? ICONS[s.pic] : '';
    return '<article class="card"><div class="cin">' + ART.cap() + '<div class="chead"><div class="num">№ ' + s.n + '</div><div class="t">' + THEME.tasks[s.type] + '</div><div class="stamp">' + s.stamp + '</div></div>' + route(s, q.total) +
      '<div class="cbody"><div class="joke">' + ART.bird() + '<p class="line">' + esc(s.line) + '</p></div>' + body(s, q) + foot(s, q) + (s.clue ? '<div class="clue1">Улика<b>' + s.clue + '</b></div>' : '') + '<div class="scenebox">' + ART.scene(counts(s, 'paw') && s.scene === 2 || counts(s, 'robot') && s.scene === 7 ? 3 : s.scene, pic) + '</div></div></div></article>';
  }
  function letter(q) {
    var l = q.letter, s = q.steps[0];
    return '<article class="letter' + (q.team ? '' : ' l' + q.low) + '"><div class="cin"><div class="cbody"><div class="ltop">' + ART.stampMail() + '<div class="small">' + THEME.agency + '</div><h3>' + esc(l.hello) + '</h3>' +
      l.body.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>' +
      '<div class="clue"><b>' + l.lead + '</b>' + body(s, q) + foot(s, q) + '</div><div class="rules"><b>Правила агентства</b><ul>' + l.rules.map(function (r) { return '<li>' + r + '</li>'; }).join('') + '</ul></div>' +
      '<div class="lend"><p class="sign">' + ART.sign() + '<br>Снегирь Семёныч ' + ART.foot() + '</p>' + ART.walk() + '</div></div></div></article>';
  }
  /* бесплатное письмо */
  function free(l) {
    return '<article class="letter free l' + l.band + '"><div class="cin"><div class="cbody"><div class="ltop">' + ART.stampMail() + '<div class="small">' + THEME.agency + '</div><h3>' + esc(l.hello) + '</h3>' + l.body.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>' +
      '<div class="clue"><b>' + l.lead + '</b><div class="q" style="margin:0">' + esc(l.riddle) + '</div></div><div class="lend"><p class="sign">' + ART.sign() + '<br>Снегирь Семёныч ' + ART.foot() + '</p>' + ART.walk() + '</div></div></div></article>';
  }
  function freeSheet(l) { return settle(['<div class="sheet">' + free(l) + '</div>'])[0]; }
  function diploma(q, i) {
    var f = q.final, k = f.kids[i || 0];
    return '<article class="diploma' + (q.team ? ' small1' : '') + '">' + (q.team ? ART.garland(702, 513, 11) : ART.garland(710, 1040, 11)) + '<div class="din"><div class="dt">' + f.title + '</div><h3>' + esc(k.name) + '</h3><div class="rank">' + k.rank + '</div>' + ART.party() +
      '<p>' + f.text + '</p>' + (f.extra && !q.team ? '<p>' + f.extra + '</p>' : '') + (f.gift ? '<p><b>' + f.gift + '</b></p>' : '') + '<div class="dsign"><p class="sign">' + ART.sign() + '<br>Снегирь Семёныч ' + ART.foot() + '</p>' + ART.medal() + '</div></div></article>';
  }
  function diplomas(q) { return q.kids.map(function (k, i) { return diploma(q, i); }); }
  function placeName(id, q) { var p = P[id]; return p.name + (p.own ? (q.owners[id] ? ' (' + esc(q.owners[id]) + ')' : ' ребёнка') : ''); }
  function say(s, q) {
    return s.parts.map(function (p) { var t = p.task; return t.say && t.say !== P[s.to].word ? (q.team ? esc(p.kid.name) + ': ' : '') + esc(t.say) : ''; }).filter(Boolean).concat(s.total ? 'вместе ' + s.total : []).join('; ');
  }
  function prep(q) {
    var n = q.cards.length, gift = P[q.input.gift], where = 'Место: ' + gift.name.toLowerCase() + '. ', young = q.low < 7, li = [];
    if (q.printer) li.push('Напечатайте листы' + (q.kids.length < 3 ? ', разрежьте карточки пополам' : '') + '. Сложите каждую карточку текстом внутрь и напишите номер снаружи.');
    else li.push('Возьмите ' + n + ' бумажек и поставьте номера от 1 до ' + n + '. Перепишите на них карточки или показывайте их с телефона: нашли бумажку 3, открываете карточку 3.');
    li.push('Разложите карточки по списку ниже за 10 минут до игры, пока дети не видят.');
    li.push(q.input.big ? 'Подарок большой, он ждёт в закрытой комнате. В тайник положите ' + (q.printer ? (q.team ? 'дипломы' : 'диплом') : 'записку «Подарок у взрослых. Пароль: снег идёт»') + '. ' + where + gift.gift :
      'Спрячьте ' + (q.team && q.input.gifts === 'own' ? 'подарки в одном месте и подпишите каждый' : 'подарок') + '. ' + where + gift.gift + (q.printer ? ' Рядом положите ' + (q.team ? 'дипломы.' : 'диплом.') : ''));
    li.push('По желанию: положите в тайник любую варежку, а в неё записку «Спасибо, агент! Д. М.». Рядом можно усадить плюшевого мишку: медведь нашёлся.');
    li.push(young ? 'Прочитайте письмо вслух. Карточки тем, кто ещё не читает, тоже читает взрослый.' : 'Отдайте письмо, карандаш и листок для черновика: на нём удобно записывать улики из углов карточек.');
    return '<ol class="prep">' + li.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>';
  }
  function cheat(q, live) {
    return '<table class="cheat"><thead><tr><th>№</th><th>Куда положить</th><th>Ответ</th><th>Запасная подсказка</th></tr></thead><tbody>' + q.steps.map(function (s) {
      var x = say(s, q), w = s.n ? '<b>' + placeName(s.from, q) + '</b>' + P[s.from].hide : '<b>Письмо</b>Отдайте в начале.';
      return '<tr><td>' + (s.n || icon('mail')) + '</td><td data-l="Положить">' + w + '</td><td data-l="Ответ"><b>' + (s.last ? 'Тайник: ' : '') + low(s.to) + (s.owner ? ' (' + esc(s.owner) + ')' : '') + '</b>' + x + '</td><td data-l="Запасная подсказка">' + (s.last ? giftHint(s.to) : s.hint) + (live && s.n ? '<span class="edit"><button class="mini" data-swap="' + s.n + '">Заменить задание</button>' + (s.last || q.total <= TASKS.minCards ? '' : '<button class="mini" data-drop="' + s.n + '">Убрать</button>') + '</span>' : '') + '</td></tr>';
    }).join('') + '</tbody></table>';
  }
  function giftHint(id) { return P[id].hint.split('. ')[0].replace(/\.$/, '') + '. Ищи там!'; }
  function trouble(q) {
    var l = [
      ['Застряли', 'Сначала запасная подсказка, потом просто назовите место. Игра важнее победы над шифром.'],
      ['Пришли не туда', 'Скажите: «Штаб запутал следы». Перечитайте прошлую карточку.'],
      ['Нашли карточку раньше времени', 'Заберите её и отдайте, когда дойдёт очередь. Порядок по номерам.'],
      ['Карточка пропала или порвалась', 'Найдите её во вкладке «Карточки» или сразу назовите место из шпаргалки.'],
      ['Устали', 'На телефоне удерживайте кнопку с замком и нажмите «Короче». С бумагой отдайте сразу карточку № ' + q.cards.length + (q.cards[q.cards.length - 1].type === 'meta' ? ' и назовите ответ: она собирается из букв с остальных карточек.' : ', она ведёт к тайнику.')],
    ];
    var low = q.kids.some(function (k) { return k.band === 3; });
    if (q.input.pet || low) l.push([q.input.pet ? 'Питомец нашёл карточку первым' : 'Малыш тянет всё в рот', 'Держите карточки на уровне глаз ребёнка, не на полу. ' + (low ? 'Скотч, кнопки и мелкие подарки уберите подальше.' : 'Порвал — дайте ту же карточку с телефона.')]);
    if (q.input.gift === 'tree' || q.path.indexOf('tree') >= 0) l.push(['Под ёлкой много подарков', 'Привяжите к нужному бантик или наклейку и скажите: ищем подарок с бантиком.']);
    if (q.team) l.push(['Старший решает за всех', 'Напомните правило: помогать вопросом, ответ говорит хозяин задания.'], ['Кто-то ушёл из игры', 'Его часть решает взрослый, ответы в шпаргалке.']);
    if (!q.printer) l.push(['Сел телефон', 'Заранее перепишите на бумагу ответы из шпаргалки: с ними игру можно довести на словах.']);
    return '<div class="trouble"><h3>Если что-то пошло не так</h3><dl>' + l.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>'; }).join('') + '</dl></div>';
  }

  function pairsUp(a) { for (var i = 0, o = []; i < a.length; i += 2) o.push('<div class="sheet two"><div class="half">' + a[i] + '</div>' + (a[i + 1] ? '<div class="half">' + a[i + 1] + '</div>' : '') + '</div>'); return o; }
  function sheets(q) {
    var id = '<div class="qid">Комплект ' + q.id + '</div>', cs = q.cards.map(function (c) { return card(c, q); }), out = [];
    out.push('<div class="sheet adult"><h2>Шпаргалка для взрослых. Детям не показывать</h2>' + prep(q) + cheat(q) + id + '</div>', '<div class="sheet adult"><h2>Шпаргалка, продолжение</h2>' + trouble(q) + id + '</div>', '<div class="sheet">' + letter(q) + '</div>');
    out = out.concat(q.kids.length > 2 ? cs.map(function (c) { return '<div class="sheet">' + c + '</div>'; }) : pairsUp(cs));
    return settle(out.concat(q.team ? pairsUp(diplomas(q)) : '<div class="sheet">' + diploma(q) + '</div>'));
  }
  /* Подгонка: сначала убираем рисунок, потом чуть уменьшаем содержимое. Задание важнее украшений. */
  function settle(list) {
    var d = document.createElement('div'); d.style.cssText = 'position:absolute;left:-9999px;top:0;width:794px'; d.innerHTML = list.join(''); document.body.append(d);
    var over = function (e) { return e.scrollHeight > e.clientHeight + 1; }, all = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
    var a = all('.adult'); if (a.length) { var tr = a[1].querySelector('.trouble'); a[0].insertBefore(tr, a[0].querySelector('.qid'));   // «если что» помещается на первый лист? Экономим бумагу
    for (var y = .97; over(a[0]) && y > .9; y -= .02) all('.cheat, .prep, .trouble', a[0]).forEach(function (t) { t.style.zoom = y; });
    if (over(a[0])) { all('.cheat, .prep, .trouble', a[0]).forEach(function (t) { t.style.zoom = ''; }); a[1].insertBefore(tr, a[1].querySelector('.qid')); } else a[1].remove(); }
    all('.sheet .card').forEach(function (c, i) {
      var b = c.querySelector('.cbody'), box = c.querySelector('.scenebox');
      if (box.clientHeight < 70) { box.remove(); if (!c.querySelector('.clue1')) { b.insertAdjacentHTML('beforeend', '<div class="mini1">' + ART.small(i) + '</div>'); b.classList.add('hasmini'); } }
      if (over(b)) c.classList.add('tight');
      for (var z = .97; over(b) && z > .8; z -= .03) all('.parts,.common', c).forEach(function (t) { t.style.zoom = z; });
    });
    [['.letter .cbody', '.ltop p, .rules, .clue'], ['.diploma', '.din > *'], ['.adult', '.cheat, .prep, .trouble']].forEach(function (r) {
      all(r[0]).forEach(function (box) { for (var z = .97; over(box) && z > .74; z -= .03) all(r[1], box).forEach(function (t) { t.style.zoom = z; }); });
    });
    var out = Array.prototype.map.call(d.children, function (c) { return c.outerHTML; }); d.remove(); return out;
  }

  /* обычный текст: переписать от руки или отправить себе */
  var G = TASKS.glyph, g = function (c) { return G[c] || c; };
  var plain = {
    opts: function (b) { return b.items.map(function (o) { return o.num + ' — ' + low(o.place); }).join('\n'); },
    words: function (b) { return b.items.map(function (x) { return x.open || x.w; }).join(', '); },
    target: function (b) { return 'Код: ' + b.code.map(g).join(' '); },
    codes: function (b) { return b.items.map(function (o) { return o.code.map(g).join(' ') + ' — ' + low(o.place); }).join('\n'); },
    code: function (b) { return b.items.join(' – '); }, coords: function (b) { return b.items.join(' – '); },
    key: function (b) { return 'Ключ: ' + b.items.map(function (k) { return k.code + '=' + k.letter; }).join(', '); },
    sums: function (b) { return b.items.map(function (s) { return s.a + s.op + s.b; }).join('   '); },
    items: function (b) { return b.items.map(word).join(', '); },
    soup: function (b) { return b.items.join(' '); }, scram: function (b) { return b.text; }, groups: function (b) { return b.items.join('   '); },
    rows: function (b) { return b.items.map(function (r) { return r.num + ' — ' + r.text; }).join('\n'); },
    abc: function () { return 'Алфавит: ' + Engine.ABC; },
    grid: function () { for (var i = 0, o = '   1 2 3 4 5 6'; i < 33; i++) o += (i % 6 ? ' ' : '\n' + (i / 6 + 1) + '  ') + Engine.ABC[i]; return o; },
    notes: function (b) { return b.ids.map(function (id, i) { return low(id) + ': ' + noteText(b.items[i], id); }).join('\n'); },
    meta: function (b) { return b.items.map(function (n) { return '№' + n; }).join(', '); }
  };
  function text(s, q) {
    var pl = function (bs) { return bs.map(function (b) { return '\n' + plain[b.b](b); }).join(''); };
    return s.parts.map(function (p) { return (q.team ? p.kid.name + '. ' : '') + p.task.text + pl(p.task.blocks); }).join('\n\n') + (s.common.length ? '\n\n' + s.ask + pl(s.common) : '') +
      (q.team ? '\n\n' + s.join + (s.owner ? ' Это вещь агента по имени ' + s.owner + '.' : '') : '') + (s.clue ? '\n\nУлика: ' + s.clue : '');
  }
  return {free: free, freeSheet: freeSheet, card: card, letter: letter, diploma: diploma, diplomas: diplomas, cheat: cheat, prep: prep, trouble: trouble, sheets: sheets, text: text, esc: esc, giftHint: giftHint};
})();
