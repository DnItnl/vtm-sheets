export const language = document.documentElement.lang === 'en' ? 'en' : 'ru'
export const siteRoot = language === 'en' ? '../' : './'
export const settings = $state({
  light: localStorage.getItem('theme') === 'light',
})
export function t(ru: string, en: string) {
  return language === 'ru' ? ru : en
}
export function labels(ru: string, en: string) {
  const english = en.split('|')
  return Object.fromEntries(english.map((key, i) => [key, ru.split('|')[i]]))
}
export const clans = labels(
  'Ассамиты|Бруха|Последователи Сета|Гангрел|Джованни|Ласомбра|Малкавиан|Носферату|Равнос|Тореадор|Тремер|Цимисхи|Вентру|Каитифф',
  'Assamite|Brujah|Followers of Set|Gangrel|Giovanni|Lasombra|Malkavian|Nosferatu|Ravnos|Toreador|Tremere|Tzimisce|Ventrue|Caitiff',
)
export const roles = labels(
  'Артист|Боец|Бродяга|Изгой|Интеллектуал|Неформал|Подросток|Политик|Преступник|Профессионал|Работяга|Репортёр|Светский лев|Сыщик',
  'Artist|Fighter|Drifter|Outsider|Intellectual|Punk|Youth|Politician|Criminal|Professional|Worker|Reporter|Socialite|Investigator',
)
export const archetypes = labels(
  'Автократ|Бонвиван|Борец|Брюзга|Бунтарь|Визионер|Головорез|Гуру|Девиант|Загадка|Идеалист|Исследователь|Капиталист|Кающийся грешник|Конформист|Мазохист|Махинатор|Мученик|Нарцисс|Наставник|Непоседа|Одиночка|Око бури|Опекун|Организатор|Перфекционист|Победитель|Подвижник|Ребёнок|Садист|Солдат|Сорвиголова|Социопат|Судья|Творец|Традиционалист|Трикстер|Фанатик|Фрик|Хамелеон|Чудовище|Эгоцентрист',
  'Autocrat|Bon Vivant|Survivor|Curmudgeon|Rebel|Visionary|Bravo|Guru|Deviant|Enigma|Idealist|Scientist|Capitalist|Penitent|Conformist|Masochist|Conniver|Martyr|Gallant|Pedagogue|Dabbler|Loner|Eye of the Storm|Caregiver|Director|Perfectionist|Competitor|Celebrant|Child|Sadist|Soldier|Thrill-Seeker|Sociopath|Judge|Architect|Traditionalist|Trickster|Fanatic|Freak|Chameleon|Monster|Rogue',
)
export const paths = labels(
  'Путь Власти и Внутреннего Голоса|Путь Дикого Сердца|Путь Каина|Путь Катаров|Путь Костей|Путь Крови|Путь Лилит|Путь Ночи|Путь Парадокса|Путь Преображения|Путь Тифона|Путь Чести',
  'Path of Power and the Inner Voice|Path of the Feral Heart|Path of Caine|Path of Cathari|Path of Bones|Path of Blood|Path of Lilith|Path of Night|Path of Paradox|Path of Metamorphosis|Path of Typhon|Path of Honorable Accord',
)
export const powers = labels(
  'Анимализм|Прорицание|Стремительность|Химерия|Помешательство|Доминирование|Стойкость|Некромантия|Затемнение|Власть над Тенью|Могущество|Присутствие|Превращение|Смертоносность|Серпентис|Тауматургия|Изменчивость',
  'Animalism|Auspex|Celerity|Chimerstry|Dementation|Dominate|Fortitude|Necromancy|Obfuscate|Obtenebration|Potence|Presence|Protean|Quietus|Serpentis|Thaumaturgy|Vicissitude',
)
export function localize(dict: Record<string, string>, key: string) {
  return t(Object.hasOwn(dict, key) ? dict[key] : key, key)
}
export function portrait(value: string) {
  if (value.startsWith('data:')) return value
  return siteRoot + (value ? 'portrait-' + value + '.webp' : 'city.webp')
}
export function title(name: string) {
  return name.trim() || t('Без имени', 'Unnamed')
}
