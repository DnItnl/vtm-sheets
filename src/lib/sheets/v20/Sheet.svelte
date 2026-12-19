<script lang="ts">
  import { untrack } from 'svelte'
  import { ArrowLeft, Camera, Check, Download, Eye, Printer, X } from '@lucide/svelte'
  import { changeGeneration, limits, type CharacterRecord } from '../../rules/v20'
  import { clans, paths, portrait, t, title } from '../../state/locale.svelte'
  import { download } from '../../storage'
  import { autosave } from '../../state/autosave.svelte'
  import { profileFields, noteFields } from './labels'
  import Section from '../../components/Section.svelte'
  import Choice from '../../components/Choice.svelte'
  import DotRating from '../../components/DotRating.svelte'
  import DamageTrack from '../../components/DamageTrack.svelte'
  import TextList from '../../components/TextList.svelte'
  import Traits from './Traits.svelte'
  import Advantages from './Advantages.svelte'
  let { character }: { character: CharacterRecord } = $props()
  const data = $derived(character.data)
  const max = $derived(limits(data.generation))
  let picture: HTMLInputElement
  let photoError = $state(false)
  async function upload(file?: File) {
    if (!file) return
    const target = data
    try {
      const bitmap = await createImageBitmap(file)
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 720
      const side = Math.min(bitmap.width, bitmap.height)
      canvas
        .getContext('2d')!
        .drawImage(
          bitmap,
          (bitmap.width - side) / 2,
          (bitmap.height - side) / 2,
          side,
          side,
          0,
          0,
          720,
          720,
        )
      bitmap.close()
      const url = canvas.toDataURL('image/webp', 0.85)
      if (!url.startsWith('data:image/webp')) throw Error()
      target.portrait = url
      photoError = false
    } catch {
      photoError = true
    }
    picture.value = ''
  }

  const saving = untrack(() => autosave(character))

  let previewError = $state('')
  async function preview() {
    previewError = ''
    const tab = window.open('', '_blank')
    if (!tab) {
      previewError = t(
        'Разрешите открытие новых вкладок для просмотра PDF.',
        'Allow pop-ups to preview the PDF.',
      )
      return
    }
    tab.opener = null
    tab.document.title = title(character.name) + ' · V20'
    tab.document.body.textContent = t('Подготовка PDF…', 'Preparing PDF…')
    const snapshot = $state.snapshot(character)
    try {
      const { characterPdf } = await import('./pdf')
      const blob = await characterPdf(snapshot)
      if (tab.closed) return
      const url = URL.createObjectURL(blob)
      tab.location.replace(url)
      const cleanup = window.setInterval(() => {
        if (tab.closed) {
          URL.revokeObjectURL(url)
          window.clearInterval(cleanup)
        }
      }, 2000)
    } catch {
      tab.close()
      previewError = t(
        'Не удалось создать PDF. Попробуйте ещё раз.',
        'Could not create the PDF. Try again.',
      )
    }
  }

  function setWillpower(value: number) {
    data.willpower = value
    data.currentWill = Math.min(data.currentWill, value)
  }

  function xp(key: 'spent' | 'xp', n: number) {
    data[key] = Math.max(0, Math.min(999999, Math.floor(n) || 0))
    data.spent = Math.min(data.xp, data.spent)
  }
</script>

<svelte:window onpagehide={saving.flush} />
<svelte:document
  onvisibilitychange={() => {
    if (document.hidden) void saving.flush()
  }}
/>
<main class="sheet wrap">
  <div class="bar">
    <a href="#archive"><ArrowLeft />{t('Персонажи', 'Characters')}</a>
    <small role="status">
      {#if saving.status === 'failed'}<button onclick={saving.flush}
          >{t('Ошибка сохранения. Повторить', 'Save failed. Retry')}</button
        >
      {:else if saving.status === 'pending'}{t('Сохранение…', 'Saving…')}
      {:else}<Check />{t('Сохранено', 'Saved')}{/if}
    </small>
    <button
      class="primary preview"
      onclick={preview}
      title={t('Открыть PDF в новой вкладке', 'Open PDF in a new tab')}
    >
      <Eye />{t('Превью', 'Preview')}
    </button>
    <button
      class="outline"
      aria-label={t('Экспорт JSON', 'Export JSON')}
      onclick={() => download(character, title(character.name) + '-v20')}
      ><Download /><span>JSON</span></button
    >
    <button class="outline" aria-label={t('Печать', 'Print')} onclick={() => window.print()}
      ><Printer /><span>{t('Печать', 'Print')}</span></button
    >
  </div>
  {#if previewError}<p role="alert" class="notice">{previewError}</p>{/if}
  <h1 class="paper">Vampire: The Masquerade · V20</h1>
  <Section name={t('Персонаж', 'Character') + ' · V20'}>
    <div class="profile">
      <div class="photo">
        <img src={portrait(data.portrait)} alt="" />
        <input
          hidden
          type="file"
          accept="image/*"
          bind:this={picture}
          onchange={() => upload(picture.files?.[0])}
        />
        <button
          aria-label={t('Загрузить портрет', 'Upload portrait')}
          onclick={() => picture.click()}><Camera /></button
        >
        {#if data.portrait}<button
            aria-label={t('Удалить портрет', 'Remove portrait')}
            onclick={() => (data.portrait = '')}><X /></button
          >{/if}
      </div>
      {#if photoError}<p role="alert">
          {t('Не удалось прочитать фото', 'Could not read image')}
        </p>{/if}
      <div class="grid fields">
        <label
          >{t('Имя', 'Name')}<input
            bind:value={character.name}
            placeholder={t('Без имени', 'Unnamed')}
          /><span class="paper">{character.name}</span></label
        >
        {#each profileFields() as [key, label, dict] (key)}
          {#if dict}
            <div class="field">{label}<Choice {label} {dict} bind:value={data[key]} /></div>
          {:else}
            <label
              >{label}<input bind:value={data[key]} /><span class="paper">{data[key]}</span></label
            >
          {/if}
        {/each}
        <div class="field">
          {t('Клан', 'Clan')}<Choice
            label={t('Клан', 'Clan')}
            dict={clans}
            bind:value={data.clan}
          />
        </div>
        <label
          >{t('Поколение', 'Generation')}
          <select
            value={data.generation}
            onchange={(e) => changeGeneration(data, Number(e.currentTarget.value))}
          >
            {#each Array(12) as _, i (i)}<option value={i + 4}>{i + 4}</option>{/each}
          </select><span class="paper">{data.generation}</span></label
        >
        <label
          >{t('Сир', 'Sire')}<input bind:value={data.sire} /><span class="paper">{data.sire}</span
          ></label
        >
      </div>
    </div>
  </Section>
  <Section name={t('Состояние', 'Status')}>
    <div class="grid tracks">
      <div class="resources">
        <div class="humanity">
          <h3>
            {data.path ? t('Путь', 'Path') : t('Человечность', 'Humanity')}
            <span>· {data.humanity}</span>
          </h3>
          <DotRating
            label={t('Человечность / Путь', 'Humanity / Path')}
            bind:value={data.humanity}
            max={10}
          />
        </div>
        <div class="path-field">
          <Choice
            label={t('Путь', 'Path')}
            dict={paths}
            empty={t('Человечность', 'Humanity')}
            bind:value={data.path}
          />
        </div>
        <div class="blood">
          <h3>{t('Запас крови', 'Blood pool')} <span>· {data.blood} / {max.pool}</span></h3>
          <DotRating square label={t('Кровь', 'Blood')} bind:value={data.blood} max={max.pool} />
        </div>
      </div>
      <div class="will">
        <h3>{t('Сила воли', 'Willpower')} <span>· {data.willpower} / {data.currentWill}</span></h3>
        <small>{t('Постоянная / Временная', 'Permanent / Temporary')}</small>
        <DotRating
          label={t('Постоянная воля', 'Permanent willpower')}
          max={10}
          bind:value={() => data.willpower, setWillpower}
        />
        <DotRating
          square
          label={t('Временная воля', 'Temporary willpower')}
          max={10}
          cap={data.willpower}
          bind:value={data.currentWill}
        />
      </div>
      <div class="health">
        <DamageTrack bind:health={data.health} />
      </div>
    </div>
  </Section>
  <Section name={t('Атрибуты', 'Attributes')}
    ><Traits attributes bind:values={data.attributes} max={max.trait} /></Section
  >
  <Section name={t('Способности', 'Abilities')}
    ><Traits bind:values={data.abilities} max={max.trait} /></Section
  >
  <Section name={t('Преимущества', 'Advantages')}
    ><Advantages bind:data={character.data} max={max.trait} /></Section
  >
  <Section name={t('Опыт', 'Experience')}>
    <div class="grid fields">
      {#each ['xp', 'spent'] as field (field)}
        {@const key = field === 'xp' ? 'xp' : 'spent'}
        <label
          >{key === 'xp' ? t('Всего', 'Total') : t('Потрачено', 'Spent')}
          <input
            type="number"
            min="0"
            max={key === 'spent' ? data.xp : 999999}
            value={data[key]}
            oninput={(e) => xp(key, e.currentTarget.valueAsNumber)}
            onchange={(e) => (e.currentTarget.value = String(data[key]))}
          />
          <span class="paper">{data[key]}</span></label
        >
      {/each}
      <div class="field">{t('Осталось', 'Remaining')}<strong>{data.xp - data.spent}</strong></div>
    </div>
  </Section>
  <h2 class="paper continuation">{title(character.name)} · V20</h2>
  <Section name={t('Дополнительно', 'Details')}>
    <div class="notes">
      {#each noteFields() as [key, label] (key)}
        {#if key === 'notes'}
          <label
            >{label}<textarea rows="6" bind:value={data.notes}></textarea><span class="paper"
              >{data.notes}</span
            ></label
          >
        {:else}
          <TextList {label} bind:value={data[key]} />
        {/if}
      {/each}
    </div>
  </Section>
</main>
