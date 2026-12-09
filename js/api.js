/* СВЯЗЬ С СЕРВЕРОМ. Имя, кличка и слова похвалы не покидают устройство: вместо них уходят метки ⟦0⟧, ⟦p⟧, ⟦h⟧,
   а настоящие слова подставляются уже здесь. Без сервера (CONFIG.api пустой) всё делает движок в браузере. */
var Api = (function () {
  var base = CONFIG.api, remote = !!base;
  async function call(path, body) {
    var r, j;
    try { r = await fetch(base + path, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body || {}), credentials: 'omit', referrerPolicy: 'no-referrer'}); } catch (e) { throw new Error('Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.'); }
    try { j = await r.json(); } catch (e) { throw new Error('Сервер ответил непонятно. Попробуйте ещё раз.'); }
    if (!r.ok) throw new Error(j.error || 'Не получилось. Попробуйте ещё раз.');
    return j;
  }
  function mask(input) {
    var x = JSON.parse(JSON.stringify(input)), w = {};
    x.kids.forEach(function (k, i) { w['⟦' + i + '⟧'] = k.name; k.name = '⟦' + i + '⟧'; });
    if (x.pet) { w['⟦p⟧'] = x.pet; x.pet = '⟦p⟧'; }
    if (x.praise && x.praise.text) { w['⟦h⟧'] = x.praise.text; x.praise.text = '⟦h⟧'; }
    return {input: x, words: w};
  }
  function fill(raw, words) {
    return JSON.parse(JSON.stringify(raw).replace(/⟦[0-9ph]⟧/g, function (m) { return words[m] === undefined ? '' : JSON.stringify(words[m]).slice(1, -1); }));
  }
  return {
    remote: remote, mask: mask, fill: fill,
    preview: async function (input) { return remote ? (await call('/preview', {input: input})).quest : Engine.build(input); },
    quest: async function (token, input) { return remote ? (await call('/quest', {token: token, input: input})).quest : Engine.build(input); },
    edit: async function (token, quest, op, n) { return remote ? (await call('/edit', {token: token, quest: quest, op: op, n: n})).quest : Engine.edit(quest, op, n); },
    example: async function (id) { return remote ? (await call('/example', {id: id})).quest : Engine.build(EXAMPLES[id]); },
    pay: async function (kids) { return remote ? (await call('/pay', {team: kids > 1})).token : 'demo'; },
    redeem: async function (code, key) { if (!remote) throw new Error('Коды проверяет сервер, а это демо без сервера. Откройте квест демо-кнопкой выше.'); return (await call('/redeem', {code: code, key: key})).token; },
    /* только название шага, без имени, анкеты и идентификатора человека */
    feedback: async function (f) { if (!remote) return false; await call('/feedback', f); return true; },
    track: function (name) { if (remote) call('/event', {name: name}).catch(function () {}); }
  };
})();
