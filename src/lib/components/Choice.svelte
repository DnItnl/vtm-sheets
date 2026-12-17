<script lang="ts">
  import { ChevronDown } from '@lucide/svelte'
  import { localize, t } from '../state/locale.svelte'
  let {
    dict,
    label,
    value = $bindable(),
    empty = t('Не выбрано', 'None'),
  }: { dict: Record<string, string>; label: string; value: string; empty?: string } = $props()
  function update(text: string) {
    value = Object.keys(dict).find((k) => localize(dict, k) === text) ?? text
  }
</script>

<div class="choice">
  <input
    aria-label={label}
    placeholder={empty}
    value={localize(dict, value)}
    oninput={(event) => update(event.currentTarget.value)}
  />
  <select
    aria-label={t('Выбрать', 'Choose') + ' ' + label}
    {value}
    onchange={(event) => (value = event.currentTarget.value)}
  >
    <option value="">{empty}</option>
    {#if value && !Object.hasOwn(dict, value)}<option {value}>{value}</option>{/if}
    {#each Object.keys(dict) as key (key)}
      <option value={key}>{localize(dict, key)}</option>
    {/each}
  </select>
  <ChevronDown aria-hidden="true" />
</div>
<span class="paper">{localize(dict, value)}</span>

<style>
  .choice {
    position: relative;
    flex: 1;
    min-width: 120px;
  }
  .choice input:not([hidden]) {
    padding-right: 45px;
  }
  .choice select {
    position: absolute;
    inset: 0 0 0 auto;
    width: 44px;
    height: 100%;
    opacity: 0;
  }
  .choice :global(svg) {
    position: absolute;
    right: 13px;
    top: 50%;
    transform: translateY(-50%);
    pointer-events: none;
    color: var(--muted);
  }
  .choice:has(select:focus-visible) {
    outline: 2px solid var(--accent);
    border-radius: 7px;
  }
  @media screen and (max-width: 980px) {
    .choice {
      min-width: 0;
      width: 100%;
    }
    .choice input:not([hidden]) {
      padding: 0 20px 0 5px;
      text-overflow: ellipsis;
    }
    .choice select {
      width: 44px;
      min-width: 0;
    }
    .choice :global(svg) {
      right: 3px;
      width: 14px;
    }
  }
  @media print {
    .choice {
      display: none;
    }
  }
</style>
