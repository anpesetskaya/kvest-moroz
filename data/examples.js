/* Готовые примеры. Открыты всем бесплатно. */
var EXAMPLES = {
  misha: {title: 'Миша, 7 лет, динозавры, кот Барсик, есть принтер', seed: 7, kids: [{name: 'Миша', band: 7}], interests: ['dino'], pet: 'Барсик', petKind: 'cat', printer: true, places: ['table', 'pillow', 'boot', 'books', 'fridge', 'sofa', 'backpack', 'mirror'], gift: 'tree'},
  sonya: {title: 'Соня, 5 лет, без принтера', seed: 11, kids: [{name: 'Соня', band: 5}], interests: ['animals'], pet: '', petKind: 'cat', printer: false, places: ['chair', 'pillow', 'cup', 'books', 'door', 'sofa', 'jacket', 'toys'], gift: 'closet'},
  lev: {title: 'Лев, 8 лет, с принтером', seed: 23, kids: [{name: 'Лев', band: 7}], interests: ['space', 'robots'], pet: 'Буся', petKind: 'dog', printer: true, places: ['closet', 'rug', 'boot', 'cup', 'fridge', 'door', 'suitcase', 'mirror'], gift: 'bed'},
  duo: {title: 'Аня и Тимур, 5 и 9 лет, с принтером', seed: 31, kids: [{name: 'Аня', band: 5}, {name: 'Тимур', band: 7}], interests: ['art', 'cars'], pet: '', petKind: 'cat', printer: true, gifts: 'own', places: ['table', 'bed', 'boot', 'books', 'fridge', 'toys', 'backpack', 'mirror'], gift: 'sofa'},
  varya: {title: 'Варя, 3 года, короткий маршрут, с принтером', seed: 41, kids: [{name: 'Варя', band: 3}], interests: ['animals'], pet: 'Мурка', petKind: 'cat', printer: true, places: ['pillow', 'sofa', 'fridge', 'toys', 'boot'], gift: 'tree'},
  nikita: {title: 'Никита, 11 лет, с принтером', seed: 47, kids: [{name: 'Никита', band: 10}], interests: ['robots'], pet: '', petKind: 'cat', printer: true, places: ['closet', 'rug', 'hat', 'cup', 'fridge', 'plaid', 'books', 'mirror'], gift: 'suitcase'},
  trio: {title: 'Ева, Марк и Даша, 4, 7 и 11 лет, с принтером', seed: 53, kids: [{name: 'Ева', band: 3}, {name: 'Марк', band: 7}, {name: 'Даша', band: 10}], interests: ['magic'], pet: 'Рекс', petKind: 'dog', printer: true, gifts: 'own', places: ['table', 'pillow', 'boot', 'books', 'fridge', 'sofa', 'hat', 'mirror'], gift: 'tree'},
  four: {title: 'Четверо, 4, 5, 8 и 10 лет, без принтера', seed: 59, kids: [{name: 'Лиза', band: 3}, {name: 'Петя', band: 5}, {name: 'Ира', band: 7}, {name: 'Глеб', band: 10}], interests: ['sport'], pet: '', petKind: 'cat', printer: false, gifts: 'one', places: ['table', 'chair', 'boot', 'books', 'door', 'sofa', 'jacket', 'cup'], gift: 'closet'}
};
if (typeof module !== 'undefined') module.exports = EXAMPLES;
