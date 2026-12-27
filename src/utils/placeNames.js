// The names of tour routes as the model writes them, set right at build time (SEO 2026-12-27): a dictionary of
// the countries' and cities' AZ spellings, a RU name for one written in AZ letters, and the RU accusative
// ("Тур в Москву", "Тур на Мальдивы", not "Тур в Москва"). Plain JS/ESM: scripts/tour-routes.mjs and the pages.

// AZ: the right spelling of a word or of a whole name the model wrote otherwise
// a whole word (JS's \b knows no ə or ş): not inside another word
const word = (w) => new RegExp(`(?<![\\p{L}])${w}(?![\\p{L}])`, 'gu');
const AZ_WORDS = [
  [word('Malaziya'), 'Malayziya'],
  [word('[Iı]stanbul'), 'İstanbul'],
  [word('Qudauri'), 'Gudauri'],
  [word('Montenegro'), 'Monteneqro'],
  [word('Fəthiyə'), 'Fethiye'],
  [word('Rizə'), 'Rize'],
  [word('Zənzibar'), 'Zanzibar'],
  [word('Alacati'), 'Alaçatı'],
  [word('Şri Lanka'), 'Şri-Lanka'],
];
const AZ_NAMES = {
  'Ras Al Khaimah': 'Ras əl-Xeymə',
  'Abu Dabi-Dubay': 'Abu-Dabi və Dubay',
  'Norveç İsveç': 'Norveç və İsveç',
  'Özbəkistan - Daşkənd': 'Daşkənd',
  'Şimaldan cənuba Vyetnam: Hanoi, Da Nang və Ho Chi Minh': 'Hanoi, Da Nang və Ho Chi Minh',
  'Avropa Qrup Turları': 'Avropa qrup turu',
  'Budapeşt-Paris': 'Budapeşt və Paris',
  'İzmir-Alaçatı': 'İzmir və Alaçatı',
};

export function fixAzText(text) {
  if (!text) return text;
  let out = String(text);
  for (const [re, to] of AZ_WORDS) out = out.replace(re, to);
  return out;
}

export function fixAzName(name) {
  const fixed = fixAzText(String(name || '').trim());
  return AZ_NAMES[fixed] || fixed;
}

// RU: the places the model leaves in AZ letters, and whole names it got wrong
const RU_PLACES = {
  Pekin: 'Пекин', Çuntsin: 'Чунцин', Şanxay: 'Шанхай', Hanoi: 'Ханой', 'Da Nang': 'Дананг', 'Ho Chi Minh': 'Хошимин',
  Tbilisi: 'Тбилиси', Antalya: 'Анталья', İstanbul: 'Стамбул', Batumi: 'Батуми', Budapeşt: 'Будапешт', Paris: 'Париж',
  Dubay: 'Дубай', 'Abu-Dabi': 'Абу-Даби', Norveç: 'Норвегия', İsveç: 'Швеция', Daşkənd: 'Ташкент',
  Macarıstan: 'Венгрия', Xorvatiya: 'Хорватия', İtaliya: 'Италия', Sloveniya: 'Словения', İzmir: 'Измир', Alaçatı: 'Алачаты',
  Gudauri: 'Гудаури', Monteneqro: 'Черногория', Fethiye: 'Фетхие', Rize: 'Ризе', Zanzibar: 'Занзибар',
};
const RU_NAMES_BY_AZ = {
  'Avropa qrup turu': 'Групповой тур по Европе',
  'Macarıstan, Xorvatiya, İtaliya və Sloveniya': 'Венгрия, Хорватия, Италия и Словения',
  'Abu-Dabi və Dubay': 'Абу-Даби и Дубай',
  'Norveç və İsveç': 'Норвегия и Швеция',
  'Budapeşt və Paris': 'Будапешт и Париж',
  Gudauri: 'Гудаури',
};
const AZ_LETTERS = /[əğışçöüİıƏĞŞÇÖÜ]/;

export function hasAzLetters(text) {
  return AZ_LETTERS.test(String(text || ''));
}

// the RU name of a route: the dictionary's when it knows the AZ name, its places' when the model's RU is in AZ letters
export function fixRuName(nameRu, nameAzFixed) {
  if (RU_NAMES_BY_AZ[nameAzFixed]) return RU_NAMES_BY_AZ[nameAzFixed];
  let ru = String(nameRu || '').trim();
  if (!ru || hasAzLetters(ru)) {
    const parts = nameAzFixed.split(/\s*,\s*|\s+və\s+/).map((p) => RU_PLACES[p.trim()] || p.trim());
    ru = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} и ${parts[parts.length - 1]}` : parts[0];
  }
  return ru.replace(/^Гуудари$/, 'Гудаури');
}

// RU accusative after "в"/"на" (inanimate): Москва -> Москву, Испания -> Испанию, Анталья -> Анталью,
// Южная Корея -> Южную Корею; plurals (Мальдивы, Афины, Карловы Вары) and the indeclinable stay
const INDECLINABLE = new Set(['Сочи', 'Тбилиси', 'Батуми', 'Бали', 'Токио', 'Бакуриани', 'Сараево', 'Ризе', 'Фетхие', 'Гирне',
  'Кушадасы', 'Алачаты', 'Лангкави', 'Чеджу', 'Абу-Даби', 'Олюдениз']);
function accWord(word) {
  if (INDECLINABLE.has(word) || !/^[А-ЯЁ]/.test(word) && !/^[а-яё]+ая$/.test(word)) return word;
  if (/ая$/.test(word)) return word.replace(/ая$/, 'ую');
  if (/яя$/.test(word)) return word.replace(/яя$/, 'юю');
  if (/я$/.test(word)) return word.replace(/я$/, 'ю');
  if (/[бвгдзклмнпрстфхцчшщж]а$/.test(word)) return word.replace(/а$/, 'у');
  return word;
}
// a hyphenated name declines its last part only: Шри-Ланку, Рас-эль-Хайму, Куала-Лумпур
const accHyphen = (w) => {
  const bits = w.split('-');
  bits[bits.length - 1] = accWord(bits[bits.length - 1]);
  return bits.join('-');
};
const accPart = (part) => part.split(/(\s+)/).map((w) => (/^\s+$/.test(w) ? w : accHyphen(w))).join('');
// islands and peninsulas: "на"
const NA_FIRST = /^(Мальдивы|Кипр|Северный Кипр|Крит|Бали|Пхукет|Шри-Ланка|Занзибар|Лангкави|Маврикий|Сейшелы)(?=$|[\s,])/;
// "во Вьетнам", "во Владивосток": в before в + consonant
const prepOf = (name) => (NA_FIRST.test(name) ? 'на' : /^В[^аеёиоуыэюяАЕЁИОУЫЭЮЯ]/.test(name) ? 'во' : 'в');

// "Тур в Москву", "Тур на Мальдивы и Шри-Ланку", "Групповой тур по Европе"
export function ruTourHeading(nameRu) {
  const name = String(nameRu || '').trim();
  if (/^(Групповой тур|Тур |Концерт)/.test(name)) return name;
  const parts = name.split(/(\s*,\s*|\s+и\s+)/);
  const acc = parts.map((p) => (/^(\s*,\s*|\s+и\s+)$/.test(p) ? p : accPart(p))).join('');
  return `Тур ${prepOf(name)} ${acc}`;
}
