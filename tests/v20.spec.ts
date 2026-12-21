import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

async function create(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Создать персонажа' }).click()
  await page.getByRole('textbox', { name: 'Имя', exact: true }).fill('Леон')
}

test('edit, close immediately and reopen offline', async ({ page, context }) => {
  await create(page)
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.getByRole('combobox', { name: 'Поколение', exact: true }).selectOption({ label: '7' })
  await expect(page.getByText('Запас крови · 10 / 20')).toBeVisible()
  await expect(page.getByText(/За ход/)).toHaveCount(0)
  const dot = page.getByRole('button', { name: 'Сила 4', exact: true })
  await dot.click()
  await expect(dot).toHaveAttribute('aria-pressed', 'true')
  await dot.click()
  await expect(page.locator('.health-levels .wound')).toHaveText([
    'Помят',
    'Легко ранен−1',
    'Ранен−1',
    'Серьёзно ранен−2',
    'Тяжело ранен−2',
    'Едва жив−5',
    'При смерти',
  ])
  await page.getByRole('button', { name: 'Помят Нет урона' }).click()
  await page.getByRole('button', { name: 'Добавить' }).first().click()
  await page.getByLabel('Дисциплины', { exact: true }).fill('Присутствие')
  await expect(page.getByText('Сохранено')).toBeVisible()
  await page.getByLabel('Заметки').fill('Встреча у реки')
  const url = page.url()
  await page.close()
  await context.setOffline(true)
  const next = await context.newPage()
  await next.goto(url)
  await expect(next.getByRole('textbox', { name: 'Имя', exact: true })).toHaveValue('Леон')
  await expect(next.getByLabel('Заметки')).toHaveValue('Встреча у реки')
  await expect(next.getByRole('button', { name: 'Помят Ударный' })).toBeVisible()
  await expect(next.getByRole('button', { name: 'Сила 3', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await next.getByLabel('Переключить на английский').click()
  await expect(next.getByLabel('Disciplines', { exact: true })).toHaveValue('Presence')
  await next.getByRole('button', { name: 'Abilities', exact: true }).click()
  await next.emulateMedia({ media: 'print' })
  await expect(next.getByText('Athletics', { exact: true })).toBeVisible()
  await expect(next.locator('header')).toBeHidden()
  await expect(next.locator('.print-notes')).toContainText('Встреча у реки')
  const pdf = await next.pdf({ preferCSSPageSize: true })
  expect(pdf.toString('latin1')).toMatch(/MediaBox\s*\[0 0 59[45].* 84[12]/)
})

test('JSON round trip, collisions and atomic rejection', async ({ page }) => {
  await create(page)
  const download = page.waitForEvent('download')
  await page.getByLabel('Экспорт JSON').click()
  const file = await download
  expect(file.suggestedFilename()).toBe('Леон-v20.json')
  const buffer = await readFile(await file.path())
  await page.getByRole('link', { name: 'Персонажи' }).click()
  const cards = page.locator('article')
  await expect(cards).toHaveCount(4)
  const total = await cards.count()
  const upload = page.locator('input[type=file]')
  await upload.setInputFiles({
    name: 'record.json',
    mimeType: 'application/json',
    buffer,
  })
  await expect(cards).toHaveCount(total + 1)
  const invalid = Buffer.from(JSON.stringify([JSON.parse(buffer.toString()), {}]))
  await upload.setInputFiles({
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: invalid,
  })
  await expect(page.getByText(/Ошибка импорта/)).toBeVisible()
  await page.reload()
  await expect(cards).toHaveCount(total + 1)
  const backup = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Резервная копия' }).click()
  await upload.setInputFiles(await (await backup).path())
  await expect(cards).toHaveCount(2 * (total + 1))
})

test('mobile search, filter, copy and delete', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/')
  const cards = page.locator('article')
  await expect(cards).toHaveCount(3)
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)
  expect(await fits()).toBe(true)
  await page.getByLabel('Клан', { exact: true }).selectOption('Ventrue')
  await expect(cards).toHaveCount(1)
  await page.getByLabel('Поиск по имени').fill('Эве')
  await expect(cards).toHaveCount(0)
  await page.getByText('Сбросить фильтры').click()
  await page.getByLabel(/Действия Виктор/).click()
  await page.getByText('Дублировать').click()
  await expect(cards).toHaveCount(4)
  await page.getByLabel(/Действия .*копия/).click()
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByText('Удалить').click()
  await expect(cards).toHaveCount(3)
  await cards.first().locator('a').click()
  await expect(page.getByRole('textbox', { name: 'Имя', exact: true })).toBeVisible()
  expect(await fits()).toBe(true)
})

test('theme, temporary willpower, virtues, experience and notes persist', async ({ page }) => {
  await create(page)
  await page.getByLabel('Сменить тему').click()
  await page.getByRole('button', { name: 'Постоянная воля 6' }).click()
  await page.getByRole('button', { name: 'Временная воля 5' }).click()
  await page.getByRole('button', { name: 'Постоянная воля 3' }).click()
  await page.getByLabel('Совесть / Решимость').selectOption({ label: 'Решимость' })
  await page.getByRole('spinbutton', { name: 'Всего' }).fill('42')
  await page.getByRole('spinbutton', { name: 'Потрачено' }).fill('13')
  await page.getByRole('button', { name: 'Добавить строку в Ритуалы' }).click()
  await page.getByRole('textbox', { name: 'Ритуалы 1' }).fill('Обряд')
  await page.getByRole('button', { name: 'Добавить строку в Предметы' }).click()
  await page.getByRole('textbox', { name: 'Предметы 1' }).fill('Ключи\nБлокнот')
  await page.getByLabel('Клан', { exact: true }).fill('Бруха')
  await expect(page.getByText('Сохранено')).toBeVisible()
  await page.reload()
  await expect(page.locator('html')).toHaveClass('light')
  await expect(page.getByRole('button', { name: 'Постоянная воля 3' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByRole('button', { name: 'Временная воля 3' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByLabel('Решимость 1', { exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByText('29', { exact: true })).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Предметы 1' })).toHaveValue('Ключи')
  await expect(page.getByRole('textbox', { name: 'Предметы 2' })).toHaveValue('Блокнот')
  await expect(page.getByRole('textbox', { name: 'Ритуалы' })).toHaveValue('Обряд')
  await page.getByRole('link', { name: 'Персонажи' }).click()
  await expect(page.locator('article').first()).toContainText('Бруха')
})

test('preview opens the latest sheet in a separate PDF tab offline', async ({ page, context }) => {
  await create(page)
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.reload()
  await expect(page.getByRole('textbox', { name: 'Имя', exact: true })).toHaveValue('Леон')
  await context.setOffline(true)

  async function preview(expectedName: string) {
    const popup = page.waitForEvent('popup')
    await page.getByRole('button', { name: 'Превью' }).click()
    const tab = await popup
    await tab.waitForURL(/^blob:/, { waitUntil: 'commit' })
    const result = await page.evaluate(async (url) => {
      const response = await fetch(url)
      return {
        type: response.headers.get('Content-Type'),
        bytes: Array.from(new Uint8Array(await response.arrayBuffer())),
      }
    }, tab.url())
    await tab.close()
    expect(result.type).toBe('application/pdf')
    const pdf = Buffer.from(result.bytes)
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-')
    // PDF stores Cyrillic document titles in UTF-16BE.
    expect(pdf.includes(Buffer.from(expectedName, 'utf16le').swap16())).toBe(true)
    return pdf.toString('latin1').match(/\/Type \/Page\b/g)?.length
  }

  expect(await preview('Леон')).toBe(1)
  await page.getByLabel('Сменить тему').click()
  await page.getByRole('button', { name: 'Добавить строку в Предметы' }).click()
  await page.getByRole('textbox', { name: 'Предметы 1' }).fill('Карта\nКомпас')
  await page.getByRole('button', { name: 'Добавить строку в Контакты' }).click()
  await page.getByRole('textbox', { name: 'Контакты 1' }).fill('Анна')
  await page
    .getByRole('textbox', { name: 'Заметки' })
    .fill(
      '# Встреча\n- [x] ***Задача***\n\n| Кто | Где |\n|---|---|\n| [Леон](https://example.org) | *Парк* |\n\n' +
        'Длинная запись в дневнике.\n'.repeat(120),
    )
  await page.getByRole('button', { name: 'Дополнительно' }).click()
  await page.getByRole('textbox', { name: 'Имя', exact: true }).fill('Валентина')
  expect(await preview('Валентина')).toBeGreaterThan(1)
})

test('profile presets and custom values persist across languages', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await create(page)
  await page.getByRole('textbox', { name: 'Хроника' }).fill('Ночной город')
  await expect(page.locator('.traits.attributes > div').nth(1).locator('.trait > span')).toHaveText(
    ['Обаяние', 'Манипуляция', 'Внешность'],
  )
  await page.getByRole('textbox', { name: 'Возраст' }).fill('120')
  for (const [label, value] of [
    ['Натура', 'Судья'],
    ['Маска', 'Бунтарь'],
    ['Амплуа', 'Сыщик'],
    ['Клан', 'Вентру'],
    ['Путь', 'Путь Крови'],
  ]) {
    await page.getByRole('combobox', { name: 'Выбрать ' + label }).selectOption({ label: value })
    await expect(page.getByRole('textbox', { name: label, exact: true })).toHaveValue(value)
  }
  await expect(page.getByText('Сохранено')).toBeVisible()
  await page.reload()
  await page.getByLabel('Переключить на английский').click()
  await expect(page.getByRole('textbox', { name: 'Age' })).toHaveValue('120')
  await expect(page.getByRole('textbox', { name: 'Nature' })).toHaveValue('Judge')
  await expect(page.getByRole('textbox', { name: 'Path' })).toHaveValue('Path of Blood')
  await page.getByRole('textbox', { name: 'Role' }).fill('Courier')
  await page.getByRole('combobox', { name: 'Choose Path' }).selectOption({ label: 'Humanity' })
  await expect(page.getByText('Humanity · 7')).toBeVisible()
  await expect(page.getByText('Saved')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('textbox', { name: 'Role' })).toHaveValue('Courier')
  await expect(page.getByRole('textbox', { name: 'Chronicle' })).toHaveValue('Ночной город')
  await expect(page.getByText(/Concept|Per turn/)).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
})

test('mobile sheet keeps three columns and edits ratings from the full trait row', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await create(page)
  const groups = page.locator('.traits').first().locator('h3')
  const tops = await groups.evaluateAll((nodes) =>
    nodes.map((node) => node.getBoundingClientRect().top),
  )
  expect(tops).toHaveLength(3)
  expect(new Set(tops).size).toBe(1)
  const strength = page.getByRole('combobox', { name: 'Сила', exact: true })
  await strength.selectOption({ label: '4' })
  await expect(strength).toHaveValue('4')
  await page.getByRole('combobox', { name: 'Постоянная воля' }).selectOption('6')
  await page.getByRole('combobox', { name: 'Временная воля' }).selectOption('5')
  await page.getByRole('combobox', { name: 'Постоянная воля' }).selectOption('3')
  await expect(page.getByRole('combobox', { name: 'Временная воля' })).toHaveValue('3')
  await expect(page.locator('.will .square .marks .filled')).toHaveCount(3)
  await expect(page.locator('.will .square .marks .unavailable')).toHaveCount(7)
  await page.setViewportSize({ width: 1280, height: 800 })
  await expect(page.getByRole('button', { name: 'Сила 4', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})

test('virtues align with disciplines and backgrounds on desktop and mobile', async ({ page }) => {
  await create(page)
  const panel = page.locator('.advantages')
  for (const button of await panel.locator('.add').all()) {
    for (let i = 0; i < 3; i++) await button.click()
  }
  await expect(panel.locator('.fixed-virtue')).toHaveText('Смелость')
  await page.evaluate(() => document.fonts.ready)
  for (const width of [1280, 360]) {
    await page.setViewportSize({ width, height: 800 })
    const columns = await panel.locator(':scope > div').evaluateAll((groups) =>
      groups.map((group) =>
        Array.from(group.querySelectorAll('.custom'), (row) => {
          const field = row.firstElementChild!.getBoundingClientRect()
          const rating = row.querySelector('.rating, .compact-rating')!
          const visible = rating.clientHeight ? rating : row.querySelector('.compact-rating')!
          return [
            field.top,
            field.height,
            visible.getBoundingClientRect().top,
            row.getBoundingClientRect().bottom,
          ]
        }),
      ),
    )
    expect(columns[2]).toEqual(columns[0])
    expect(columns[2]).toEqual(columns[1])
  }
})

test('Dark Pack notice is available on mobile, in About and in print', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/')
  const footer = page.locator('footer')
  const logo = footer.getByRole('img', { name: 'Dark Pack' })
  await expect(logo).toBeVisible()
  await expect(logo).toHaveJSProperty('naturalWidth', 192)
  await expect(footer).toContainText('Paradox Interactive AB')
  await footer.getByRole('button', { name: 'О проекте' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('link', { name: 'Dark Pack', exact: true })).toHaveAttribute(
    'href',
    /dark-pack-agreement$/,
  )
  await expect(dialog).toContainText('worldofdarkness.com')
  await dialog.getByRole('button', { name: 'Закрыть' }).click()
  await page.getByRole('button', { name: 'Создать персонажа' }).click()
  await page.emulateMedia({ media: 'print' })
  await expect(logo).toBeVisible()
  await expect(footer.getByRole('button')).toBeHidden()
})

test('Russian ability rows match the sheet and keep the original V20 ratings', async ({ page }) => {
  await create(page)
  const labels = [
    'Атлетика|Бдительность|Драка|Запугивание|Красноречие|Лидерство|Уличное чутьё|Хитрость|Шестое чувство|Эмпатия',
    'Вождение|Воровство|Выживание|Исполнение|Обр. с животными|Ремесло|Скрытность|Стрельба|Фехтование|Этикет',
    'Гум. науки|Ест. науки|Законы|Информатика|Медицина|Оккультизм|Политика|Расследование|Финансы|Электроника',
  ]
  await expect(page.locator('.traits:not(.attributes) .trait > span')).toHaveText(
    labels.flatMap((group) => group.split('|')),
  )
  for (const name of ['Шестое чувство 4', 'Воровство 2', 'Ест. науки 3']) {
    await page.getByRole('button', { name, exact: true }).click()
  }
  await page.getByLabel('Переключить на английский').click()
  for (const name of ['Awareness 4', 'Larceny 2', 'Science 3']) {
    await expect(page.getByRole('button', { name, exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  }
})

test('detail lists add and remove separate rows on mobile and print without controls', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await create(page)
  const names = ['Достоинства', 'Недостатки', 'Слабости', 'Ритуалы', 'Предметы', 'Контакты']
  for (const name of names) {
    const list = page.getByRole('group', { name, exact: true })
    const add = list.getByRole('button', { name: /Добавить/ })
    await add.click()
    await list.getByRole('textbox').fill('Первый')
    await add.click()
    await list.getByRole('textbox').last().fill('Второй')
    await list.getByRole('button', { name: /Удалить строку 1/ }).click()
    await expect(list.getByRole('textbox')).toHaveValue('Второй')
  }
  await expect(page.getByText('Сохранено')).toBeVisible()
  await page.reload()
  for (const name of names) {
    await expect(page.getByRole('textbox', { name: name + ' 1' })).toHaveValue('Второй')
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.notes li:visible')).toHaveCount(names.length)
  await expect(page.locator('.notes button:visible')).toHaveCount(0)
})

test('mobile portrait survives missing WebP encoder, reload, failed replacement and JSON import', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.addInitScript(() => {
    const encode = HTMLCanvasElement.prototype.toDataURL
    HTMLCanvasElement.prototype.toDataURL = function (type, quality) {
      return encode.call(this, type === 'image/webp' ? 'image/png' : type, quality)
    }
    Reflect.deleteProperty(window, 'createImageBitmap')
  })
  await create(page)
  const picker = page.locator('.photo input')
  const photo = page.locator('.photo img')
  await picker.setInputFiles('public/social/v20-ru.jpg')
  await expect(photo).toHaveAttribute('src', /^data:image\/jpeg;base64,/)
  await expect(photo).toHaveJSProperty('naturalWidth', 720)
  await expect(page.getByText('Сохранено')).toBeVisible()
  await page.reload()
  await expect(photo).toHaveJSProperty('naturalHeight', 720)
  await picker.setInputFiles({
    name: 'bad.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from('bad'),
  })
  await expect(page.getByRole('alert')).toContainText('Не удалось загрузить фото')
  await expect(photo).toHaveJSProperty('naturalWidth', 720)
  const download = page.waitForEvent('download')
  await page.getByLabel('Экспорт JSON').click()
  const file = await (await download).path()
  await page.getByRole('link', { name: 'Персонажи' }).click()
  await page.locator('.tools input[type=file]').setInputFiles(file)
  await expect(page.locator('article img[src^="data:image/jpeg"]')).toHaveCount(2)
})

test('portrait keeps WebP when supported', async ({ page }) => {
  await create(page)
  await page.locator('.photo input').setInputFiles('public/icon-512.png')
  await expect(page.locator('.photo img')).toHaveAttribute('src', /^data:image\/webp;base64,/)
  await expect(page.locator('.photo img')).toHaveJSProperty('naturalWidth', 720)
})

test('mobile name overlays the full-width portrait above two columns of profile fields', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await create(page)
  const rect = async (selector: string) =>
    page.locator(selector).evaluate((node) => node.getBoundingClientRect().toJSON())
  const photo = await rect('.photo')
  const name = await rect('.profile-name input')
  const player = await rect('.profile .fields > :nth-child(2)')
  const chronicle = await rect('.profile .fields > :nth-child(3)')
  expect(photo.height).toBeCloseTo(photo.width, 1)
  expect(photo.width).toBe((await rect('.profile')).width)
  expect(name.top).toBeGreaterThan(photo.top + photo.height / 2)
  expect(name.bottom).toBeLessThanOrEqual(photo.bottom)
  expect(player.top).toBeGreaterThan(photo.bottom)
  expect(player.top).toBe(chronicle.top)
  expect(player.right).toBeLessThan(chronicle.left)
  await page.setViewportSize({ width: 1280, height: 800 })
  expect((await rect('.profile-name input')).left).toBeGreaterThan((await rect('.photo')).right)
})

test('mobile Markdown editor, interactive tasks, folding, print and persistence', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await create(page)
  const editor = page.locator('.journal')
  const textarea = editor.getByRole('textbox', { name: 'Заметки' })
  await textarea.fill('Гавань')
  await textarea.selectText()
  await editor.getByRole('button', { name: 'Жирный' }).click()
  await expect(textarea).toHaveValue('**Гавань**')
  await editor.getByLabel('Ещё инструменты').click()
  await editor.getByLabel('Таблица').click()
  await expect(textarea).toHaveValue(/\| Имя \| Клан \|/)
  const source =
    '# Запись\nВстреча у старого причала после заката.\n## Планы\n- [ ] Забрать **ключ**\n# Итоги\n<img src="bad">\n\n| Первый | Второй | Третий | Четвёртый |\n|---|---|---|---|\n| А | Б | В | Г |'
  await textarea.fill(source)
  await editor.getByLabel('На весь экран').click()
  await expect(editor.getByRole('dialog')).toBeVisible()
  await editor.getByRole('button', { name: 'Просмотр' }).click()
  const line = editor.getByText('Встреча у старого причала после заката.')
  await expect(line).toBeVisible()
  expect((await line.boundingBox())!.width).toBeGreaterThan(200)
  await expect(editor.locator('img')).toHaveCount(0)
  const task = editor.getByRole('checkbox', { name: 'Забрать ключ' })
  await task.click()
  await expect(task).toBeChecked()
  await page.keyboard.press('Escape')
  await expect(editor.getByRole('dialog')).toBeHidden()
  await editor.getByRole('button', { name: 'Запись' }).click()
  await expect(task).toBeHidden()
  await expect(editor.getByRole('button', { name: 'Итоги' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.emulateMedia({ media: 'print' })
  await expect(task).toBeVisible()
  await expect(editor.getByRole('button', { name: 'Правка' })).toBeHidden()
  await page.emulateMedia({ media: 'screen' })
  await editor.getByRole('button', { name: 'Правка' }).click()
  await expect(textarea).toHaveValue(source.replace('[ ]', '[x]'))
  await expect(page.getByText('Сохранено')).toBeVisible()
  await page.reload()
  await expect(textarea).toHaveValue(source.replace('[ ]', '[x]'))
})
