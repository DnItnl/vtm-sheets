import { expect, test } from 'vitest'
import { parseNotes, toggleTask } from './markdown'

test('preserves headings, emphasis, line breaks, tables and list numbering', () => {
  const blocks = parseNotes(
    '## Ночь\n> ***Шёпот***\n> ~~Шум~~\n\n3. Начало\n   - Внутри\n4. Конец\n\n| Имя | Клан |\n|---|---|\n| Мия | `Бруха` |',
  )
  expect(blocks[0]).toMatchObject({ kind: 'heading', level: 2 })
  expect(blocks[1]).toMatchObject({
    quote: true,
    runs: [
      { text: 'Шёпот', bold: true, italic: true },
      { text: '\n' },
      { text: 'Шум', strike: true },
    ],
  })
  expect(blocks.slice(2, 5).map((item) => [item.marker, item.depth])).toEqual([
    ['3.', 1],
    ['•', 2],
    ['4.', 1],
  ])
  expect(blocks[5].table?.[1][1][0]).toMatchObject({ text: 'Бруха', code: true })
})

test('changes only the requested checkbox and leaves code and line endings intact', () => {
  const source =
    '- [ ] Тень\r\n  - [ ] **Тень**\r\n\r\n> 1. [X] Тень\r\n\r\n~~~\r\n- [ ] Тень\r\n~~~'
  const tasks = parseNotes(source).flatMap((block) => block.task ?? [])
  expect(tasks).toEqual([
    { line: 0, checked: false },
    { line: 1, checked: false },
    { line: 3, checked: true },
  ])
  const changed = toggleTask(source, tasks[1].line)
  expect(changed).toEqual(source.replace('[ ] **', '[x] **'))
  expect(toggleTask(changed, 1)).toEqual(source)
  expect(toggleTask(source, 3)).toEqual(source.replace('[X]', '[ ]'))
})

test('keeps HTML inert and only generates explicit links to safe destinations', () => {
  const blocks = parseNotes(
    '<img src=x> [a](javascript:alert(1)) [b](data:text/html,bad) [c](file:///tmp) [d](//example.org) [e](https://example.org) ![карта](https://example.org/map.png)',
  )
  const runs = blocks.flatMap((block) => block.runs)
  expect(runs[0].text).toContain('<img src=x>')
  expect(runs.flatMap((run) => run.href ?? [])).toEqual([
    'https://example.org',
    'https://example.org/map.png',
  ])
})
