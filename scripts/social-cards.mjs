// Run from the project root with Node 24 and Playwright Chromium installed.
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { copyrightNotice } from '../src/lib/copyright.ts'

const data = (path, type) => 'data:' + type + ';base64,' + readFileSync(path, 'base64')
const font = (name, path, range) =>
  `@font-face{font-family:${name};src:url("${data('node_modules/' + path + '.woff2', 'font/woff2')}");unicode-range:${range}}`
const fonts = ['latin', 'cyrillic']
  .map((subset, i) => {
    const range = i ? 'U+0400-04FF' : 'U+0000-00FF,U+2000-206F'
    return (
      font(
        'Garamond',
        '@fontsource/cormorant-garamond/files/cormorant-garamond-' + subset + '-600-normal',
        range,
      ) + font('Inter', '@fontsource-variable/inter/files/inter-' + subset + '-wght-normal', range)
    )
  })
  .join('')
const browser = await chromium.launch({
  channel: 'chromium',
  executablePath: process.env.CHROMIUM_PATH,
})
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
  for (const lang of ['ru', 'en']) {
    const ru = lang === 'ru'
    await page.setContent(`<!doctype html><html lang="${lang}"><meta charset="utf-8">
      <style>
        ${fonts}
        body { background: #120d0f url("${data('scripts/moon.webp', 'image/webp')}") center/cover no-repeat; margin:0; height:630px; color:#fff6ea; font-family:Inter; }
        main { position:absolute; inset:70px auto auto 68px; }
        header {display:flex; align-items:center; gap:20px; color:#efd0a5; font-size:20px; letter-spacing:3px;}
        b { font: 25px Inter; border:1px solid #ce9b6e; padding:6px 11px; letter-spacing:1px; }
        h1 { font: 113px/.89 Garamond; letter-spacing:-3px; margin:41px 0; }
        aside { font-size:24px; color:#f2dcc7; letter-spacing:.3px; }
        i {display:inline-block;width:8px;height:8px;background:#eb3f42;transform:rotate(45deg);margin:0 16px 4px;}
        footer {position:absolute;bottom:27px;left:64px;display:flex;align-items:center;gap:15px;color:#e3d8ce;width:740px;font-size:12px;line-height:1.45;}
        strong {display:block;font-size:14px;margin-bottom:2px;}
      </style>
      <main>
        <header><b>V20</b> VAMPIRE THE MASQUERADE</header>
        <h1>${ru ? 'Лист<br>персонажа' : 'Character<br>sheet'}</h1>
        <aside>${ru ? 'Онлайн<i></i>Офлайн<i></i>Печать и PDF' : 'Online<i></i>Offline<i></i>Print and PDF'}</aside>
      </main>
      <footer><img width="68" src="${data('src/lib/dark-pack.png', 'image/png')}"><div>
        <strong>${ru ? 'Неофициальный фанатский проект World of Darkness' : 'Unofficial World of Darkness fan project'}</strong>
        ${copyrightNotice}
      </div></footer></html>`)
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: 'public/social/v20-' + lang + '.jpg', quality: 91 })
  }
} finally {
  await browser.close()
}
