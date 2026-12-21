<script lang="ts">
  import { flushSync, tick } from 'svelte'
  import { MediaQuery } from 'svelte/reactivity'
  import {
    Bold,
    Italic,
    Heading2,
    List,
    ListChecks,
    Quote,
    Link,
    Table,
    Minus,
    Maximize2,
    Minimize2,
    Ellipsis,
    ListOrdered,
    Code,
    Strikethrough,
  } from '@lucide/svelte'
  import { t } from '../state/locale.svelte'
  import NotesView from './NotesView.svelte'

  let { value = $bindable(), label }: { value: string; label: string } = $props()
  let reading = $state(false)
  let expanded = $state(false)
  let more = $state(false)
  const printMedia = new MediaQuery('print')
  let printing = $state(false)
  let modal: HTMLDialogElement
  let input = $state<HTMLTextAreaElement>()
  let selection = [0, 0]

  const tools = [
    { name: t('Заголовок', 'Heading'), icon: Heading2, prefix: '## ' },
    { name: t('Жирный', 'Bold'), icon: Bold, wrap: '**' },
    { name: t('Курсив', 'Italic'), icon: Italic, wrap: '*' },
    { name: t('Список', 'Bullet list'), icon: List, prefix: '- ' },
    { name: t('Задачи', 'Tasks'), icon: ListChecks, prefix: '- [ ] ' },
    { name: t('Цитата', 'Quote'), icon: Quote, prefix: '> ' },
    { name: t('Ссылка', 'Link'), icon: Link, wrap: '[' },
    {
      name: t('Таблица', 'Table'),
      icon: Table,
      block: t(
        '| Имя | Клан |\\n| --- | --- |\\n|  |  |',
        '| Name | Clan |\\n| --- | --- |\\n|  |  |',
      ),
    },
    { name: t('Нумерация', 'Numbered list'), icon: ListOrdered, prefix: '1. ' },
    { name: t('Разделитель', 'Divider'), icon: Minus, block: '---' },
    { name: t('Код', 'Code'), icon: Code, wrap: '`' },
    { name: t('Зачёркнутый', 'Strikethrough'), icon: Strikethrough, wrap: '~~' },
  ]

  function format(tool: (typeof tools)[number]) {
    if (!input) return
    const text = input.value
    let start = input.selectionStart
    const end = input.selectionEnd
    const selected = text.slice(start, end)
    let insert: string
    let cursor: number
    let length = 0
    if (tool.prefix) {
      start = start === 0 ? 0 : text.lastIndexOf('\n', start - 1) + 1
      const lines = text.slice(start, end).split('\n')
      insert = lines
        .map((line, i) => (tool.prefix === '1. ' ? i + 1 + '. ' : tool.prefix) + line)
        .join('\n')
      cursor = start + insert.length
    } else if (tool.block) {
      start = end
      insert = (start ? '\n\n' : '') + tool.block + '\n\n'
      cursor = start + insert.length
    } else {
      const wrap = tool.wrap!
      const content = selected || t('Текст', 'Text')
      insert = wrap + content + (wrap === '[' ? '](https://)' : wrap)
      cursor = start + wrap.length
      length = content.length
      if (wrap === '[' && selected) {
        cursor += content.length + 2
        length = 8
      }
    }
    input.focus()
    input.setRangeText(insert, start, end, 'end')
    input.setSelectionRange(cursor, cursor + length)
    value = input.value
  }

  function shortcut(event: KeyboardEvent) {
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return
    const tool = { KeyB: tools[1], KeyI: tools[2], KeyK: tools[6] }[event.code]
    if (tool) {
      event.preventDefault()
      format(tool)
    }
  }

  async function setReading(next: boolean) {
    if (next === reading) return
    if (input) selection = [input.selectionStart, input.selectionEnd]
    reading = next
    await tick()
    input?.setSelectionRange(selection[0], selection[1])
  }

  async function fullscreen(open: boolean) {
    if (input) selection = [input.selectionStart, input.selectionEnd]
    expanded = open
    if (!open) modal.close()
    await tick()
    if (open) modal.showModal()
    if (input) {
      input.focus()
      input.setSelectionRange(selection[0], selection[1])
    }
  }
</script>

<!-- Build the print copy synchronously before the browser snapshots the page. -->
<svelte:window
  onbeforeprint={() =>
    flushSync(() => {
      printing = true
    })}
  onafterprint={() => (printing = false)}
/>

{#snippet panel()}
  <div class="editor">
    <div class="top">
      <h3>{label}</h3>
      <div class="modes">
        <button type="button" aria-pressed={!reading} onclick={() => setReading(false)}
          >{t('Правка', 'Edit')}</button
        >
        <button type="button" aria-pressed={reading} onclick={() => setReading(true)}
          >{t('Просмотр', 'View')}</button
        >
      </div>
      <button
        type="button"
        aria-label={expanded
          ? t('Свернуть редактор', 'Exit full screen')
          : t('На весь экран', 'Full screen')}
        onclick={() => fullscreen(!expanded)}
      >
        {#if expanded}<Minimize2 />{:else}<Maximize2 />{/if}
      </button>
    </div>
    {#if reading}
      <div class="view"><NotesView bind:value /></div>
    {:else}
      <div class={['tools-row', { more }]}>
        {#each tools as tool (tool.name)}
          <button
            type="button"
            title={tool.name}
            aria-label={tool.name}
            onmousedown={(e) => e.preventDefault()}
            onclick={() => format(tool)}
          >
            <tool.icon />
          </button>
        {/each}
        <button
          type="button"
          class="extra"
          aria-label={t('Ещё инструменты', 'More tools')}
          aria-expanded={more}
          onclick={() => (more = !more)}><Ellipsis /></button
        >
      </div>
      <textarea
        aria-label={label}
        rows="8"
        bind:this={input}
        bind:value
        onkeydown={shortcut}
        placeholder={t('Пишите здесь или используйте Markdown…', 'Write here or use Markdown…')}
      ></textarea>
    {/if}
  </div>
{/snippet}

<div class="journal">
  {#if !expanded}{@render panel()}{/if}
  {#if (printing || printMedia.current) && (expanded || !reading)}
    <div class="print-notes">
      <h3>{label}</h3>
      <NotesView bind:value />
    </div>
  {/if}
  <dialog
    bind:this={modal}
    aria-label={t('Редактор заметок', 'Notes editor')}
    oncancel={(e) => {
      e.preventDefault()
      void fullscreen(false)
    }}
  >
    {#if expanded}{@render panel()}{/if}
  </dialog>
</div>

<style>
  .journal {
    min-width: 0;
    container-type: inline-size;
  }
  .editor {
    display: flex;
    flex-direction: column;
    min-height: 0;
    color: var(--ink);
  }
  .top,
  .tools-row,
  .modes {
    display: flex;
    align-items: center;
  }
  .top {
    gap: 6px;
    margin-bottom: 6px;
  }
  h3 {
    margin: 0 auto 0 0;
  }
  .modes {
    padding: 0 3px;
    border-radius: 8px;
    background: var(--field);
    border: 1px solid var(--border);
  }
  button {
    color: var(--muted);
  }
  .modes button {
    font-size: 13px;
    padding-inline: 10px;
  }
  button[aria-pressed='true'],
  button[aria-expanded='true'] {
    color: var(--gold);
    background: var(--active);
    border-radius: 6px;
  }
  .tools-row {
    flex-wrap: wrap;
    flex-shrink: 0;
    border: 1px solid var(--border);
    background: var(--panel);
    border-radius: 8px 8px 0 0;
  }
  .tools-row button {
    width: 44px;
  }
  .tools-row button:hover {
    color: var(--gold);
  }
  .extra {
    display: none;
  }
  @container (max-width: 540px) {
    .tools-row {
      justify-content: space-between;
    }
    .extra {
      display: flex;
    }
    .tools-row:not(.more) button:nth-child(n + 6):not(.extra) {
      display: none;
    }
  }
  textarea {
    border-radius: 0 0 8px 8px;
    border-top: none;
    line-height: 1.55;
    padding: 12px;
  }
  .view {
    min-height: 160px;
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 12px;
  }
  dialog {
    position: fixed;
    inset: 0;
    margin: 0;
    width: 100%;
    max-width: none;
    height: 100dvh;
    max-height: none;
    padding: max(10px, env(safe-area-inset-top)) 12px max(10px, env(safe-area-inset-bottom));
    background: var(--panel);
    border: 0;
    border-radius: 0;
  }
  dialog .editor {
    max-width: 960px;
    height: 100%;
    margin: auto;
  }
  dialog textarea,
  dialog .view {
    flex: 1;
    min-height: 0;
    overflow: auto;
    resize: none;
  }
  @media screen {
    :global(body:has(.journal dialog[open])) {
      overflow: hidden;
    }
  }
  .print-notes {
    display: none;
  }
  @media print {
    .journal {
      container-type: normal;
    }
    .top button,
    .modes,
    .tools-row {
      display: none;
    }
    .print-notes {
      display: block;
      min-height: 65mm;
    }
    .view {
      padding: 0;
      border: 0;
    }
    .editor:has(textarea) {
      display: none;
    }
  }
</style>
