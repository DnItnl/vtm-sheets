<script lang="ts">
  import { t } from '../state/locale.svelte'
  import { healthLevels, damageTypes, penalties } from '../sheets/v20/labels'
  let { health = $bindable() }: { health: number[] } = $props()
  const levels = $derived(healthLevels())
  const damage = $derived(damageTypes())
</script>

{#snippet mark(type: number)}
  <svg class="damage-mark" viewBox="0 0 16 16" stroke="currentColor" aria-hidden="true">
    {#if type >= 1}<path d="M2 14 14 2" />{/if}
    {#if type >= 2}<path d="M2 2 14 14" />{/if}
    {#if type === 3}<path d="M8 1V15 M1 8H15" />{/if}
  </svg>
{/snippet}

<div class="health-levels">
  <h3>{t('Здоровье', 'Health')}</h3>
  {#each levels as level, i (level)}
    <button
      class="wound"
      aria-label={level + ' ' + damage[health[i]]}
      onclick={() => (health[i] = (health[i] + 1) % 4)}
    >
      {level}<small>{penalties[i]}</small>{@render mark(health[i])}
    </button>
  {/each}
</div>
<small class="damage-legend">
  {#each damage.slice(1) as label, i (label)}
    <span>{@render mark(i + 1)}{label}</span>
  {/each}
</small>

<style>
  .damage-mark {
    color: var(--accent);
  }
  .damage-legend {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
  }
  .damage-legend span {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  .damage-legend svg {
    width: 1em;
    height: 1em;
  }
</style>
