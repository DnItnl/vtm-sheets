import { t, roles, archetypes } from '../../state/locale.svelte'

export function traitGroups(attributes: boolean) {
  return attributes
    ? [
        t('Физические|Сила|Ловкость|Выносливость', 'Physical|Strength|Dexterity|Stamina'),
        t(
          'Социальные|Харизма|Манипулирование|Внешность',
          'Social|Charisma|Manipulation|Appearance',
        ),
        t('Ментальные|Восприятие|Интеллект|Смекалка', 'Mental|Perception|Intelligence|Wits'),
      ]
    : [
        t(
          'Таланты|Бдительность|Атлетика|Осведомлённость|Драка|Эмпатия|Экспрессия|Запугивание|Лидерство|Знание улиц|Хитрость',
          'Talents|Alertness|Athletics|Awareness|Brawl|Empathy|Expression|Intimidation|Leadership|Streetwise|Subterfuge',
        ),
        t(
          'Навыки|Знание животных|Ремёсла|Вождение|Этикет|Стрельба|Кража|Фехтование|Исполнение|Скрытность|Выживание',
          'Skills|Animal Ken|Crafts|Drive|Etiquette|Firearms|Larceny|Melee|Performance|Stealth|Survival',
        ),
        t(
          'Знания|Гуманитарные науки|Компьютеры|Финансы|Расследование|Право|Медицина|Оккультизм|Политика|Наука|Технологии',
          'Knowledges|Academics|Computer|Finance|Investigation|Law|Medicine|Occult|Politics|Science|Technology',
        ),
      ]
}
export function profileFields() {
  return [
    ['player', t('Игрок', 'Player')],
    ['age', t('Возраст', 'Age')],
    ['nature', t('Натура', 'Nature'), archetypes],
    ['demeanor', t('Маска', 'Demeanor'), archetypes],
    ['role', t('Амплуа', 'Role'), roles],
  ] as const
}
export function noteFields() {
  return [
    ['merits', t('Достоинства', 'Merits')],
    ['flaws', t('Недостатки', 'Flaws')],
    ['weakness', t('Слабость', 'Weakness')],
    ['rituals', t('Ритуалы', 'Rituals')],
    ['items', t('Предметы', 'Items')],
    ['notes', t('Заметки', 'Notes')],
  ] as const
}

export function virtuePairs() {
  return [
    [t('Совесть', 'Conscience'), t('Убеждённость', 'Conviction')],
    [t('Самоконтроль', 'Self-Control'), t('Инстинкт', 'Instinct')],
    [t('Смелость', 'Courage')],
  ]
}
export const penalties = ['', '−1', '−1', '−2', '−2', '−5', '']
export function healthLevels() {
  return t(
    'Синяки|Повреждён|Травмирован|Ранен|Тяжело ранен|Искалечен|Обездвижен',
    'Bruised|Hurt|Injured|Wounded|Mauled|Crippled|Incapacitated',
  ).split('|')
}
export function damageTypes() {
  return t('Нет урона|Ударный|Летальный|Аггравированный', 'Empty|Bashing|Lethal|Aggravated').split(
    '|',
  )
}
