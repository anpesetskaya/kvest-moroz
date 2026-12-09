/* TELEGRAM-БОТ: витрина и вход на сайт. Сам ничего не продаёт и не открывает кассу внутри Telegram: цифровые товары внутри ботов и мини-приложений Telegram разрешает продавать только за Stars.
   Запуск:  BOT_TOKEN=123:ABC SITE=https://ваш-сайт node server/bot.mjs
   Токен выдаёт @BotFather. Библиотеки не нужны, Node 22+. */
const TOKEN = process.env.BOT_TOKEN, SITE = (process.env.SITE || '').replace(/\/$/, '');
if (!TOKEN || !/^https:\/\//.test(SITE)) { console.log('Нужны BOT_TOKEN и SITE (адрес сайта с https://)'); process.exit(1); }
const API = `https://api.telegram.org/bot${TOKEN}/`;
async function call(m, body) {
  const r = await fetch(API + m, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body || {})});
  const j = await r.json(); if (!j.ok) throw new Error(m + ': ' + j.description); return j.result;
}
/* Обычные ссылки, а не мини-приложение: сайт с кассой открывается в браузере, вне Telegram */
const open = (text, hash = '') => ({text, url: SITE + '/' + hash});
const menu = {inline_keyboard: [
  [open('✉️ Письмо от Деда Мороза, бесплатно')],
  [open('🎁 Собрать квест по квартире')],
  [{text: 'Посмотреть пример', callback_data: 'example'}, {text: 'Как это работает', callback_data: 'how'}],
  [open('Для компаний и садов', '#companies')]
]};
const TEXT = {
  start: 'Привет! Это тайная почта Деда Мороза.\n\nЗа минуту сделаю бесплатное письмо для вашего ребёнка: с его именем и похвалой за этот год.\n\nА если захотите, письмо станет началом квеста по вашей квартире: загадки ведут от места к месту, в конце спрятанный подарок. Для детей от 3 до 12 лет, можно командой до четырёх. Принтер не нужен.',
  how: 'Как это работает:\n\n1. Пишете имя и возраст, отмечаете места, которые есть дома: диван, холодильник, ботинок.\n2. Получаете письмо и карточки с загадками. Каждая ведёт к следующей, последняя к подарку.\n3. Раскладываете карточки или показываете их с телефона. На подготовку уходит 10–15 минут.\n\nОтветы видны только взрослым. Задание не подошло: меняется одной кнопкой.',
  help: 'Нажмите кнопку ниже, сайт откроется в браузере. Вопрос или что-то не работает? Напишите сюда, мы ответим.'
};
const say = (chat, text, kb = menu) => call('sendMessage', {chat_id: chat, text, reply_markup: kb, link_preview_options: {is_disabled: true}});

await call('setMyCommands', {commands: [{command: 'start', description: 'Начать'}, {command: 'help', description: 'Помощь'}]});
await call('setMyDescription', {description: 'Бесплатное письмо от Деда Мороза с именем ребёнка и квест по вашей квартире. Для детей 3–12 лет, без принтера.'});
console.log('Бот работает. Сайт:', SITE);

let offset = 0;
for (;;) {
  let ups = [];
  try { ups = await call('getUpdates', {offset, timeout: 50, allowed_updates: ['message', 'callback_query']}); }
  catch (e) { console.error(e.message); await new Promise(r => setTimeout(r, 5000)); continue; }
  for (const u of ups) {
    offset = u.update_id + 1;
    try {
      if (u.message) {
        const c = u.message.chat.id, t = u.message.text || '';
        if (t.startsWith('/help')) await say(c, TEXT.help); else await say(c, TEXT.start);   // имени и переписки бот не хранит
      } else if (u.callback_query) {
        const q = u.callback_query; await call('answerCallbackQuery', {callback_query_id: q.id});
        if (q.data === 'how') await say(q.message.chat.id, TEXT.how);
        if (q.data === 'example') await say(q.message.chat.id, 'Вот готовый квест для Миши, 7 лет. Его можно пройти целиком, бесплатно.', {inline_keyboard: [[open('Открыть пример', '#example')]], });
      }
    } catch (e) { console.error(e.message); }
  }
}
