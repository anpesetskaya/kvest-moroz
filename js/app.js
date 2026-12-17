/* ЭКРАНЫ И ПУТЬ ПОКУПАТЕЛЯ: письмо → анкета → места → начало квеста → оплата → проверка маршрута → игра */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, app = $('#app'), esc = View.esc, P = Engine.place, PR = CONFIG.prices;
  var KEY = 'quest-v3', DAYS = 30, HINT_AFTER = 60, inClaude = !!window.claude, downloads = null, busy = false;
  if (inClaude && window.claude.use) window.claude.use('downloads').then(function (d) { downloads = d; }).catch(function () {});

  var blank = function () { return {n: 1, kids: [0, 1, 2, 3].map(function () { return {name: '', band: 0}; }), interests: [], pet: '', petKind: 'cat', printer: null, len: 8, lenSet: false, gifts: 'one', big: false, places: [], gift: '', first: '', praise: {ids: [], text: ''}}; };
  var F = blank(), S = {screen: 'home', raw: null, words: {}, quest: null, token: '', seed: 1, example: '', tab: 'cheat', tried: false, play: -1, hint: false, answer: false, opened: 0, gate: false, arm: '', fail: '', auto: false, done: false, start: 0, code: '', codeErr: '', fb: {rate: '', age: '', text: '', contact: ''}, fbSent: false, fbFrom: 'home'};

  /* ---------- мелочи ---------- */
  function rub(n) { var s = (Math.round(n * 100) / 100).toFixed(n % 1 ? 2 : 0).replace('.', ','); return s.replace(/\B(?=(\d{3})+(,|$))/g, ' ') + ' BYN'; }
  function rur(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ' ') + ' ₽'; }
  function price() { return rub(F.n > 1 ? PR.team : PR.one); }
  function clean(s, n) { return s.replace(/[⟦⟧]/g, '').replace(/\s+/g, ' ').trim().slice(0, n || 16); }
  function toast(t) { document.querySelectorAll('.toast').forEach(function (x) { x.remove(); }); var e = document.createElement('div'); e.className = 'toast'; e.setAttribute('role', 'status'); e.textContent = t; document.body.append(e); setTimeout(function () { e.remove(); }, 3600); }
  function go(s) { S.screen = s; S.arm = ''; S.tried = false; draft(); render(); scrollTo(0, 0); var h = $('h1,h2', app); if (h) { h.tabIndex = -1; h.focus({preventScroll: true}); h.style.outline = 'none'; } }
  function input() {
    return {kids: F.kids.slice(0, F.n).map(function (k) { return {name: clean(k.name), band: k.band}; }), interests: F.interests, pet: clean(F.pet), petKind: F.petKind, printer: F.printer, places: F.places, gift: F.gift, gifts: F.gifts, big: F.big,
      first: F.places.indexOf(F.first) >= 0 ? F.first : '', praise: {ids: F.praise.ids, text: ownText()}, seed: S.seed};
  }
  var FLOOR = ['boot', 'rug'];   // на полу: кошка утащит, малыш потянет в рот
  function careful() { return !!clean(F.pet) || F.kids.slice(0, F.n).some(function (k) { return k.band === 3; }); }
  function ownText() { var t = clean(F.praise.text, 120); return t && !/[.!?…]$/.test(t) ? t + '.' : t; }
  function set(raw, words) { S.raw = raw; S.words = words; S.quest = Api.fill(raw, words); }
  function seg(name, items, val, cls) {
    return '<div class="seg ' + (cls || '') + '" role="group">' + items.map(function (i) { return '<button type="button" id="' + name + '-' + i[0] + '" data-set="' + name + '" data-v="' + i[0] + '" aria-pressed="' + (Array.isArray(val) ? val.indexOf(i[0]) >= 0 : String(val) === String(i[0])) + '">' + (i[2] ? icon(i[2]) : '') + i[1] + '</button>'; }).join('') + '</div>';
  }
  function ages(i) { return seg('band' + i, Object.keys(TASKS.bands).map(function (b) { return [b, TASKS.bands[b].label]; }), F.kids[i].band, 'ages') + err(!F.kids[i].band, 'Выберите возраст, от него зависят тексты и задания.'); }
  function err(c, t) { return S.tried && c ? '<p class="err" role="alert">' + t + '</p>' : ''; }
  function showErr() { render(); var e = $('.err'); if (e) e.scrollIntoView({block: 'center'}); }
  async function work(btn, label, fn) {   // кнопка занята, пока идёт запрос
    if (busy) return; busy = true; var old = btn && btn.textContent; if (btn) { btn.disabled = true; btn.textContent = label; }
    try { return await fn(); } finally { busy = false; if (btn && btn.isConnected) { btn.disabled = false; btn.textContent = old; } }
  }
  var order = ['form', 'places', 'preview', 'pay', 'result'];
  function shell(back, tab, html) {
    var n = order.indexOf(S.screen);
    return '<main class="night main"><div class="wrap"><div class="bar"><button data-go="' + back[0] + '">' + back[1] + '</button>' + (S.example || n < 0 ? '' : '<div class="stepn">Шаг ' + (n + 1) + ' из ' + order.length + '</div>') + '</div><div class="folder"><div class="tab">' + tab + '</div><div class="paper">' + html + '</div></div></div></main>';
  }
  function kidName(i, label) {
    var k = F.kids[i], twin = F.kids.slice(0, i).some(function (x) { return clean(x.name) && clean(x.name).toLowerCase() === clean(k.name).toLowerCase(); });
    return '<fieldset><label class="lab" for="name' + i + '">' + label + ' <span>или прозвище</span></label><input type="text" id="name' + i + '" data-name="' + i + '" maxlength="16" autocomplete="off" value="' + esc(k.name) + '" placeholder="' + ['Миша', 'Аня', 'Марк', 'Лиза'][i] + '">' +
      err(!clean(k.name), 'Напишите имя, так ребёнок поймёт, что письмо ему.') + err(twin, 'Имена совпали. Добавьте букву или прозвище, например «Саша Б.», чтобы дети не перепутали задания.') + '</fieldset>';
  }
  function freeLetter() {
    var k = F.kids[0], T = THEME.free[k.band], v = function (s) { return s.replace('{n}', clean(k.name)); }, own = ownText();
    var ps = THEME.praise.filter(function (p) { return F.praise.ids.indexOf(p.id) >= 0; });
    ps = k.band === 3 && ps.length ? ['Я знаю: ' + ps.map(function (p) { return p.say; }).join(', ').replace(/, ([^,]*)$/, ' и $1') + '. Молодец!'] : ps.map(function (p) { return p.text; });
    var first = F.first || TASKS.starters[0];
    return {band: k.band, hello: v(T.hello), body: T.start.concat(ps.length || own ? ps : T.plain, own ? 'И ещё я знаю вот что: ' + own : [], T.end), lead: T.lead, riddle: P[first]['r' + k.band], place: first};
  }

  /* ---------- экраны ---------- */
  var privacy = Api.remote ? 'Имя, кличка и ваши слова остаются на этом устройстве. На сервер уходят только возраст, интересы и список мест.' : 'Анкета остаётся на этом устройстве и никуда не отправляется.';
  var screens = {
    home: function () { return $('#home').innerHTML; },
    letter: function () {
      return shell(['home', 'На главную'], 'Почта Деда Мороза', '<h2>Бесплатное письмо от Деда Мороза</h2><p>Без регистрации. Хватит одной минуты.</p>' + kidName(0, 'Имя ребёнка') + '<fieldset><legend>Возраст</legend>' + ages(0) + '</fieldset>' +
        '<fieldset><legend>За что похвалить <span>до трёх, можно пропустить</span></legend>' + seg('praise', THEME.praise.map(function (p) { return [p.id, p.label]; }), F.praise.ids, 'chips') + '</fieldset>' +
        '<fieldset><label class="lab" for="own">Своими словами <span>по желанию</span></label><input type="text" id="own" maxlength="120" autocomplete="off" value="' + esc(F.praise.text) + '" placeholder="ты больше не боишься темноты"><p class="small" style="margin-top:8px">В письме будет: «И ещё я знаю вот что: …»</p></fieldset>' +
        '<div class="go"><button class="btn wide" data-act="write">Написать письмо</button><p class="small" style="margin-top:14px">' + privacy + '</p></div>');
    },
    ready: function () {
      var l = freeLetter();
      return shell(['letter', 'Изменить письмо'], 'Почта Деда Мороза', '<h2>Письмо готово</h2><div style="margin-top:16px">' + View.free(l) + '</div><div class="btns"><button class="btn" data-act="show">Показать ребёнку</button><button class="btn alt" data-act="lpic">Сохранить картинкой</button><button class="btn alt" data-act="lpdf">Сохранить PDF</button></div>' +
        '<section class="adultbox"><h3>Для взрослых</h3><p>Ответ на загадку: <b>' + P[l.place].word.toLowerCase() + '</b>. Положите туда открытку или конфету, и письмо уже станет маленькой игрой.</p><button class="link" data-act="riddle">Поставить другую загадку</button>' +
        '<h3 style="margin-top:18px">А дальше может быть целый квест</h3><p>С этой загадки начнётся маршрут по вашему дому: от 5 до 8 карточек, а в конце спрятанный подарок. Анкета займёт примерно 3 минуты, принтер не нужен.</p><p><b>' + rub(PR.one) + ' для одного ребёнка, ' + rub(PR.team) + ' для двоих и больше.</b> Первые две карточки покажем бесплатно.</p><button class="btn wide" data-act="continue">Собрать квест с этой загадкой</button></section>');
    },
    form: function () {
      var pet = clean(F.pet);
      return shell([F.first && clean(F.kids[0].name) ? 'ready' : 'home', 'Назад'], 'Личное дело', '<h2>Кто будет агентом?</h2><p>Фамилия, адрес и школа не нужны. Квест стоит ' + rub(PR.one) + ', для двоих и больше ' + rub(PR.team) + '. Начало увидите до оплаты.</p>' +
        '<fieldset><legend>Сколько детей играет</legend>' + seg('n', [[1, 'Один'], [2, 'Двое'], [3, 'Трое'], [4, 'Четверо']], F.n, 'ages') + '</fieldset>' +
        F.kids.slice(0, F.n).map(function (k, i) { return '<div' + (i ? ' class="kid"' : '') + '>' + kidName(i, F.n > 1 ? ['Первый', 'Второй', 'Третий', 'Четвёртый'][i] + ' агент: имя' : 'Имя ребёнка') + '<fieldset><legend>Возраст</legend>' + ages(i) + '</fieldset></div>'; }).join('') +
        (F.n > 1 ? '<p class="small" style="margin-top:14px">Если ребёнок читает лучше или хуже ровесников, смело берите соседний возраст.</p><fieldset><legend>Подарок</legend>' + seg('gifts', [['one', 'Один на всех'], ['own', 'У каждого свой']], F.gifts) + '</fieldset>' : '') +
        '<fieldset><legend>' + (F.n > 1 ? 'Что любят' : 'Что любит') + ' <span>до двух, можно пропустить</span></legend>' + seg('like', THEME.interests.map(function (x) { return [x.id, x.label, x.icon]; }), F.interests, 'chips') + '</fieldset>' +
        '<fieldset><label class="lab" for="pet">Кличка питомца <span>если есть</span></label><input type="text" id="pet" maxlength="16" autocomplete="off" value="' + esc(F.pet) + '" placeholder="Барсик"><div id="petkind" style="margin-top:8px"' + (pet ? '' : ' hidden') + '>' + seg('petKind', [['cat', 'Кошка'], ['dog', 'Собака'], ['other', 'Другой зверь']], F.petKind) + '</div></fieldset>' +
        '<fieldset><legend>Как играем</legend>' + seg('printer', [['0', 'Без принтера'], ['1', 'Напечатаю карточки']], F.printer === null ? '' : F.printer ? '1' : '0') + '<p class="small" style="margin-top:8px">Без принтера: карточки показывает телефон, а по дому лежат бумажки с номерами.</p>' + err(F.printer === null, 'Выберите вариант, от него зависят задания.') + '</fieldset>' +
        '<div class="go"><button class="btn wide" data-act="form">Выбрать места</button><p class="small" style="margin-top:14px">' + privacy + '</p></div>');
    },
    places: function () {
      var n = F.places.length, M = F.len, spot = function (p, on, off, kind) {
        return '<button type="button" class="spot" id="' + kind + '-' + p.id + '" data-' + kind + '="' + p.id + '" aria-pressed="' + on + '"' + (off ? ' disabled' : '') + '>' + icon(p.id) + p.name + (on ? '<span class="mark">' + icon('check') + '</span>' : '') + '</button>';
      };
      return shell(['form', 'Назад к анкете'], 'Карта дома', '<h2>Где прячем карточки?</h2><p>Отмечайте только то, что у вас есть. Порядок подберём сами. Плиты, окон, балкона, аптечки и всего высокого в списке нет.</p>' +
        '<fieldset style="margin-top:14px"><legend>Сколько карточек</legend>' + seg('len', [5, 6, 7, 8].map(function (x) { return [x, x]; }), M, 'nums') + '<p class="small" style="margin-top:8px">5–6 лучше для малышей, небольшого дома и усталого вечера. Лишнее можно убрать и потом.</p></fieldset>' +
        '<div class="count"><span aria-live="polite">Выбрано ' + n + ' из ' + M + '</span><button class="link" data-act="auto">' + (n === M ? 'Сбросить' : 'Выбрать за меня') + '</button></div>' +
        (careful() ? '<p class="small">Дома ' + (clean(F.pet) ? 'питомец' : 'малыш') + ', поэтому ботинок и коврик убрали: на полу карточку утащат или погрызут.</p>' : '') +
        '<div class="spots">' + PLACES.filter(function (p) { return !careful() || FLOOR.indexOf(p.id) < 0 || F.places.indexOf(p.id) >= 0; }).map(function (p) { var on = F.places.indexOf(p.id) >= 0; return spot(p, on, !on && (n >= M || F.gift === p.id), 'spot'); }).join('') + '</div>' +
        (F.first ? '<p class="hintline">' + (F.places.indexOf(F.first) >= 0 ? 'Первой будет загадка из вашего письма: ' + P[F.first].word.toLowerCase() + '.' : 'Загадка из письма вела сюда: ' + P[F.first].word.toLowerCase() + '. Вы убрали это место, поэтому в квесте будет новое письмо.') + '</p>' : '') +
        (S.auto ? '<p class="hintline">Проверьте, что всё отмеченное у вас есть и ребёнок дотянется до этого сам.</p>' : '') +
        err(n !== M, 'Нужно ещё мест: ' + (M - n) + '.') + (S.tried && n < M && n >= TASKS.minCards ? '<button class="btn alt wide" data-act="shorter">Больше мест нет, сделать квест на ' + n + '</button>' : S.tried && n < TASKS.minCards ? '<p class="small">Меньше ' + TASKS.minCards + ' мест не получится: квест кончится, не начавшись.</p>' : '') +
        '<fieldset><legend>А где спрячем подарок? <span>отдельное место, без карточки</span></legend><div class="spots">' + PLACES.filter(function (p) { return p.gift; }).map(function (p) { return spot(p, F.gift === p.id, F.places.indexOf(p.id) >= 0, 'gift'); }).join('') + '</div>' + err(!F.gift, 'Выберите место для подарка. Если нужное занято карточкой, снимите с него отметку выше.') +
        '<p class="lab" style="margin-top:18px">Подарок помещается в тайник?</p>' + seg('big', [['0', 'Да'], ['1', 'Нет: большой, хрупкий или живой']], F.big ? '1' : '0') +
        (F.gift ? '<p style="margin-top:12px"><b>Как спрятать:</b> ' + (F.big ? 'подарок ждёт в закрытой комнате, а здесь лежит ' + (F.printer ? 'диплом' : 'записка') + ' с паролем. ' : '') + P[F.gift].gift + '</p>' : '') + '</fieldset>' +
        (S.fail ? '<div class="failbox" role="alert"><b>Квест не прошёл проверку, поэтому мы его не выдаём.</b><br>' + esc(S.fail) + '<br>Поменяйте одно из мест и соберите ещё раз.</div>' : '') +
        '<div class="go"><button class="btn wide" data-act="places">Собрать квест</button></div>');
    },
    preview: function () {
      var q = S.quest, m = q.total - 2;
      return shell(['places', 'Назад к местам'], 'Черновик дела', '<h2>Квест готов. Вот его начало</h2><p>Письмо и первые две карточки бесплатно.</p><div class="stack">' + View.letter(q) + View.card(q.cards[0], q) + View.card(q.cards[1], q) +
        '<div class="locked"><b>Ещё ' + m + (m < 5 ? ' карточки' : ' карточек') + ', ' + (q.team ? 'диплом каждому' : 'диплом') + ' и шпаргалка с ответами</b></div></div><div class="go"><button class="btn wide" data-go="pay">Открыть весь квест за ' + price() + '</button></div>');
    },
    pay: function () {
      var demo = !Api.remote || CONFIG.demo;
      return shell(['preview', 'Назад к началу квеста'], 'Касса', '<h2>Весь квест ' + ['для одного ребёнка', 'для двоих', 'для троих', 'для четверых'][F.n - 1] + '</h2><div class="sum">' + price() + '</div><p>Один платёж, без подписки. Из России: ' + rur(F.n > 1 ? PR.teamRub : PR.oneRub) + '.</p>' +
        '<ul class="plain"><li>' + icon('books') + 'Письмо и ' + F.len + ' карточек</li><li>' + icon('check') + 'Шпаргалка: куда положить, ответы, подсказки, что делать, если игра застряла</li><li>' + icon('plus') + 'Любое задание можно заменить или убрать</li><li>' + icon('star') + (F.n > 1 ? 'Именной диплом каждому' : 'Именной диплом') + '</li><li>' + icon('door') + (F.printer ? 'PDF для печати на A4 и игра с телефона' : 'Игра с телефона и текст, чтобы переписать от руки') + '</li></ul>' +
        (demo ? '<div class="demo"><b>Демо. Оплата не подключена.</b><br>Деньги не списываются, данные карты не нужны. Кнопка ниже просто открывает результат.</div><button class="btn wide" data-act="paid">Открыть квест (демо)</button>' : '<div class="demo"><b>Оплата картой ещё не подключена.</b><br>Сейчас квест можно открыть по коду.</div>') +
        '<fieldset><label class="lab" for="code">Есть код от компании?</label><div class="codebox"><input type="text" id="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20" placeholder="ABCDE-FGHJK" value="' + esc(S.code) + '"><button class="btn alt" data-act="redeem">Применить</button></div>' + (S.codeErr ? '<p class="err" role="alert">' + esc(S.codeErr) + '</p>' : '') + '</fieldset>');
    },
    result: function () {
      var q = S.quest, tabs = [['cheat', 'Шпаргалка'], ['cards', 'Карточки'], q.printer ? ['print', 'Печать'] : ['copy', 'Переписать']], t = S.tab, b = '', live = !S.example;
      if (t === 'cheat') b = '<h3>Что сделать до игры</h3>' + View.prep(q) + '<div class="okline">' + icon('check') + '<span>Маршрут проверен: каждая загадка ведёт в одно место, последняя к подарку</span></div>' + (live ? '<p class="small">Задание не подходит? Замените или уберите его. Остальные карточки останутся на месте, проверка пройдёт заново.</p>' : '') + View.cheat(q, live) + View.trouble(q);
      if (t === 'cards') b = (q.printer || S.example ? '' : '<p><button class="btn alt wide" data-act="pdf">Скачать PDF</button></p>') + '<div class="stack">' + View.letter(q) + q.cards.map(function (c) { return View.card(c, q); }).join('') + View.diplomas(q).join('') + '</div>';
      if (t === 'print') { var sh = View.sheets(q); b = '<p>Листов A4: ' + sh.length + '. Чёрно-белой печати достаточно.' + (q.kids.length < 3 ? ' Карточки разрежьте по пунктиру.' : ' Карточка занимает целый лист, чтобы всем хватило места.') + '</p><p class="small">Комплект ' + q.id + '. Этот номер напечатан на шпаргалке: так видно, что листы и телефон от одного квеста.</p><p><button class="btn wide" data-act="pdf">Скачать PDF</button></p>' + (inClaude ? '' : '<p><button class="btn alt wide" data-act="print">Напечатать сразу</button></p>') + '<div class="sheets">' + sh.map(function (s) { return '<div class="pw">' + s + '</div>'; }).join('') + '</div>'; }
      if (t === 'copy') b = '<p>Перепишите крупно, печатными буквами. Одна бумажка на одну карточку.</p><p><button class="btn alt wide" data-act="copy">Скопировать всё</button></p><div class="stack"><div class="copyc"><h3>Письмо</h3>' + esc(letterText(q)) + '</div>' + q.cards.map(function (c) { return '<div class="copyc"><h3>№ ' + c.n + '</h3><div class="g">' + esc(View.text(c, q)) + '</div></div>'; }).join('') + '</div>';
      return shell(['home', 'На главную'], q.team ? 'Дело команды' : 'Дело: ' + esc(q.kids[0].name), (S.example ? '<div class="ribbon">Готовый пример: ' + esc(S.example) + '</div>' : '') +
        (S.done ? '<div class="donebox"><h2>Подарок найден!</h2><p>Если игра удалась, порадуйте знакомых с детьми.</p><button class="btn wide" data-act="friends">Собрать квест для других детей</button><button class="link" data-act="link">Скопировать ссылку на сайт</button><button class="link" data-go="feedback">Рассказать, как прошло</button></div>' : '<h2>' + (S.example ? 'Так выглядит весь квест' : 'Проверьте маршрут и играйте') + '</h2>') +
        (!S.example && !S.done && !(S.start > 0) ? '<p style="margin-top:12px">Сначала разложите карточки по списку «Что сделать до игры» ниже, это минут 10. Потом начинайте.</p>' : '') +
        '<p style="margin-top:16px"><button class="btn ' + (S.done ? 'alt ' : '') + 'wide" data-act="play">' + (S.start > 0 ? 'Продолжить игру с карточки № ' + S.start : S.done ? 'Сыграть ещё раз' : S.example ? 'Попробовать как ребёнок' : 'Всё разложено, отдать телефон ребёнку') + '</button></p><p class="small">В игре ребёнок не видит ответы, цену и место подарка. Выйти может взрослый: удерживайте круглую кнопку с замком.</p>' +
        '<div class="tabs" role="group" aria-label="Части квеста">' + tabs.map(function (x) { return '<button data-tab="' + x[0] + '" aria-pressed="' + (t === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' + b +
        (S.example ? '<div class="go"><button class="btn wide" data-act="new">Собрать свой квест</button></div>' :
          '<div class="go"><h3>Квест сохранён на этом устройстве</h3><p class="small" style="margin-top:6px">' + (inClaude ? 'В этом просмотре он переживёт обновление страницы. Работа без интернета включится на своём сайте.' : 'Откроется после обновления страницы и без интернета.') + ' Хранится в этом браузере до 15 января. Чтобы играть с другого телефона, сохраните PDF во вкладке «' + (q.printer ? 'Печать' : 'Карточки') + '».</p><button class="btn alt wide" data-act="move">' + (S.arm === 'move' ? 'Точно? Маршрут соберётся заново, напечатанное не подойдёт. Нажмите ещё раз' : 'Поменять места или анкету') + '</button>' +
          '<button class="link" data-act="forget">' + (S.arm === 'forget' ? 'Точно удалить? Нажмите ещё раз' : 'Удалить анкету и квест') + '</button></div>'));
    },
    feedback: function () {
      var f = S.fb, rates = [['good', 'Понравилось'], ['ok', 'Нормально'], ['bad', 'Не очень']], tg = CONFIG.feedback, remote = !!CONFIG.api;
      if (S.fbSent) return shell([S.fbFrom, 'Назад'], 'Обратная связь', '<h2>Спасибо!</h2><p>' + (remote ? 'Отзыв получен. Мы читаем каждый.' : 'В канале поддержки нажмите «Написать» и вставьте текст, он уже скопирован. Если Telegram не открылся, найдите там <b>@' + esc(tg) + '</b>.') + '</p>' +
        (!remote && tg ? '<p><a class="btn wide" href="https://t.me/' + esc(tg) + '" target="_blank" rel="noopener">Открыть канал поддержки</a></p>' : '') + '<p><button class="btn alt wide" data-go="' + S.fbFrom + '">' + (S.fbFrom === 'result' ? 'Вернуться к квесту' : 'На главную') + '</button></p>');
      return shell([S.fbFrom, 'Назад'], 'Обратная связь', '<h2>Как вам квест?</h2><p>Расскажите, что получилось, где ребёнок застрял, чего не хватило. Так мы сделаем следующий квест лучше. Можно коротко.</p>' +
        '<fieldset><legend class="lab">Общее впечатление</legend>' + seg('fbRate', rates, f.rate) + '</fieldset>' +
        '<label class="lab" for="fbage">Сколько лет детям <span>по желанию</span></label><input type="text" id="fbage" maxlength="40" inputmode="text" placeholder="например, 5 и 8" value="' + esc(f.age) + '">' +
        '<label class="lab" for="fbtext">Что понравилось и что пошло не так</label><textarea id="fbtext" rows="5" maxlength="2000" placeholder="Застряли на карточке № 4: не поняли шифр">' + esc(f.text) + '</textarea>' +
        (remote ? '<label class="lab" for="fbcontact">Как вам ответить <span>по желанию</span></label><input type="text" id="fbcontact" maxlength="120" placeholder="Telegram или почта" value="' + esc(f.contact) + '">' : '') +
        err(!f.rate && !f.text.trim(), 'Выберите оценку или напишите пару слов.') +
        '<p class="small">Имя ребёнка писать не нужно.</p><div class="go"><button class="btn wide" data-act="fbsend">' + (remote ? 'Отправить' : 'Отправить в Telegram') + '</button>' + (remote ? '' : '<p class="small" style="margin-top:10px">Откроется канал поддержки в Telegram. Нажмите «Написать» и вставьте текст, он уже скопирован.</p>') + '</div>');
    },
    companies: function () {
      var sum = PR.code * PR.pack;
      return shell(['home', 'На главную'], 'Для компаний', '<h2>Новогодние квесты для детей сотрудников и гостей</h2><p>' + PR.pack + ' одноразовых кодов. Каждый открывает один персональный квест у себя дома: дети от 3 до 12 лет, команда до четырёх человек, с принтером или без.</p>' +
        '<div class="sum">' + rub(sum) + '</div><p>' + PR.pack + ' кодов по ' + rub(PR.code) + '. В розницу такой квест стоит ' + rub(PR.one) + ' для одного ребёнка и ' + rub(PR.team) + ' для команды.</p>' +
        '<h3 style="margin-top:26px">Как это проходит</h3><ol class="prep"><li>Вы получаете список кодов и раздаёте их удобным способом.</li><li>Родитель заходит на сайт, заполняет анкету и вводит код вместо оплаты.</li><li>Квест собирается сразу. На подготовку дома закладывайте 10–15 минут.</li></ol>' +
        '<h3 style="margin-top:22px">Данные детей к вам не попадают</h3><p>Анкету заполняет родитель, имя ребёнка хранится только на телефоне родителя. Вы узнаете лишь одно: сколько кодов из пакета уже использовано.</p>' +
        '<h3 style="margin-top:22px">Кому подойдёт</h3><p>Небольшой компании вместо ещё одного сладкого набора. Детскому центру или частному саду, чтобы праздник продолжился дома.</p>' +
        '<p style="margin-top:20px">' + (CONFIG.feedback ? '<a class="btn wide" href="https://t.me/' + esc(CONFIG.feedback) + '" target="_blank" rel="noopener">Заказать коды в Telegram</a>' : '') + '</p>' + (CONFIG.contact ? '<p>Или напишите: <b>' + esc(CONFIG.contact) + '</b></p>' : '') + '<p><button class="btn alt wide" data-act="example">Посмотреть готовый квест</button></p>');
    }
  };
  function letterText(q) { var l = q.letter; return l.hello + '\n' + l.body.join('\n') + '\n\n' + l.rules.map(function (r) { return '• ' + r; }).join('\n') + '\n\n' + l.lead + '\n' + View.text(q.steps[0], q); }

  /* ---------- экран ребёнка ---------- */
  var timer = 0, hold = 0;
  function gateBtn() { return '<button class="gate" data-gate aria-label="Для взрослых: удерживайте две секунды" title="Для взрослых: удерживайте"><span><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span></button>'; }
  function openStep(i) { S.play = i; S.hint = S.answer = S.gate = false; S.opened = Date.now(); if (S.quest && i >= S.quest.steps.length && !S.example && !S.done) { S.done = true; Api.track('quest_done'); } renderPlay(); }
  function skipped(s, q) {   // после «Короче» буквы-улики с пропущенных карточек подсказываем сразу
    var m = []; s.parts.forEach(function (p) { p.task.blocks.forEach(function (b) { if (b.b === 'meta') m = b.items; }); });
    return m.length ? '<div class="hintbox" role="status">Часть карточек пропустили, поэтому улики подскажем: ' + m.map(function (n) { return '№ ' + n + ' — <b>' + q.steps[n].clue + '</b>'; }).join(', ') + '.</div>' : '';
  }
  function renderPlay() {
    var box = $('#play'), q = S.quest, i = S.play; clearInterval(timer); save();
    document.body.style.overflow = i === -1 ? '' : 'hidden'; app.inert = i !== -1;
    if (i === -1) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false; box.scrollTop = 0;
    if (i === -2) { box.innerHTML = '<div class="wrap">' + View.free(freeLetter()) + '<div class="acts">' + gateBtn() + '</div></div>'; return; }
    var N = q.steps.length, end = i >= N, s = q.steps[i];
    if (S.gate) {
      box.innerHTML = '<div class="wrap"><section class="paper gatebox"><h2>Для взрослых</h2>' + (end ? '' : '<p>Сейчас ' + (i ? 'карточка № ' + i : 'письмо') + '.</p>' + (S.answer ? '<p class="hintbox">Ответ: ' + P[s.to].word.toLowerCase() + (s.owner ? ' (' + esc(s.owner) + ')' : '') + '. ' + (s.last ? P[s.to].gift : P[s.to].hide) + '</p>' : '<button class="btn alt wide" data-act="answer">Показать ответ</button>')) +
        '<button class="btn wide" data-act="back">Вернуть телефон ребёнку</button>' + (i > 0 && !end ? '<button class="btn alt wide" data-act="prev">На шаг назад</button>' : '') + (!end && i < N - 1 ? '<button class="btn alt wide" data-act="skip">Короче: сразу последняя карточка</button>' : '') + '<button class="btn alt wide" data-act="stop">Выйти к шпаргалке</button></section></div>';
      return;
    }
    box.innerHTML = '<div class="wrap"><div class="stack">' +
      (end ? View.diplomas(q).join('') : i ? View.card(s, q) : View.letter(q)) + '</div>' + (S.skipped && !end && s.last ? skipped(s, q) : '') + (S.hint && !end ? '<div class="hintbox" role="status">' + (s.last ? View.giftHint(s.to) : s.hint) + '</div>' : '') +
      (end ? '<div class="hintbox" role="status"><b>Дело раскрыто!</b> Покажи диплом взрослым и обними их покрепче.</div>' : '') + '<div class="acts">' + (end ? '' : '<button class="btn" data-act="next">' + (s.last ? 'Тайник найден!' : 'Есть карточка № ' + (i + 1)) + '</button>' + (S.hint ? '' : '<button class="btn alt" id="hintbtn" data-act="hint">Подсказка</button>')) + gateBtn() + '</div></div>';
    if (!end && !S.hint) { tick(); timer = setInterval(tick, 500); }
  }
  function tick() {
    var b = $('#hintbtn'); if (!b) return clearInterval(timer);
    var left = Math.ceil(HINT_AFTER - (Date.now() - S.opened) / 1000);
    b.disabled = left > 0; b.textContent = left > 0 ? 'Подсказка через ' + left + ' с' : 'Нужна подсказка';
    if (left <= 0) clearInterval(timer);
  }
  function holdStart(b) { holdEnd(); b.classList.add('on'); hold = setTimeout(function () { holdEnd(); if (S.play === -2) { S.play = -1; renderPlay(); } else { S.gate = true; renderPlay(); } }, 2000); }
  function holdEnd() { clearTimeout(hold); hold = 0; var b = $('.gate.on'); if (b) b.classList.remove('on'); }

  /* ---------- хранение: готовый квест целиком, чтобы обновление сайта не изменило напечатанное ---------- */
  function box(kind, v) { try { var b = kind === 'tab' ? sessionStorage : localStorage, k = KEY + '-' + kind; if (v === undefined) return JSON.parse(b.getItem(k)); if (v === null) b.removeItem(k); else b.setItem(k, JSON.stringify(v)); return true; } catch (e) { return null; } }
  function keepUntil(at) { var d = new Date(at), y = d.getFullYear() + (d.getMonth() >= 6 ? 1 : 0); return Math.max(at + DAYS * 864e5, new Date(y, 0, 16).getTime()); }   // новогодний квест живёт до 15 января
  function kept() { var s = box('quest'); if (s && (Date.now() > keepUntil(s.at) || !s.raw || s.raw.version !== TASKS.version)) { box('quest', null); return null; } return s; }
  function save() { if (S.example || !S.token || !S.raw) return true; var o = kept(); return box('quest', {at: o && o.seed === S.seed ? o.at : Date.now(), form: F, seed: S.seed, raw: S.raw, words: S.words, token: S.token, play: S.play > -2 ? S.play : -1, start: S.start, opened: S.opened, done: S.done}); }
  function draft() { if (S.example) return; box('tab', {form: F, screen: ['letter', 'ready', 'form', 'places'].indexOf(S.screen) >= 0 ? S.screen : ''}); }
  function resume(s) { F = s.form; S.seed = s.seed; S.token = s.token; S.done = s.done; S.start = s.start || 0; S.example = ''; S.tab = 'cheat'; set(s.raw, s.words); S.screen = 'result'; render(); if (s.play >= 0) { S.play = s.play; S.opened = s.opened || Date.now(); S.hint = S.answer = S.gate = false; renderPlay(); } }

  async function unlock(token) { var m = Api.mask(input()), raw = await Api.quest(token, m.input); S.token = token; S.done = false; S.start = 0; S.play = -1; set(raw, m.words); S.tab = 'cheat'; if (!save()) toast('Браузер не дал сохранить квест. Не закрывайте страницу до конца игры.'); go('result'); }
  async function example(id) { try { var q = await Api.example(id); S.example = EXAMPLES[id].title; S.quest = q; S.done = false; S.start = 0; S.tab = 'cards'; go('result'); } catch (e) { toast(e.message); } }
  async function change(op, n, btn) {
    await work(btn, op === 'swap' ? 'Меняем…' : 'Убираем…', async function () {
      try {
        var gone = P[S.quest.path[n]].word.toLowerCase(), raw = await Api.edit(S.token, S.raw, op, n);
        set(raw, S.words); F.places = raw.input.places.slice(); F.len = F.places.length; if (S.start > F.len) S.start = 0; save(); var y = scrollY; render(); scrollTo(0, y);
        toast((op === 'swap' ? 'Задание № ' + n + ' заменено.' : 'Готово, карточек теперь ' + F.len + '. Место «' + gone + '» больше не нужно.') + ' Маршрут проверен.' + (S.quest.printer ? ' Напечатайте листы заново.' : ''));
      } catch (e) { toast('Оставили как было: ' + e.message.replace('Цепочка не сложилась: ', '') + '.'); }
    });
  }


  /* ---------- листалка на главной: настоящие экраны примера в телефонах ---------- */
  var SAMPLEQ = null;
  function screensFor(q) {
    var spots = ['pillow', 'sofa', 'fridge', 'books', 'boot', 'mirror', 'table', 'tree', 'jacket', 'cup', 'closet', 'backpack'], on = ['pillow', 'fridge', 'books', 'boot', 'mirror', 'sofa'];
    var lt = THEME.free[7];
    return {
      letter: View.free({band: 7, hello: 'Здравствуй, Миша!', body: [lt.start[0], THEME.praise[5].text, 'И ещё я знаю вот что: ты сам научился кататься на коньках.'], lead: lt.lead, riddle: P.pillow.r7, place: 'pillow'}),
      places: '<div class="pt">Где прячем карточки?</div><p class="pp">Отмечайте только то, что есть дома.</p><div class="count"><span>Выбрано 6 из 8</span></div><div class="spots">' + spots.map(function (id) { var x = on.indexOf(id) >= 0; return '<div class="spot" aria-pressed="' + x + '">' + icon(id) + P[id].name + (x ? '<span class="mark">' + icon('check') + '</span>' : '') + '</div>'; }).join('') + '</div>',
      card: '<div class="stack2">' + View.card(q.cards[3], q) + View.card(q.cards[4], q) + '</div>',
      play: View.card(q.cards[1], q) + '<div class="acts"><span class="btn">Есть карточка № 3</span><span class="btn alt dis">Подсказка через 42 с</span><span class="gate"><span><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span></span></div>',
      cheat: '<div class="pt">Шпаргалка</div><div class="cok">' + icon('check') + 'Маршрут проверен</div>' + q.steps.slice(1, 5).map(function (s) { return '<div class="crow"><b class="n">' + s.n + '</b><span><b>' + esc(P[s.from].name) + '</b><br><small>' + esc(P[s.from].hide) + '</small></span><span>Ответ: <b>' + P[s.to].word.toLowerCase() + '</b></span><span class="ed"><span>Заменить задание</span><span>Убрать</span></span></div>'; }).join(''),
      diploma: View.diplomas(q)[0]
    };
  }
  function fillPhones() {
    if (!SAMPLEQ || !$('#slides')) return;
    var sc = screensFor(SAMPLEQ);
    document.querySelectorAll('.sx[data-screen]').forEach(function (x) { var k = x.dataset.screen; x.innerHTML = sc[k]; if (k === 'places' || k === 'cheat') { x.classList.add('light'); x.parentNode.classList.add('light'); } });
    var s = $('#slides'); s.addEventListener('scroll', onbSync, {passive: true}); onbSync();
    if (!nudged && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches && innerWidth < 860) {   // один раз показываем, что карточки листаются
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting && s.scrollLeft < 4) { nudged = true; io.disconnect(); s.classList.add('nudge'); setTimeout(function () { s.classList.remove('nudge'); }, 2400); } }, {threshold: .6});
      io.observe(s);
    }
  }
  var nudged = false;
  function onbStep() { var s = $('#slides'), a = s.querySelectorAll('.slide'); return a.length > 1 ? a[1].offsetLeft - a[0].offsetLeft : 1; }
  function onbSync() {
    var s = $('#slides'); if (!s) return;
    var n = s.querySelectorAll('.slide').length, end = s.scrollLeft + s.clientWidth >= s.scrollWidth - 4, i = end ? n - 1 : Math.round(s.scrollLeft / onbStep());
    $('#onbn').textContent = (i + 1) + ' из ' + n;
    document.querySelectorAll('[data-dot]').forEach(function (d, k) { d.setAttribute('aria-current', k === i); });
    document.querySelector('[data-onb="-1"]').disabled = s.scrollLeft < 4; document.querySelector('[data-onb="1"]').disabled = end;
  }
  function onbGo(to) {
    var s = $('#slides'), a = s.querySelectorAll('.slide'); if (!a.length) return;
    var smooth = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    s.scrollTo({left: a[Math.max(0, Math.min(a.length - 1, to))].offsetLeft - a[0].offsetLeft, behavior: smooth});
  }
  function onbIndex() { var s = $('#slides'); return Math.round(s.scrollLeft / onbStep()); }

  function render() {
    app.innerHTML = screens[S.screen](); $('#print').innerHTML = '';
    if (S.screen === 'home') {
      document.querySelectorAll('[data-price]').forEach(function (e) { e.textContent = rub(PR[e.dataset.price]); });
      if (SAMPLE) $('#sample').innerHTML = SAMPLE;
      if (kept()) $('#resume').hidden = false;
      fillPhones();
    }
    fit();
  }
  function fit() { document.querySelectorAll('.pw').forEach(function (w) { w.style.setProperty('--z', w.clientWidth / 794); }); }
  addEventListener('resize', fit);

  async function saveFile(btn, name, make) {
    await work(btn, 'Готовим…', async function () {
      try {
        var blob = await make(btn);
        if (inClaude) { if (!downloads) throw new Error('нет сохранения'); await downloads.save({filename: name, data: blob}); }
        else { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); }
        toast('Файл готов');
      } catch (e) { console.warn(e); toast('Файл не сохранился. Попробуйте ещё раз или сделайте снимок экрана.'); }
    });
  }
  function copy(t, ok) { navigator.clipboard.writeText(t).then(function () { toast(ok); }, function () { toast('Браузер не дал скопировать. Выделите текст вручную.'); }); }

  var acts = {
    letters: function () { S.example = ''; go('letter'); },
    write: function () { S.tried = true; if (!clean(F.kids[0].name) || !F.kids[0].band) return showErr(); if (!F.first) F.first = TASKS.starters[0]; Api.track('letter_created'); go('ready'); },
    riddle: function () { var a = TASKS.starters; F.first = a[(a.indexOf(F.first) + 1) % a.length]; F.places = []; draft(); var y = scrollY; render(); scrollTo(0, y); toast('Теперь ответ: ' + P[F.first].word.toLowerCase()); },
    show: function () { S.play = -2; renderPlay(); },
    lpic: function (b) { saveFile(b, 'pismo-deda-moroza.jpg', function () { return Pdf.picture(View.freeSheet(freeLetter())); }); },
    lpdf: function (b) { saveFile(b, 'pismo-deda-moroza.pdf', function () { return Pdf.make([View.freeSheet(freeLetter())], function () {}); }); },
    continue: function () { Api.track('quest_continue'); if (!F.places.length && F.first) F.places = [F.first]; go('form'); },
    new: function () { if (S.example) { S.example = ''; S.quest = null; } Api.track('quest_direct'); go('form'); },
    example: function () { example('misha'); },
    resume: function () { var s = kept(); if (s) resume(s); else render(); },
    form: function () {
      S.tried = true;
      var ks = F.kids.slice(0, F.n), names = ks.map(function (k) { return clean(k.name).toLowerCase(); });
      if (ks.some(function (k) { return !clean(k.name) || !k.band; }) || F.printer === null || names.some(function (x, i) { return names.indexOf(x) !== i; })) return showErr();
      if (!F.lenSet) F.len = ks.every(function (k) { return k.band === 3; }) ? 5 : 8;
      if (F.places.length > F.len) F.places = F.places.slice(0, F.len);
      go('places');
    },
    auto: function () {
      if (F.places.length === F.len) { F.places = []; S.auto = false; } else {
        var pool = ['pillow', 'books', 'fridge', 'table', 'boot', 'sofa', 'jacket', 'mirror', 'door', 'cup', 'chair', 'toys', 'closet', 'plaid'].filter(function (x) { return x !== F.gift && F.places.indexOf(x) < 0 && !(careful() && FLOOR.indexOf(x) >= 0); });
        F.places = F.places.concat(pool.slice(0, F.len - F.places.length)); S.auto = true; if (!F.gift) F.gift = ['closet', 'bed', 'suitcase', 'tree'].filter(function (x) { return F.places.indexOf(x) < 0; })[0] || '';
      } draft(); render();
    },
    shorter: function () { F.len = F.places.length; F.lenSet = true; draft(); render(); },
    places: function (b) {
      S.tried = true; S.fail = ''; if (F.places.length !== F.len || !F.gift) return showErr();
      S.seed = 1 + Math.floor(Math.random() * 1e9);
      work(b, 'Собираем и проверяем…', async function () { try { var m = Api.mask(input()); set(await Api.preview(m.input), m.words); S.token = ''; Api.track('form_done'); go('preview'); } catch (e) { S.fail = e.message.replace('Цепочка не сложилась: ', ''); render(); $('.failbox').scrollIntoView({block: 'center'}); } });
    },
    paid: function (b) { work(b, 'Открываем…', async function () { try { await unlock(await Api.pay(F.n)); Api.track('paid'); } catch (e) { toast(e.message); } }); },
    redeem: function (b) {
      var key = box('key'); if (!key) { key = Array.from(crypto.getRandomValues(new Uint8Array(16)), function (x) { return x.toString(16).padStart(2, '0'); }).join(''); box('key', key); }
      work(b, 'Проверяем…', async function () { S.codeErr = ''; try { await unlock(await Api.redeem(S.code, key)); S.code = ''; } catch (e) { S.codeErr = e.message; render(); } });
    },
    move: function () { if (S.arm !== 'move') { S.arm = 'move'; return render(); } go('places'); },
    forget: function () { if (S.arm !== 'forget') { S.arm = 'forget'; return render(); } box('quest', null); box('tab', null); F = blank(); S.raw = S.quest = null; S.token = ''; S.words = {}; S.done = false; go('home'); toast('Анкета и квест удалены'); },
    friends: function () { F = blank(); S.example = ''; S.done = false; go('letter'); },
    link: function () { copy(location.origin + location.pathname, 'Ссылка скопирована. В ней нет имени и анкеты.'); },
    play: function () { var i = S.start; S.start = 0; openStep(i); },
    next: function () { openStep(S.play + 1); }, prev: function () { openStep(S.play - 1); }, skip: function () { S.skipped = true; openStep(S.quest.steps.length - 1); },
    back: function () { S.gate = S.answer = false; renderPlay(); },
    hint: function () { S.hint = true; var s = S.quest.steps[S.play]; if (!S.example) Api.track('hint_' + s.type); renderPlay(); $('#play').scrollTop = 1e6; },
    answer: function () { S.answer = true; var s = S.quest.steps[S.play]; if (!S.example) Api.track('answer_' + s.type); renderPlay(); },
    stop: function () { var N = S.quest.steps.length; S.start = S.play > 0 && S.play < N ? S.play : 0; S.play = -1; S.gate = false; renderPlay(); render(); scrollTo(0, 0); },
    pdf: function (b) { saveFile(b, 'kvest.pdf', function (btn) { return Pdf.make(View.sheets(S.quest), function (i, n) { btn.textContent = 'Готовим лист ' + i + ' из ' + n; }); }); },
    print: function () { $('#print').innerHTML = View.sheets(S.quest).join(''); window.print(); },
    fbsend: async function (b) {
      var f = S.fb; S.tried = true; if (!f.rate && !f.text.trim()) return showErr();
      var label = {good: 'Понравилось', ok: 'Нормально', bad: 'Не очень'}[f.rate] || '';
      var msg = 'Отзыв о квесте «Секретный агент Деда Мороза»' + (label ? '\nВпечатление: ' + label : '') + (f.age.trim() ? '\nВозраст детей: ' + f.age.trim() : '') + (f.text.trim() ? '\n\n' + f.text.trim() : '') + (f.contact.trim() ? '\n\nКонтакт: ' + f.contact.trim() : '');
      if (CONFIG.api) {
        await work(b, 'Отправляем…', async function () {
          try { await Api.feedback({rate: f.rate, age: f.age, text: f.text, contact: f.contact}); } catch (e) { toast(e.message || 'Не отправилось. Попробуйте ещё раз.'); return; }
          S.fbSent = true; S.fb = {rate: '', age: '', text: '', contact: ''}; S.tried = false; render(); scrollTo(0, 0);
        });
        return;
      }
      try { await navigator.clipboard.writeText(msg); } catch (e) {}
      Api.track('feedback');
      var url = 'https://t.me/' + CONFIG.feedback, tg = window.Telegram && window.Telegram.WebApp;
      if (tg && tg.openTelegramLink) tg.openTelegramLink(url); else window.open(url, '_blank', 'noopener');
      S.fbSent = true; S.tried = false; render(); scrollTo(0, 0);
    },
    copy: function () { var q = S.quest; copy(letterText(q) + q.cards.map(function (c) { return '\n\n№ ' + c.n + '\n' + View.text(c, q); }).join(''), 'Скопировано'); }
  };
  function toggle(a, v, max) { var i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else if (a.length < max) a.push(v); else toast('Хватит ' + (max === 2 ? 'двух' : 'трёх') + '. Снимите что-нибудь, чтобы выбрать другое.'); }
  var sets = {
    n: function (v) { F.n = +v; }, gifts: function (v) { F.gifts = v; }, big: function (v) { F.big = v === '1'; }, petKind: function (v) { F.petKind = v; }, printer: function (v) { F.printer = v === '1'; },
    len: function (v) { F.len = +v; F.lenSet = true; if (F.places.length > F.len) { F.places = F.places.slice(0, F.len); toast('Оставили первые ' + F.len); } },
    like: function (v) { toggle(F.interests, v, 2); }, fbRate: function (v) { S.fb.rate = S.fb.rate === v ? '' : v; }, praise: function (v) { toggle(F.praise.ids, v, 3); }
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return; var d = b.dataset, id = b.id;
    if (d.act) return acts[d.act](b);
    if (d.onb) return onbGo(onbIndex() + +d.onb);
    if (d.dot) return onbGo(+d.dot);
    if (d.swap) return change('swap', +d.swap, b);
    if (d.drop) return change('drop', +d.drop, b);
    if (d.ex) return example(d.ex);
    if (d.go === 'feedback') { S.fbFrom = S.screen === 'feedback' ? S.fbFrom : (S.screen === 'result' ? 'result' : 'home'); S.fbSent = false; S.tried = false; }
    if (d.go) { if (d.go === 'home' || d.go === 'companies') { S.example = ''; try { history.replaceState(null, '', d.go === 'companies' ? '#companies' : location.pathname); } catch (x) {} } if (d.go === 'pay') Api.track('pay_open'); return go(d.go); }
    if (d.tab) { S.tab = d.tab; render(); return; }
    if (d.set && /^band/.test(d.set)) F.kids[+d.set.slice(4)].band = +d.v;
    else if (d.set) sets[d.set](d.v);
    else if (d.spot) { var i = F.places.indexOf(d.spot); if (i >= 0) F.places.splice(i, 1); else F.places.push(d.spot); }
    else if (d.gift) F.gift = F.gift === d.gift ? '' : d.gift;
    else return;
    S.fail = ''; draft(); render(); if (id) { var n = document.getElementById(id); if (n) n.focus({preventScroll: true}); }
  });
  document.addEventListener('input', function (e) {
    var t = e.target; if (t.dataset.name) F.kids[+t.dataset.name].name = t.value;
    if (t.id === 'fbage') S.fb.age = t.value; if (t.id === 'fbtext') S.fb.text = t.value; if (t.id === 'fbcontact') S.fb.contact = t.value;
    if (t.id === 'own') F.praise.text = t.value; if (t.id === 'code') S.code = t.value;
    if (t.id === 'pet') { F.pet = t.value; $('#petkind').hidden = !clean(t.value); }
    draft();
  });
  document.addEventListener('pointerdown', function (e) { var b = e.target.closest('[data-gate]'); if (b) { e.preventDefault(); holdStart(b); } });
  ['pointerup', 'pointercancel', 'blur'].forEach(function (n) { addEventListener(n, holdEnd); });
  document.addEventListener('keydown', function (e) { var b = e.target.closest && e.target.closest('[data-gate]'); if (b && (e.key === 'Enter' || e.key === ' ') && !hold) { e.preventDefault(); holdStart(b); } });
  document.addEventListener('keyup', holdEnd);
  document.addEventListener('keydown', function (e) { if (e.target.id === 'slides' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); onbGo(onbIndex() + (e.key === 'ArrowRight' ? 1 : -1)); } });
  addEventListener('resize', onbSync);
  document.addEventListener('contextmenu', function (e) { if (e.target.closest('[data-gate]')) e.preventDefault(); });
  addEventListener('hashchange', function () { if (location.hash === '#companies') { S.example = ''; go('companies'); } if (location.hash === '#feedback') { S.fbFrom = 'home'; S.fbSent = false; go('feedback'); } });

  var SAMPLE = '';
  Api.example('misha').then(function (q) { SAMPLEQ = q; fillPhones(); q.cards.forEach(function (c) { if (!SAMPLE && c.type === 'letters') SAMPLE = View.card(c, q); }); if (S.screen === 'home') $('#sample').innerHTML = SAMPLE; }).catch(function () {});
  /* Telegram Mini App: подключите telegram-web-app.js в index.html, остальное уже здесь */
  var tg = window.Telegram && window.Telegram.WebApp; if (tg && tg.initData) { tg.ready(); tg.expand(); }
  if (!inClaude && 'serviceWorker' in navigator && /^http/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(function () {});

  var old = kept(), d = box('tab');
  if (location.hash === '#companies') S.screen = 'companies';
  else if (location.hash === '#feedback') S.screen = 'feedback';
  else if (location.hash === '#example') { render(); return example('misha'); }
  else if (old && old.play >= 0) return resume(old);         // посреди игры ребёнок сразу попадает на свою карточку, а не к ответам
  else if (d && d.screen) { F = d.form; S.screen = d.screen; }
  render();
})();
