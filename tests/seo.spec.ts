import { test, expect } from '@playwright/test'

test.describe('static pages', () => {
  test.use({ javaScriptEnabled: false })
  for (const lang of ['ru', 'en']) {
    test(
      lang + ' metadata, guide and language links work without JavaScript',
      async ({ page, request }) => {
        const path = lang === 'ru' ? '/' : '/en/'
        await page.goto(path)
        await expect(page.locator('html')).toHaveAttribute('lang', lang)
        await expect(page).toHaveTitle(lang === 'ru' ? /Лист персонажа/ : /Character Sheet/)
        await expect(page.locator('h1')).toContainText('V20')
        await expect(page.locator('.attribution')).toContainText('Paradox Interactive AB')
        await expect(page.locator('.attribution img')).toHaveJSProperty('naturalWidth', 192)
        const attribute = (selector: string, name = 'content') =>
          page.locator(selector).getAttribute(name)
        const manifestURL = (await attribute('link[rel=manifest]', 'href'))!
        const manifest = await (await request.get(new URL(manifestURL, page.url()).href)).json()
        expect(manifest).toMatchObject({
          lang,
          scope: './',
          start_url: lang === 'ru' ? './' : './en/',
        })
        const canonical = (await attribute('link[rel=canonical]', 'href'))!
        const base = (await attribute('link[hreflang=ru]', 'href'))!
        expect(canonical).toBe(new URL(path.slice(1), base).href)
        expect(await attribute('link[hreflang=en]', 'href')).toBe(base + 'en/')
        expect(await attribute('link[hreflang=x-default]', 'href')).toBe(base)
        expect(await attribute('meta[property="og:url"]')).toBe(canonical)
        const description = await attribute('meta[name=description]')
        expect(description).toContain('PDF')
        expect(await attribute('meta[property="og:description"]')).toBe(description)
        const image = await attribute('meta[property="og:image"]')
        expect(image).toBe(base + 'social/v20-' + lang + '.jpg')
        expect(await attribute('meta[name="twitter:image"]')).toBe(image)
        const card = await request.get('/social/v20-' + lang + '.jpg')
        expect(card.headers()['content-type']).toContain('image/jpeg')
        const schema = JSON.parse(
          (await page.locator('script[type="application/ld+json"]').textContent())!,
        )
        expect(schema).toMatchObject({
          '@type': 'WebApplication',
          url: canonical,
          inLanguage: lang,
          description,
          image,
        })
        const sitemap = await (await request.get('/sitemap.xml')).text()
        expect(sitemap.match(/<loc>.*?<\/loc>/g)).toEqual([
          '<loc>' + base + '</loc>',
          '<loc>' + base + 'en/</loc>',
        ])
        await page.locator('#guide summary').click()
        await expect(page.locator('#guide h2').last()).toBeVisible()
        await page.locator('a[hreflang]').click()
        await expect(page.locator('html')).toHaveAttribute('lang', lang === 'ru' ? 'en' : 'ru')
      },
    )
  }
})

test('English first visit caches both languages and preserves the sheet offline', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/en/')
  await expect(page.getByRole('heading', { name: 'My characters' })).toBeVisible()
  await expect
    .poll(() =>
      page
        .locator('article img')
        .first()
        .evaluate((image: HTMLImageElement) => image.naturalWidth),
    )
    .toBeGreaterThan(0)
  const worker = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope)
  expect(worker).toBe(new URL('/', page.url()).href)
  await page.locator('#guide summary').click()
  await expect(page.locator('#guide h2').last()).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  await context.setOffline(true)
  await page.getByRole('button', { name: 'Create character' }).click()
  await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Private character')
  const hash = new URL(page.url()).hash
  await page.getByRole('link', { name: 'Switch to Russian' }).click()
  await expect(page.getByRole('textbox', { name: 'Имя', exact: true })).toHaveValue(
    'Private character',
  )
  expect(new URL(page.url()).hash).toBe(hash)
  expect(await page.locator('head').innerHTML()).not.toContain('Private character')
  expect(await page.locator('head').innerHTML()).not.toContain(hash)
  await page.getByRole('link', { name: 'Переключить на английский' }).click()
  await expect(page.getByRole('textbox', { name: 'Name', exact: true })).toHaveValue(
    'Private character',
  )
  await page.getByRole('link', { name: 'Characters', exact: true }).click()
  await expect(page.locator('#guide')).toBeVisible()
  await expect(page.locator('article').first()).toContainText('Private character')
})
