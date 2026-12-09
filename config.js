/* НАСТРОЙКИ. Когда сайт отдаёт server/server.mjs, он подставляет свой config.js из переменных окружения.
   api: '' = демо без сервера: квест собирается в браузере, оплата ненастоящая. */
var CONFIG = {
  api: '',
  demo: true,
  prices: {one: 490, team: 690, code: 390, pack: 30},
  contact: '',         /* почта или ссылка для компаний */
  feedback: 'kvest_moroz_help' /* Telegram, куда пишут отзывы, когда сервера нет */
};
