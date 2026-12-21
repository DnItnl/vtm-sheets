import { language, t, roles, archetypes } from '../../state/locale.svelte'

export function traitGroups(attributes: boolean) {
  const groups = attributes
    ? [
        t('Физические|Сила|Ловкость|Выносливость', 'Physical|Strength|Dexterity|Stamina'),
        t(
          'Социальные|Обаяние|Манипуляция|Внешность',
          'Social|Charisma|Manipulation|Appearance',
        ),
        t('Ментальные|Восприятие|Интеллект|Смекалка', 'Mental|Perception|Intelligence|Wits'),
      ]
    : [
        t(
          'Таланты|Бдительность|Атлетика|Шестое чувство|Драка|Эмпатия|Красноречие|Запугивание|Лидерство|Уличное чутьё|Хитрость',
          'Talents|Alertness|Athletics|Awareness|Brawl|Empathy|Expression|Intimidation|Leadership|Streetwise|Subterfuge',
        ),
        t(
          'Навыки|Обр. с животными|Ремесло|Вождение|Этикет|Стрельба|Воровство|Фехтование|Исполнение|Скрытность|Выживание',
          'Skills|Animal Ken|Crafts|Drive|Etiquette|Firearms|Larceny|Melee|Performance|Stealth|Survival',
        ),
        t(
          'Знания|Гум. науки|Информатика|Финансы|Расследование|Законы|Медицина|Оккультизм|Политика|Ест. науки|Электроника',
          'Knowledges|Academics|Computer|Finance|Investigation|Law|Medicine|Occult|Politics|Science|Technology',
        ),
      ]
  return groups.map((group, column) => {
    const [title, ...labels] = group.split('|')
    // Keep the original JSON slot when sorting the Russian sheet for display.
    const traits = labels.map((label, i) => ({ label, index: column * labels.length + i }))
    if (!attributes && language === 'ru') {
      traits.sort((a, b) => a.label.localeCompare(b.label, 'ru'))
    }
    return { title, traits }
  })
}
export function profileFields() {
  return [
    ['player', t('Игрок', 'Player')],
    ['chronicle', t('Хроника', 'Chronicle')],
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
    ['weakness', t('Слабости', 'Weaknesses')],
    ['rituals', t('Ритуалы', 'Rituals')],
    ['items', t('Предметы', 'Items')],
    ['contacts', t('Контакты', 'Contacts')],
    ['notes', t('Заметки', 'Notes')],
  ] as const
}

export function virtuePairs() {
  return [
    [t('Совесть', 'Conscience'), t('Решимость', 'Conviction')],
    [t('Самоконтроль', 'Self-Control'), t('Инстинкт', 'Instinct')],
    [t('Смелость', 'Courage')],
  ]
}
export const penalties = ['', '−1', '−1', '−2', '−2', '−5', '']
export function healthLevels() {
  return t(
    'Помят|Легко ранен|Ранен|Серьёзно ранен|Тяжело ранен|Едва жив|При смерти',
    'Bruised|Hurt|Injured|Wounded|Mauled|Crippled|Incapacitated',
  ).split('|')
}
export function damageTypes() {
  return t('Нет урона|Ударный|Летальный|Аггравированный', 'Empty|Bashing|Lethal|Aggravated').split(
    '|',
  )
}
