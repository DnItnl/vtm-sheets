import type { HtmlTagDescriptor, Plugin } from 'vite'
import { copyrightNotice } from '../src/lib/copyright'

const site = new URL(process.env.SITE_URL || 'https://dnitnl.github.io/vtm-sheets/')
if (
  site.protocol !== 'https:' ||
  !site.href.endsWith('/') ||
  site.search ||
  site.hash ||
  site.username ||
  site.password ||
  site.pathname.includes('&')
) {
  throw new Error('SITE_URL must be an HTTPS directory URL with a trailing slash')
}

const pages = {
  ru: {
    url: site.href,
    locale: 'ru_RU',
    title: 'Лист персонажа VTM V20 онлайн — Vampire: The Masquerade',
    description:
      'Создайте бесплатный лист персонажа Vampire: The Masquerade V20 на русском. Отмечайте урон, силу воли и запас крови офлайн. Скачайте PDF или распечатайте лист на A4.',
    alt: 'Лист персонажа V20 на фоне готического города и красной луны',
  },
  en: {
    url: new URL('en/', site).href,
    locale: 'en_US',
    title: 'VTM V20 Character Sheet Online — Vampire: The Masquerade',
    description:
      'Create a free Vampire: The Masquerade V20 character sheet. Track damage, willpower and blood offline, back up your characters as JSON, and print or save a PDF.',
    alt: 'V20 character sheet against a Gothic skyline and a blood moon',
  },
}
const languages = ['ru', 'en'] as const
type Language = (typeof languages)[number]

function metadata(lang: Language): HtmlTagDescriptor[] {
  const { title, description, url, locale, alt } = pages[lang]
  const image = new URL('social/v20-' + lang + '.jpg', site).href
  const tags: HtmlTagDescriptor[] = [
    { tag: 'title', children: title },
    { tag: 'link', attrs: { rel: 'canonical', href: url } },
    {
      tag: 'link',
      attrs: {
        rel: 'manifest',
        href: lang === 'ru' ? './manifest.webmanifest' : '../manifest-en.webmanifest',
      },
    },
  ]
  for (const code of [...languages, 'x-default'] as const) {
    tags.push({
      tag: 'link',
      attrs: {
        rel: 'alternate',
        hreflang: code,
        href: pages[code === 'x-default' ? 'ru' : code].url,
      },
    })
  }
  const meta: Record<string, string> = {
    description,
    'og:type': 'website',
    'og:site_name': 'Masquerade V20',
    'og:title': title,
    'og:description': description,
    'og:url': url,
    'og:locale': locale,
    'og:locale:alternate': pages[lang === 'ru' ? 'en' : 'ru'].locale,
    'og:image': image,
    'og:image:type': 'image/jpeg',
    'og:image:width': '1200',
    'og:image:height': '630',
    'og:image:alt': alt,
    'twitter:card': 'summary_large_image',
    'twitter:title': title,
    'twitter:description': description,
    'twitter:image': image,
    'twitter:image:alt': alt,
  }
  for (const [name, value] of Object.entries({
    'google-site-verification': process.env.GOOGLE_SITE_VERIFICATION,
    'yandex-verification': process.env.YANDEX_VERIFICATION,
  })) {
    if (!value) continue
    if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error('Invalid verification code for ' + name)
    meta[name] = value
  }
  for (const [key, content] of Object.entries(meta)) {
    tags.push({
      tag: 'meta',
      attrs: { [key.startsWith('og:') ? 'property' : 'name']: key, content },
    })
  }
  tags.push({
    tag: 'script',
    attrs: { type: 'application/ld+json' },
    children: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: title,
      url,
      description,
      image,
      inLanguage: lang,
      applicationCategory: 'GameApplication',
      operatingSystem: 'Any',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    }).replaceAll('<', '\\u003c'),
  })
  return tags.map((tag) => ({ ...tag, injectTo: 'head' }))
}

export function sitePages(): Plugin {
  return {
    name: 'vtm-site-pages',
    transformIndexHtml(html, ctx) {
      const lang = ctx.filename.endsWith('/en/index.html') ? 'en' : 'ru'
      return { html: html.replace('<!-- copyright -->', copyrightNotice), tags: metadata(lang) }
    },
    generateBundle() {
      const entries = languages.map((lang) => '<url><loc>' + pages[lang].url + '</loc></url>')
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source:
          '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
          entries.join('\n') +
          '\n</urlset>\n',
      })
      for (const lang of languages) {
        this.emitFile({
          type: 'asset',
          fileName: lang === 'ru' ? 'manifest.webmanifest' : 'manifest-en.webmanifest',
          source: JSON.stringify({
            id: './',
            scope: './',
            start_url: lang === 'ru' ? './' : './en/',
            name: pages[lang].title,
            lang,
            short_name: 'Masquerade',
            display: 'standalone',
            background_color: '#0e0d10',
            theme_color: '#100e11',
            icons: [192, 512].map((size) => ({
              src: 'icon-' + size + '.png',
              sizes: size + 'x' + size,
              type: 'image/png',
            })),
          }),
        })
      }
    },
  }
}
