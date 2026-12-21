<script lang="ts">
  import { ChevronDown, Check } from '@lucide/svelte'
  import { t } from '../state/locale.svelte'
  import { parseNotes, toggleTask, type Run } from './markdown'

  let { value = $bindable() }: { value: string } = $props()
  let folded = $state<number[]>([])
  const blocks = $derived(parseNotes(value))
  const visible = $derived.by(() => {
    let hiddenUnder = 0
    return blocks.map((block, index) => {
      if (block.level && block.level <= hiddenUnder) hiddenUnder = 0
      if (hiddenUnder) return false
      if (block.level && folded.includes(index)) hiddenUnder = block.level
      return true
    })
  })
</script>

{#snippet rich(runs: Run[], links = true)}
  {#each runs as run, i (i)}
    <span class={{ bold: run.bold, italic: run.italic, strike: run.strike, code: run.code }}
      >{#if links && run.href}<a href={run.href} target="_blank" rel="noopener noreferrer"
          >{run.text}</a
        >{:else}{run.text}{/if}</span
    >
  {/each}
{/snippet}

<div class="reading">
  {#each blocks as block, i (i)}
    <div
      class={['block', { folded: !visible[i], quote: block.quote }]}
      style:padding-left={block.depth ? Math.min(block.depth - 1, 5) * 14 + 'px' : undefined}
    >
      {#if block.kind === 'heading'}
        <div role="heading" aria-level={block.level}>
          <button
            type="button"
            aria-expanded={!folded.includes(i)}
            onclick={() =>
              (folded = folded.includes(i) ? folded.filter((k) => k !== i) : [...folded, i])}
          >
            <ChevronDown /><span>{@render rich(block.runs, false)}</span>
          </button>
        </div>
      {:else if block.table}
        <div class="scroll">
          <table>
            <thead
              ><tr
                >{#each block.table[0] as cell, column (column)}<th>{@render rich(cell)}</th
                  >{/each}</tr
              ></thead
            >
            <tbody>
              {#each block.table.slice(1) as row, r (r)}
                <tr
                  >{#each row as cell, column (column)}<td>{@render rich(cell)}</td>{/each}</tr
                >
              {/each}
            </tbody>
          </table>
        </div>
      {:else if block.kind === 'rule'}<hr />
      {:else if block.kind === 'code'}<pre>{block.runs[0].text}</pre>
      {:else}
        <div class={['line', { done: block.task?.checked }]}>
          {#if block.task}
            <button
              type="button"
              role="checkbox"
              aria-checked={block.task.checked}
              aria-label={block.runs.map((r) => r.text).join('') || t('Задача', 'Task')}
              onclick={() => (value = toggleTask(value, block.task!.line))}
            >
              <span
                >{#if block.task.checked}<Check />{/if}</span
              >
            </button>
          {:else if block.marker}<span class="marker">{block.marker}</span>{/if}
          <div>{@render rich(block.runs)}</div>
        </div>
      {/if}
    </div>
  {:else}
    <p>{t('Заметок пока нет', 'No notes yet')}</p>
  {/each}
</div>

<style>
  .reading {
    overflow-wrap: anywhere;
    line-height: 1.6;
    min-width: 0;
  }
  .block + .block {
    margin-top: 6px;
  }
  .bold,
  th {
    font-weight: 700;
  }
  .italic {
    font-style: italic;
  }
  .strike,
  .done > div {
    text-decoration: line-through;
  }
  .done,
  .marker,
  p {
    color: var(--muted);
  }
  .code,
  pre {
    font-family: monospace;
    background: var(--field);
    padding: 2px 4px;
    border-radius: 4px;
  }
  pre {
    padding: 10px;
    white-space: pre-wrap;
  }
  a {
    display: inline;
    color: var(--gold);
    text-decoration: underline;
  }
  .line {
    display: flex;
    gap: 8px;
    align-items: baseline;
  }
  .line > div {
    white-space: pre-wrap;
    min-width: 0;
  }
  .marker {
    min-width: 18px;
    text-align: right;
    color: var(--gold);
  }
  .quote {
    border-left: 3px solid var(--gold);
    padding: 4px 12px;
    color: var(--muted);
  }
  hr {
    border: 0;
    border-top: 1px solid var(--border);
    margin: 16px 0;
  }
  [role='heading'] button {
    width: 100%;
    justify-content: flex-start;
    text-align: left;
    font: 600 21px/1.2 var(--serif);
    color: var(--gold);
  }
  [aria-level='1'] button {
    font-size: 30px;
  }
  [aria-level='2'] button {
    font-size: 25px;
  }
  [aria-expanded='false'] :global(svg) {
    transform: rotate(-90deg);
  }
  [role='checkbox'] {
    margin-left: -10px;
    margin-right: -8px;
    flex-shrink: 0;
  }
  [role='checkbox'] span {
    display: grid;
    place-items: center;
    border: 1px solid var(--muted);
    border-radius: 4px;
    width: 19px;
    height: 19px;
  }
  [aria-checked='true'] span {
    color: white;
    background: #ab1935;
    border-color: #ab1935;
  }
  .line:has(button) {
    align-items: center;
  }
  .scroll {
    overflow: auto;
  }
  table {
    border-collapse: collapse;
    width: 100%;
    font-size: 0.94em;
  }
  th,
  td {
    padding: 6px 10px;
    border: 1px solid var(--border);
    text-align: left;
    min-width: 6em;
  }
  th {
    color: var(--gold);
    background: var(--field);
  }
  @media screen {
    .folded {
      display: none;
    }
  }
  @media print {
    p,
    [role='heading'] :global(svg) {
      display: none;
    }
    .scroll {
      overflow: visible;
    }
    th,
    td {
      min-width: 0;
    }
    table {
      table-layout: fixed;
    }
    [role='heading'] {
      break-after: avoid;
    }
    [role='heading'] button {
      font-size: 13pt;
    }
    [role='checkbox'] {
      margin: 0;
    }
    [role='checkbox'] span {
      width: 4mm;
      height: 4mm;
      color: black;
      background: white;
      border-color: black;
    }
    [role='checkbox'] :global(svg) {
      width: 3mm;
      height: 3mm;
    }
    pre,
    .code,
    th {
      background: none;
    }
  }
</style>
