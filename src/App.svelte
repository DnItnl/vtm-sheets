<script lang="ts">
  import { agreement, copyrightNotice, darkPackLogo } from './lib/darkPack'
  import { onMount } from 'svelte'
  import {
    Download,
    Upload,
    Plus,
    Sun,
    Moon,
    Globe,
    Info,
    X,
    Search,
    Ellipsis,
    Copy,
    Trash2,
    ArrowRight,
    Clock3,
    ChevronDown,
    ArrowDownWideNarrow,
    LayoutGrid,
    List,
    FileDown,
    Check,
  } from '@lucide/svelte'
  import { createCharacter, type CharacterRecord } from './lib/rules/v20'
  import { repository, recover, download } from './lib/storage'
  import {
    clans,
    localize,
    t,
    settings,
    title,
    portrait,
    siteRoot,
    language,
  } from './lib/state/locale.svelte'
  import Sheet from './lib/sheets/v20/Sheet.svelte'

  let { guide }: { guide: HTMLDetailsElement } = $props()
  let records = $state<CharacterRecord[]>([])
  let active = $state<CharacterRecord>()
  let ready = $state(false)
  let error = $state(false)
  let invalid = $state(false)
  let count = $state<number>()
  let file = $state<HTMLInputElement>()!
  let about: HTMLDialogElement
  let menu = $state('')
  let query = $state('')
  let clan = $state('')
  let sort = $state('date')
  let list = $state(localStorage.getItem('view') === 'list')
  let backupDue = $state(false)
  let filtered = $derived(
    records
      .filter(
        (r) =>
          (!clan || r.data.clan === clan) &&
          title(r.name).toLowerCase().includes(query.toLowerCase().trim()),
      )
      .sort((a, b) =>
        sort === 'name'
          ? title(a.name).localeCompare(title(b.name), language)
          : b.updatedAt - a.updatedAt,
      ),
  )
  let options = $derived(
    [...new Set(records.map((r) => r.data.clan).filter(Boolean))].sort((a, b) =>
      localize(clans, a).localeCompare(localize(clans, b), language),
    ),
  )
  let date = $derived(
    new Intl.DateTimeFormat(language, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
  )
  $effect(() => {
    document.documentElement.classList.toggle('light', settings.light)
    localStorage.setItem('theme', settings.light ? 'light' : 'dark')
    localStorage.setItem('view', list ? 'list' : 'grid')
  })
  function route() {
    menu = ''
    active = records.find((r) => r.id === location.hash.slice(1))
    if (!options.includes(clan)) clan = ''
    window.scrollTo(0, 0)
  }
  function reset() {
    query = ''
    clan = ''
  }
  onMount(async () => {
    try {
      await recover()
      records = await repository.list()
      if (!localStorage.getItem('backup')) localStorage.setItem('backup', String(Date.now()))
      backupDue = Date.now() - Number(localStorage.getItem('backup')) >= 604800000
      route()
      ready = true
    } catch {
      error = true
    }
  })
  async function add(source?: CharacterRecord) {
    menu = ''
    const record = createCharacter(source ? title(source.name) + t(' — копия', ' — copy') : '')
    if (source) record.data = $state.snapshot(source.data)
    try {
      await repository.save(record)
      records.unshift(record)
      reset()
      sort = 'date'
      if (!source) location.hash = record.id
    } catch {
      error = true
    }
  }
  async function remove(record: CharacterRecord) {
    menu = ''
    if (!confirm(t('Удалить лист', 'Delete character') + ' «' + title(record.name) + '»?')) return
    try {
      await repository.delete(record.id)
      records = records.filter((r) => r.id !== record.id)
      if (!options.includes(clan)) clan = ''
    } catch {
      error = true
    }
  }
  async function restore() {
    const source = file.files?.[0]
    if (!source) return
    file.value = ''
    invalid = false
    count = undefined
    try {
      count = await repository.importAll(JSON.parse(await source.text()))
      records = await repository.list()
      reset()
    } catch (e) {
      if (e instanceof SyntaxError || (e instanceof Error && e.name === 'ZodError')) invalid = true
      else error = true
    }
  }
  async function backup() {
    try {
      download(
        await repository.exportAll(),
        'masquerade-v20-' + new Date().toISOString().slice(0, 10),
      )
      localStorage.setItem('backup', String(Date.now()))
      backupDue = false
    } catch {
      error = true
    }
  }
  function dismiss(event: MouseEvent) {
    if (!(event.target as Element).closest('.actions')) menu = ''
  }
</script>

<svelte:window
  onhashchange={route}
  onclick={dismiss}
  onkeydown={(event) => {
    if (event.key === 'Escape') menu = ''
  }}
/>
<header>
  <div class="wrap">
    <a class="brand" href="#archive"
      ><img src={siteRoot + 'mark.svg'} alt="" /><span>Vampire<small>The Masquerade</small></span><b
        >V20</b
      ></a
    >
    <nav>
      {#if !active && ready}<button
          class="backup"
          aria-label={t('Резервная копия', 'Back up all')}
          onclick={backup}><Download /><span>{t('Резервная копия', 'Back up all')}</span></button
        ><i></i>{/if}
      <a
        aria-label={t('Переключить на английский', 'Switch to Russian')}
        hreflang={t('en', 'ru')}
        href={t('./en/', '../') + (active ? '#' + active.id : '')}
        ><Globe />{language.toUpperCase()}</a
      >
      <button
        aria-label={t('Сменить тему', 'Change theme')}
        onclick={() => (settings.light = !settings.light)}
        >{#if settings.light}<Moon />{:else}<Sun />{/if}</button
      >
      <button class="info" aria-label={t('О проекте', 'About')} onclick={() => about.showModal()}
        ><Info /></button
      >
    </nav>
  </div>
</header>
{#snippet attribution()}
  <div class="attribution">
    <a href={agreement} target="_blank" rel="noopener noreferrer">
      <img src={darkPackLogo} width="58" height="58" alt="Dark Pack" />
    </a>
    <div>
      <strong
        >{t(
          'Неофициальный фанатский проект World of Darkness.',
          'Unofficial World of Darkness fan project.',
        )}</strong
      >
      <div lang="en">{copyrightNotice}</div>
    </div>
  </div>
{/snippet}
<dialog bind:this={about}>
  <button aria-label={t('Закрыть', 'Close')} onclick={() => about.close()}><X /></button>
  <h2>{t('О проекте', 'About')}</h2>
  <p>
    {t(
      'Листы V20 хранятся в этом браузере. Для переноса на другое устройство сохраните резервную копию и импортируйте её там.',
      'V20 sheets are stored in this browser. To move them to another device, save a backup and import it there.',
    )}
  </p>
  <p>
    {t(
      'Авторы не связаны с Paradox Interactive или White Wolf.',
      'The authors are unaffiliated with Paradox Interactive or White Wolf.',
    )}
  </p>
  <p>
    <a href={agreement} target="_blank" rel="noopener noreferrer"
      >{t('Условия Dark Pack', 'Dark Pack Agreement')}</a
    >
  </p>
  {@render attribution()}
</dialog>
{#if error}<p class="wrap notice" role="alert">
    {t(
      'Ошибка хранилища. Проверьте свободное место и доступ к данным сайта.',
      'Storage error. Check available space and site data permissions.',
    )}
  </p>{/if}
{#if active}
  {#key active.id}<Sheet character={active} />{/key}
{:else if ready}
  <main>
    <div class="hero">
      <div class="wrap">
        <h1>{t('Мои персонажи', 'My characters')}</h1>
        <p>
          {t(
            'Листы персонажей Vampire: The Masquerade V20',
            'Vampire: The Masquerade V20 character sheets',
          )}
        </p>
        <div class="tools">
          <button class="primary" onclick={() => add()}
            ><Plus />{t('Создать персонажа', 'Create character')}</button
          >
          <button class="outline" onclick={() => file.click()}
            ><Upload />{t('Импорт', 'Import')}</button
          >
          <input
            hidden
            type="file"
            accept=".json,application/json"
            bind:this={file}
            onchange={restore}
          />
        </div>
      </div>
    </div>
    <div class="wrap archive">
      {#if invalid || count !== undefined || backupDue}
        <div class="notice" role="status">
          {#if invalid}{t(
              'Ошибка импорта. Выберите корректный JSON с листом V20 или резервной копией.',
              'Invalid file. Select a V20 sheet or backup in JSON format.',
            )}
          {:else if count !== undefined}<Check />{t('Импортировано листов', 'Sheets imported')} · {count}
          {:else}{t(
              'Пора сохранить резервную копию персонажей.',
              'Time to back up your characters.',
            )}<button onclick={backup}><Download />{t('Скачать', 'Download')}</button>{/if}
          <button
            aria-label={t('Закрыть', 'Close')}
            onclick={() => {
              count = undefined
              invalid = false
              backupDue = false
            }}><X /></button
          >
        </div>
      {/if}
      <div class="filters">
        <div class="search">
          <Search /><input
            type="search"
            aria-label={t('Поиск по имени', 'Search by name')}
            placeholder={t('Поиск по имени…', 'Search by name…')}
            bind:value={query}
          />
        </div>
        <div class="select">
          <select aria-label={t('Клан', 'Clan')} bind:value={clan}>
            <option value="">{t('Все кланы', 'All clans')}</option>
            {#each options as key (key)}<option value={key}>{localize(clans, key)}</option>{/each}
          </select><ChevronDown />
        </div>
        <div class="select order">
          <ArrowDownWideNarrow />
          <select aria-label={t('Сортировка', 'Sort')} bind:value={sort}>
            <option value="date">{t('Сначала новые', 'Newest first')}</option>
            <option value="name">{t('По имени', 'By name')}</option>
          </select><ChevronDown />
        </div>
        <div class="views">
          <button
            aria-pressed={!list}
            aria-label={t('Сетка', 'Grid')}
            onclick={() => (list = false)}><LayoutGrid /></button
          >
          <button aria-pressed={list} aria-label={t('Список', 'List')} onclick={() => (list = true)}
            ><List /></button
          >
        </div>
      </div>
      <div class="cards" class:list data-nosnippet>
        {#each filtered as record, i (record.id)}
          <article>
            <a href={'#' + record.id}>
              <img
                src={portrait(record.data.portrait)}
                alt=""
                loading={i < 3 ? 'eager' : 'lazy'}
                decoding="async"
              />
              <b class="edition">V20</b>
              <div class="summary">
                <h2>{title(record.name)}</h2>
                <div class="meta">
                  <span>{localize(clans, record.data.clan) || t('Без клана', 'No clan')}</span><i
                    class="diamond"
                  ></i>{t('Поколение', 'Generation')}
                  {record.data.generation}
                </div>
              </div>
              <div class="stamp"><Clock3 />{date.format(record.updatedAt)}<ArrowRight /></div>
            </a>
            <div class="actions">
              <button
                class="more"
                aria-label={t('Действия', 'Actions') + ' ' + title(record.name)}
                aria-expanded={menu === record.id}
                onclick={() => (menu = menu === record.id ? '' : record.id)}><Ellipsis /></button
              >
              {#if menu === record.id}
                <div class="menu">
                  <button onclick={() => add(record)}
                    ><Copy />{t('Дублировать', 'Duplicate')}</button
                  >
                  <button
                    onclick={() => {
                      download(record, title(record.name) + '-v20')
                      menu = ''
                    }}><FileDown />{t('Экспорт JSON', 'Export JSON')}</button
                  >
                  <button onclick={() => remove(record)}><Trash2 />{t('Удалить', 'Delete')}</button>
                </div>
              {/if}
            </div>
          </article>
        {:else}
          <div class="empty">
            <h2>
              {records.length
                ? t('Ничего не найдено', 'No matches')
                : t('Персонажей пока нет', 'No characters yet')}
            </h2>
            {#if records.length}<button class="outline" onclick={reset}
                >{t('Сбросить фильтры', 'Clear filters')}</button
              >{/if}
          </div>
        {/each}
      </div>
      <div {@attach (node) => node.append(guide)}></div>
    </div>
  </main>
{/if}
<footer class="wrap">
  <span></span><i class="diamond"></i><span></span><button onclick={() => about.showModal()}
    >{t('О проекте', 'About')}</button
  >
  {@render attribution()}
</footer>
