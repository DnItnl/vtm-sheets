# Поиск и превью ссылок

[Обзор](../README.md) · [Сборка и развёртывание](maintenance.md)

Сайт публикует [русскую](https://dnitnl.github.io/vtm-sheets/) и [английскую](https://dnitnl.github.io/vtm-sheets/en/) страницы. [Карта сайта](https://dnitnl.github.io/vtm-sheets/sitemap.xml) содержит только два публичных URL. На обеих страницах есть собственный canonical и взаимные ссылки hreflang. Русский адрес служит вариантом по умолчанию.

## Подключение Google Search Console

1. В [Search Console](https://search.google.com/search-console/) выберите «Добавить ресурс», затем [ресурс с префиксом в URL](https://support.google.com/webmasters/answer/34592?hl=ru). Введите `https://dnitnl.github.io/vtm-sheets/` со слешем в конце. Этот префикс включает и английскую страницу.
2. Выберите [подтверждение через HTML-тег](https://support.google.com/webmasters/answer/9008080?hl=ru). Из предложенного метатега скопируйте только значение атрибута `content`, без кавычек.
3. В [переменных GitHub Actions](https://github.com/DnItnl/vtm-sheets/settings/variables/actions) нажмите **New repository variable**. Назовите переменную `GOOGLE_SITE_VERIFICATION`, вставьте значение и сохраните. Оно будет публичным в исходном HTML.
4. При изменении только переменных запустите [V20 Pages](https://github.com/DnItnl/vtm-sheets/actions/workflows/pages.yml) через **Run workflow** для `main`. После успешного `deploy` проверьте тег в исходном коде страницы и нажмите «Подтвердить» в Search Console. Оставьте переменную для повторных проверок.
5. В [отчёте о файлах Sitemap](https://support.google.com/webmasters/answer/7451001?hl=ru) укажите `sitemap.xml` после префикса. Проверьте оба URL через инструмент проверки страниц. Отправка карты не гарантирует сроки индексации.

## Подключение Яндекс Вебмастера

1. Откройте [Яндекс Вебмастер](https://webmaster.yandex.ru/) и добавьте сайт. Сверьте адрес, который сервис предлагает [подтвердить](https://yandex.ru/support/webmaster/ru/service/rights).
2. Если проверяется страница в корне приложения, выберите метатег и сохраните значение `content` как `YANDEX_VERIFICATION` в тех же переменных Actions. Повторите шаг 4 для Яндекса. Оба тега можно опубликовать за один запуск.
3. Если проверяется корень хоста `https://dnitnl.github.io/`, тег в подкаталоге `/vtm-sheets/` не подтвердит этот адрес. Нужен доступ к корневому сайту GitHub Pages, например через отдельный репозиторий `DnItnl.github.io`, либо свой домен с подтверждением через DNS. Этот проект не меняет другие сайты владельца.
4. После подтверждения отправьте полный URL карты в [раздел файлов Sitemap](https://yandex.ru/support/webmaster/ru/indexing-options/sitemap).

[robots.txt применяется от корня хоста](https://developers.google.com/search/docs/crawling-indexing/robots/robots_txt). Файл внутри подкаталога приложения для этого не подходит. При управлении корневым сайтом можно дополнить его существующий robots.txt строкой `Sitemap: https://dnitnl.github.io/vtm-sheets/sitemap.xml`.

## Что меняется при сборке

- [scripts/site.ts](../scripts/site.ts) формирует title, description, [локализованные ссылки](https://developers.google.com/search/docs/specialty/international/localized-versions), [Open Graph](https://ogp.me/), Twitter Cards, JSON-LD WebApplication, манифесты и XML. Для DnItnl/vtm-sheets в pages.yml указан публичный код Google. Переменная GOOGLE_SITE_VERIFICATION имеет приоритет. Для полного удаления тега уберите и переменную, и резервный код из workflow.
- В [index.html](../index.html) и [en/index.html](../en/index.html) редактируются введение и справка. Сохраняйте `lang`, идентификаторы `app` и `guide`. Проверьте обе страницы с JavaScript и без него.
- Для смены адреса задайте `SITE_URL` в Actions с протоколом HTTPS и завершающим слешем. Это меняет абсолютные ссылки в сборке. Домен и DNS настраиваются отдельно. Перед сменой хоста сохраните резервную копию JSON, поскольку другой домен получает отдельную IndexedDB.
- Карточки [RU](../public/social/v20-ru.jpg) и [EN](../public/social/v20-en.jpg) размером 1200 × 630 собираются из [шаблона](../scripts/social-cards.mjs), фона, локальных шрифтов и логотипа. После установки Chromium выполните `npm run social`, проверьте обе картинки и зафиксируйте JPEG вместе с изменениями. Обычная сборка использует готовые файлы. Превью в мессенджерах может оставаться в их кеше.
- Оба языка работают в одной области service worker. Веб-приложение читает язык из HTML, передаёт UUID только во фрагменте ссылки и восстанавливает черновик при переходе. Для передачи персонажа другому человеку используйте экспорт JSON. Данные из IndexedDB не участвуют в генерации метатегов, карты сайта и карточек.
- После изменения шаблонов выполните `npm run check`, `npm run build` и `npm run e2e`. В `dist/` проверьте обе страницы, `sitemap.xml`, два манифеста и файлы в `social/`.
