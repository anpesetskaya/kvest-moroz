/* ЦЕНЫ, ВОЗРАСТЫ, ПОРЯДОК ЗАДАНИЙ, ВОПРОСЫ. От темы не зависит. */
var TASKS = {
  version: 3,
  maxKids: 4, minCards: 5, maxCards: 8,
  /* Что вообще можно давать этому возрасту. Из этого же списка берётся замена. * только с принтером */
  allowed: {3: 'riddle move choice count look* half*', 5: 'riddle move count letters shapes odd only* tiles*', 7: 'riddle move count letters cipher odd flip double', 10: 'riddle grid logic shift liar columns meta'},
  teamKinds: {patrol: [3, 5, 7, 10], number: [3, 5, 7, 10], cross: [3, 5, 7, 10], chunk: [5, 7, 10], rows: [7, 10], riddle: [3, 5, 7, 10], move: [3, 5, 7], flip: [7, 10]},
  /* Места, с которых может начинаться бесплатное письмо: есть почти в каждом доме */
  starters: ['pillow', 'fridge', 'books', 'mirror'],
  bands: {3: {label: '3–4 года'}, 5: {label: '5–6 лет'}, 7: {label: '7–9 лет'}, 10: {label: '10–12 лет'}},
  /* Маршруты на 6 и 7 карточек получаются из восьмёрки. Один ребёнок. Первый шаг = письмо, дальше карточки. Соседние типы не повторяются. P с принтером, N без. */
  solo: {
    3:  {P5: 'riddle look move count choice half',           P8: 'riddle look move count choice riddle move look half',
         N5: 'riddle move choice count move riddle',         N8: 'riddle move choice count move riddle choice move riddle'},
    5:  {P5: 'riddle count letters move odd tiles',          P8: 'riddle count letters move shapes odd riddle only tiles',
         N5: 'riddle count letters move odd shapes',         N8: 'riddle count letters move odd riddle move count shapes'},
    7:  {P5: 'riddle count letters move cipher double',      P8: 'riddle count letters move cipher odd riddle flip double',
         N5: 'riddle count letters move cipher double',      N8: 'riddle count letters move cipher odd riddle flip double'},
    10: {P5: 'riddle grid logic shift liar columns',         P8: 'riddle grid logic shift riddle liar columns logic meta',
         N5: 'riddle grid logic shift liar columns',         N8: 'riddle grid logic shift riddle liar columns logic meta'}
  },
  /* Команда 2–4. together: каждый добывает число; cross: каждый вычёркивает своё; glue: у каждого кусок слова; pair: двое отвечают, остальные в дозоре */
  team: {5: 'pair together cross glue pair together', 8: 'pair together cross glue pair cross together glue pair'},
  /* Картинка на каждую букву. Для Е, Ь и Ю понятной картинки нет: буква на карточке уже открыта. */
  pics: {
    А:{id:'arbuz',w:'арбуз'}, Б:{id:'banan',w:'банан'}, В:{id:'vedro',w:'ведро'}, Г:{id:'grib',w:'гриб'},
    Д:{id:'dom',w:'дом'}, Ё:{id:'yozh',w:'ёж'}, Ж:{id:'zhuk',w:'жук'}, З:{id:'zont',w:'зонт'}, И:{id:'igla',w:'иголка'},
    К:{id:'klyuch',w:'ключ'}, Л:{id:'lozhka',w:'ложка'}, М:{id:'myach',w:'мяч'}, Н:{id:'nozhnicy',w:'ножницы'},
    О:{id:'ochki',w:'очки'}, П:{id:'pingvin',w:'пингвин'}, Р:{id:'ryba',w:'рыба'}, С:{id:'snegovik',w:'снеговик'},
    Т:{id:'tort',w:'торт'}, У:{id:'ulitka',w:'улитка'}, Ф:{id:'flag',w:'флаг'}, Ч:{id:'chasy',w:'часы'}, Ш:{id:'shar',w:'шарик'}
  },
  /* Группы для «вычеркни лишнее». С принтером берутся только слова с картинкой. */
  groups: {
    animals: {say: 'всех, кто сам ползает или бегает', items: [{w:'пингвин',pic:'pingvin'},{w:'улитка',pic:'ulitka'},{w:'ёж',pic:'yozh'},{w:'жук',pic:'zhuk'}]},
    food:    {say: 'всё, что можно съесть', items: [{w:'арбуз',pic:'arbuz'},{w:'банан',pic:'banan'},{w:'торт',pic:'tort'},{w:'сыр'}]},
    ride:    {say: 'всё, на чём ездят или летают', items: [{w:'ракета',pic:'rocket'},{w:'машина',pic:'car'},{w:'поезд'},{w:'самолёт'}]}
  },
  symbols: ['star','circle','tri','square','heart','moon','drop','plus','diamond','bell'],
  simple: ['circle','tri','square'],
  glyph: {circle:'○', tri:'△', square:'□'},
  noise: ['Щ','Ы','Ц','Э'],
  ask3: [{q:'Сколько у тебя носов?', a:1}, {q:'Сколько у тебя ушей? Потрогай!', a:2}, {q:'Сколько у тебя глаз?', a:2}, {q:'Хлопни вот так: хлоп, хлоп, хлоп! Сколько было хлопков?', a:3}],
  ask5: [
    {q:'Сколько пальцев на одной руке?', a:5},
    {q:'Посчитай вместе: свои уши и свой нос.', a:3},
    {q:'Сколько лап у кошки?', a:4},
    {q:'Сколько пальцев на двух руках?', a:10},
    {q:'Нарисуй двух котят и посчитай все лапы.', a:8},
    {q:'Нарисуй трёх снеговиков и посчитай все глаза.', a:6}
  ],
  ask10: [
    {q:'В скольких месяцах года 31 день?', a:7}, {q:'Сколько минут в четверти часа?', a:15},
    {q:'Число граней кубика льда плюс число лучей у обычной снежинки.', a:12}, {q:'Дней в декабре минус букв в слове «снегопад».', a:23},
    {q:'Самое маленькое двузначное число, которое делится и на 7, и на 2.', a:14}, {q:'Дюжина плюс половина дюжины.', a:18}
  ],
  /* Откуда взять сдвиг шифра, ответ от 2 до 6 */
  shift10: [{q:'числу месяцев зимы', a:3}, {q:'числу букв «о» в слове «молоко»', a:3}, {q:'половине ног у двух оленей', a:4}, {q:'числу углов у двух треугольников минус один', a:5}, {q:'числу выходных дней в неделе', a:2}],
  /* Задачи для 7–9 лет: a + b − c */
  story7: [
    'Снеговик слепил снежки: сначала {a}, потом ещё {b}. Раздал друзьям {c}. Сколько осталось?',
    'В мешке лежало {a} шишек. Белка положила ещё {b}, а потом вынула {c} и съела. Сколько осталось в мешке?',
    'На санях ехало {a} посылок. На станции добавили {b}, а потом {c} доставили. Сколько осталось на санях?',
    'У оленя было {a} морковок. Ему дали ещё {b}, и он сгрыз {c}. Сколько морковок осталось?'
  ],
  /* Дозор: короткая роль для тех, кто сейчас не решает */
  patrol: [
    'Хлопни три раза. Теперь шифр проснулся!',
    'Обойди команду на цыпочках: нет ли слежки?',
    'Дай пять каждому в команде. Без этого донесение не откроется.',
    'Покажи, как крадётся медведь. Двух шагов хватит.',
    'Приложи палец к губам и шепни пароль: «Снег идёт».',
    'Встань по стойке «смирно» и отдай честь Снегирю Семёнычу.'
  ],
  patrol10: [
    'Ты капитан этой карточки: решение команды объявляешь ты, но только когда все согласны.',
    'Ты штабной: засеки по часам, за сколько команда справится. Потом объяви время.',
    'Ты охраняешь штаб: следи, чтобы никто не подглядывал в чужие задания. Помогать можно только вопросом.',
    'Ты связной: когда ответ будет готов, первым дойди до места и проверь, что карточка там.'
  ],
  ranks: ['главный по догадкам', 'гроза секретных шифров', 'мастер зоркого взгляда', 'душа команды']
};
if (typeof module !== 'undefined') module.exports = TASKS;
