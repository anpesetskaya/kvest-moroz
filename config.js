/* НАСТРОЙКИ. Когда сайт отдаёт server/server.mjs, он подставляет свой config.js из переменных окружения.
   api: '' = демо без сервера: квест собирается в браузере, оплата ненастоящая. */
var CONFIG = {
  api: '',
  demo: true,
  prices: {one: 14.9, team: 18.9, oneRub: 390, teamRub: 490, code: 11.9, pack: 30},
  contact: '',         /* почта или ссылка для компаний */
  feedback: 'kvest_moroz_help' /* Telegram, куда пишут отзывы, когда сервера нет */
};
