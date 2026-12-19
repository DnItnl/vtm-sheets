<script lang="ts">
  import { tick, untrack } from 'svelte'
  import { Plus, X } from '@lucide/svelte'
  import { t } from '../state/locale.svelte'
  import { listLines } from '../rules/v20/listLines'

  let { label, value = $bindable() }: { label: string; value: string } = $props()

  // Each sheet mounts its own list. Row objects keep focus stable for duplicate entries.
  let rows = $state(untrack(() => listLines(value).map((text) => ({ text }))))
  let container: HTMLDivElement
  let addButton: HTMLButtonElement

  function save() {
    value = rows.map((row) => row.text).join('\n')
  }

  async function focusRow(index: number) {
    await tick()
    const field = container.querySelectorAll('textarea')[index]
    ;(field ?? addButton).focus()
  }

  function add() {
    rows.push({ text: '' })
    save()
    void focusRow(rows.length - 1)
  }

  function remove(index: number) {
    rows.splice(index, 1)
    save()
    void focusRow(Math.min(index, rows.length - 1))
  }

  function edit(index: number, field: HTMLTextAreaElement) {
    const [first, ...rest] = field.value.split('\n')
    rows[index].text = first
    if (rest.length) {
      field.value = first
      rows.splice(index + 1, 0, ...rest.map((text) => ({ text })))
      void focusRow(index + rest.length)
    }
    save()
  }
</script>

<div class="text-list" role="group" aria-label={label} bind:this={container}>
  <div class="list-title">
    <h3>{label}</h3>
    <button
      type="button"
      bind:this={addButton}
      aria-label={t('Добавить строку в ', 'Add row to ') + label}
      onclick={add}
    >
      <Plus />{t('Добавить', 'Add')}
    </button>
  </div>
  {#each rows as row, i (row)}
    <div class="entry">
      <textarea
        rows="1"
        aria-label={label + ' ' + (i + 1)}
        value={row.text}
        oninput={(event) => edit(i, event.currentTarget)}
      ></textarea>
      <button
        type="button"
        aria-label={t('Удалить строку ', 'Remove row ') + (i + 1) + ' · ' + label}
        onclick={() => remove(i)}><X /></button
      >
    </div>
  {/each}
  <ul class="printed">
    {#each rows as row (row)}
      {#if row.text.trim()}<li>{row.text}</li>{/if}
    {/each}
  </ul>
</div>

<style>
  .text-list {
    min-width: 0;
  }
  .list-title,
  .entry {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .list-title {
    border-bottom: 1px solid var(--border);
  }
  .list-title h3 {
    margin: 0;
  }
  .list-title button {
    font-size: 13px;
    gap: 4px;
  }
  .entry {
    margin-top: 5px;
    align-items: flex-start;
  }
  .entry button {
    color: var(--muted);
  }
  .entry button:hover {
    color: var(--accent);
  }
  .entry textarea {
    field-sizing: content;
    min-height: 42px;
    line-height: 20px;
    padding: 10px;
    resize: vertical;
    overflow-wrap: anywhere;
  }
  .printed {
    display: none;
  }
  @media print {
    button,
    .entry {
      display: none;
    }
    .printed {
      display: block;
      min-height: 29mm;
      padding-left: 5mm;
      margin: 1mm 0 2mm;
      overflow-wrap: anywhere;
    }
  }
</style>
