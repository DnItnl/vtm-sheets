import { copyrightNotice, darkPackLogo } from '../../darkPack'
import pdfMake from 'pdfmake/build/pdfmake'
import type { CanvasElement, Column, Content, TDocumentDefinitions } from 'pdfmake/interfaces'
import regular from 'pdfmake/fonts/Roboto/Roboto-Regular.ttf?inline'
import medium from 'pdfmake/fonts/Roboto/Roboto-Medium.ttf?inline'
import italic from 'pdfmake/fonts/Roboto/Roboto-Italic.ttf?inline'
import mediumItalic from 'pdfmake/fonts/Roboto/Roboto-MediumItalic.ttf?inline'
import { parseNotes, type Run } from '../../notes/markdown'
import { listLines } from '../../rules/v20/listLines'
import { limits, type CharacterRecord, type Data } from '../../rules/v20'
import {
  clans,
  localize,
  paths,
  portrait,
  powers,
  settings,
  t,
  title,
} from '../../state/locale.svelte'
import {
  damageTypes,
  healthLevels,
  noteFields,
  penalties,
  profileFields,
  traitGroups,
  virtuePairs,
} from './labels'

pdfMake.addVirtualFileSystem({
  'Roboto-Italic.ttf': italic.split(',')[1],
  'Roboto-MediumItalic.ttf': mediumItalic.split(',')[1],
  'Roboto-Regular.ttf': regular.split(',')[1],
  'Roboto-Medium.ttf': medium.split(',')[1],
})

const lightPalette = {
  paper: '#ffffff',
  ink: '#261d21',
  wine: '#8b1830',
  muted: '#665960',
  stripe: '#f6f3f3',
  rule: '#e3dcde',
  wound: '#f8eaed',
}
const darkPalette = {
  paper: '#141318',
  ink: '#f5efe9',
  wine: '#ff8495',
  muted: '#c3bcc6',
  stripe: '#222127',
  rule: '#49434c',
  wound: '#43232c',
}

// pdfmake accepts JPEG or PNG. Convert the local WebP without sending it anywhere.
async function portraitImage(value: string): Promise<Content[]> {
  if (!value) return []
  const image = new Image()
  image.src = portrait(value)
  try {
    await image.decode()
  } catch {
    return []
  }
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 360
  canvas.getContext('2d')!.drawImage(image, 0, 0, 360, 360)
  return [{ image: canvas.toDataURL('image/jpeg', 0.9), width: 86 }]
}

// Let long unbroken text wrap even in narrow columns.
function wrapped(text: string, threshold = 16) {
  const longWord = text.split(/\s+/).some((word) => word.length >= threshold)
  return { text, wordBreak: longWord ? ('break-all' as const) : ('normal' as const) }
}

function layout({ wine, muted, stripe, rule, wound }: typeof lightPalette) {
  function heading(text: string): Content {
    return { text, bold: true, fontSize: 13, color: wine, margin: [0, 10, 0, 4] }
  }

  function journal(source: string): Content[] {
    function rich(runs: Run[]): Content[] {
      return runs.map((run): Content => ({
        ...wrapped(run.text, 24),
        ...(run.bold && { bold: true }),
        ...(run.italic && { italics: true }),
        ...(run.code && { background: stripe }),
        ...(run.href && { link: run.href, color: wine, decoration: 'underline' }),
        ...(run.strike && { decoration: 'lineThrough' }),
      }))
    }

    return parseNotes(source).map((block): Content => {
      if (block.kind === 'rule') {
        return {
          canvas: [{ type: 'line', x1: 0, y1: 0, x2: 530, y2: 0, lineColor: rule }],
          margin: [0, 6],
        }
      }
      if (block.table) {
        const columns = block.table[0].length
        // Very wide tables are more legible as wrapped rows on A4.
        if (columns > 8) {
          return {
            stack: block.table.map((row) => ({
              text: row.flatMap((cell, i) => [i ? '  |  ' : '', ...rich(cell)]),
            })),
          }
        }
        return {
          table: {
            widths: Array(columns).fill('*'),
            headerRows: 1,
            body: block.table.map((row, index) =>
              row.map((cell) => ({
                text: rich(cell),
                bold: index === 0,
                wordBreak: 'break-all' as const,
              })),
            ),
          },
          layout: {
            hLineColor: () => rule,
            vLineColor: () => rule,
            fillColor: (row) => (row === 0 ? stripe : null),
          },
          margin: [0, 4],
        }
      }
      const marker = block.task ? (block.task.checked ? '[x]' : '[ ]') : block.marker
      const left = Math.max(0, Math.min(block.depth - 1, 5)) * 12 + (block.quote ? 12 : 0)
      return {
        text: [...(marker ? [{ text: marker + '  ', color: wine }] : []), ...rich(block.runs)],
        margin: [left, block.level ? 6 : 0, 0, 3],
        ...(block.level && { fontSize: Math.max(11, 16 - block.level), bold: true, color: wine }),
        ...(block.quote && { italics: true, color: muted }),
        ...(block.task?.checked && { decoration: 'lineThrough', color: muted }),
        ...(block.kind === 'code' && { background: stripe, preserveLeadingSpaces: true }),
      }
    })
  }

  function ratings(group: string, items: { name: string; value: number }[]): Content {
    return {
      table: {
        widths: ['*', 16],
        headerRows: 1,
        body: [
          [{ text: group, bold: true, fontSize: 10, colSpan: 2 }, ''],
          ...items.map(({ name, value }) => [
            wrapped(name || '—'),
            {
              text: String(value),
              alignment: 'right' as const,
              bold: true,
              color: value ? wine : muted,
            },
          ]),
          ...(items.length ? [] : [['—', '']]),
        ],
      },
      layout: {
        hLineWidth: () => 0,
        vLineWidth: () => 0,
        fillColor: (row) => (row % 2 === 1 ? stripe : null),
      },
    }
  }

  function traits(attributes: boolean, values: number[]): Content {
    const columns = traitGroups(attributes).map(({ title, traits }) =>
      ratings(
        title,
        traits.map(({ label, index }) => ({ name: label, value: values[index] })),
      ),
    )
    return { columns, columnGap: 18 }
  }

  function field(label: string, value: string): Content {
    return {
      stack: [
        { text: label, color: muted, fontSize: 8 },
        { ...wrapped(value || '—'), bold: true, fontSize: 10 },
      ],
      margin: [0, 0, 0, 5],
    }
  }

  function status(data: Data): Content {
    const max = limits(data.generation)
    const rows = [
      [data.path ? t('Путь', 'Path') : t('Человечность', 'Humanity'), data.humanity + ' / 10'],
      [t('Сила воли', 'Willpower'), data.willpower + ' / ' + data.currentWill],
      [t('Запас крови', 'Blood pool'), data.blood + ' / ' + max.pool],
    ]
    return {
      stack: [
        heading(t('Состояние', 'Status')),
        ...rows.map(([label, value], i): Content => ({
          columns: [
            {
              stack: [
                { text: label },
                ...(i === 1
                  ? [
                      {
                        text: t('Постоянная / Временная', 'Permanent / Temporary'),
                        color: muted,
                        fontSize: 9,
                      },
                    ]
                  : []),
                ...(i === 0 && data.path
                  ? [{ ...wrapped(localize(paths, data.path)), color: muted }]
                  : []),
              ],
            },
            { text: value, width: 54, bold: true, color: wine, alignment: 'right' },
          ],
          margin: [0, 6, 0, 6],
          fontSize: 11,
        })),
      ],
    }
  }

  // Vector marks keep the damage symbols legible with any PDF viewer or printer.
  function damageBox(type: number): CanvasElement[] {
    const marks: CanvasElement[] = [
      {
        type: 'rect',
        x: 0.5,
        y: 0.5,
        w: 10,
        h: 10,
        lineColor: type ? wine : '#aa9fa3',
        lineWidth: 0.9,
      },
    ]
    function stroke(x1: number, y1: number, x2: number, y2: number) {
      marks.push({ type: 'line', x1, y1, x2, y2, lineWidth: 1.35, lineColor: wine })
    }
    if (type >= 1) stroke(1, 10, 10, 1)
    if (type >= 2) stroke(1, 1, 10, 10)
    if (type === 3) {
      stroke(5.5, 1, 5.5, 10)
      stroke(1, 5.5, 10, 5.5)
    }
    return marks
  }

  function healthTrack(health: number[]): Column {
    const types = damageTypes()
    return {
      width: 290,
      stack: [
        heading(t('Здоровье', 'Health')),
        {
          table: {
            widths: [12, '*', 28, 102],
            body: healthLevels().map((level, i) => {
              const type = health[i]
              return [
                { canvas: damageBox(type) },
                { text: level, bold: !!type },
                { text: penalties[i], alignment: 'center', color: type ? wine : muted },
                { text: type ? types[type] : '', bold: true, color: wine },
              ]
            }),
          },
          layout: {
            vLineWidth: () => 0,
            hLineWidth: () => 0.5,
            hLineColor: () => rule,
            fillColor: (row) => (health[row] ? wound : null),
          },
        },
      ],
    }
  }

  return { heading, ratings, traits, field, status, healthTrack, journal }
}

export async function characterPdf({ name, data }: CharacterRecord) {
  const palette = settings.light ? lightPalette : darkPalette
  const { wine, muted } = palette
  const { heading, ratings, traits, field, status, healthTrack, journal } = layout(palette)
  const characterName = title(name)
  const profile = profileFields().map(([key, label, dict]) =>
    field(label, dict ? localize(dict, data[key]) : data[key]),
  )
  profile.push(field(t('Сир', 'Sire'), data.sire))
  const images = await portraitImage(data.portrait)
  const virtues = virtuePairs().map((pair, i) => {
    const alternative = i === 0 ? data.conviction : i === 1 && data.instinct
    return { name: pair[alternative ? 1 : 0], value: data.virtues[i] }
  })
  const doc: TDocumentDefinitions = {
    pageSize: 'A4',
    images: { darkPack: darkPackLogo },
    pageMargins: [32, 47, 32, 40],
    info: { title: characterName + ' · V20' },
    defaultStyle: { fontSize: 9.5, color: palette.ink },
    background: (_page, size) => ({
      canvas: [{ type: 'rect', x: 0, y: 0, w: size.width, h: size.height, color: palette.paper }],
    }),
    header: {
      columns: [{ text: 'VAMPIRE   /   THE MASQUERADE' }, { text: 'V20', alignment: 'right' }],
      characterSpacing: 1.8,
      color: wine,
      bold: true,
      fontSize: 9,
      margin: [32, 23, 32, 0],
    },
    footer: (page, total) => ({
      columns: [
        { image: 'darkPack', width: 28 },
        {
          stack: [
            {
              text: t(
                'V20 · Неофициальный фанатский проект World of Darkness',
                'V20 · Unofficial World of Darkness fan project',
              ),
              bold: true,
            },
            copyrightNotice,
          ],
        },
        { text: page + ' / ' + total, width: 42, alignment: 'right' },
      ],
      columnGap: 8,
      color: muted,
      fontSize: 7,
      margin: [32, 4, 32, 0],
    }),
    content: [
      {
        columns: [
          ...images,
          {
            stack: [
              { ...wrapped(characterName, 20), fontSize: 21, bold: true },
              {
                ...wrapped(
                  [
                    localize(clans, data.clan) || t('Без клана', 'No clan'),
                    t('Поколение', 'Generation') + ' ' + data.generation,
                  ].join('   ·   '),
                  38,
                ),
                color: wine,
                fontSize: 11,
                margin: [0, 1, 0, 8],
              },
              { columns: profile.slice(0, 3), columnGap: 12 },
              { columns: profile.slice(3), columnGap: 12 },
            ],
          },
        ],
        columnGap: 16,
      },
      { columns: [status(data), healthTrack(data.health)], columnGap: 24 },
      heading(t('Атрибуты', 'Attributes')),
      traits(true, data.attributes),
      heading(t('Способности', 'Abilities')),
      traits(false, data.abilities),
      heading(t('Преимущества', 'Advantages')),
      {
        columns: [
          ratings(
            t('Дисциплины', 'Disciplines'),
            data.disciplines.map((item) => ({ ...item, name: localize(powers, item.name) })),
          ),
          ratings(t('Дополнения', 'Backgrounds'), data.backgrounds),
          ratings(t('Добродетели', 'Virtues'), virtues),
        ],
        columnGap: 18,
      },
      heading(t('Опыт', 'Experience')),
      {
        columns: [
          field(t('Всего', 'Total'), String(data.xp)),
          field(t('Потрачено', 'Spent'), String(data.spent)),
          field(t('Осталось', 'Remaining'), String(data.xp - data.spent)),
        ],
        columnGap: 18,
      },
      ...noteFields().flatMap(([key, label]): Content[] => {
        const value = data[key]
        if (!value.trim()) return []
        const content =
          key === 'notes'
            ? { stack: journal(value) }
            : {
                ul: listLines(value)
                  .filter((line) => line.trim())
                  .map((line) => wrapped(line, 50)),
              }
        return [heading(label), { ...content, fontSize: 10, lineHeight: 1.22 }]
      }),
    ],
  }
  return pdfMake.createPdf(doc).getBlob()
}
