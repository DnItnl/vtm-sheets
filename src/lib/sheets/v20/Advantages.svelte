<script lang="ts">
  import { Plus, X } from '@lucide/svelte'
  import { virtuePairs } from './labels'
  import DotRating from '../../components/DotRating.svelte'
  import Choice from '../../components/Choice.svelte'
  import { t, powers } from '../../state/locale.svelte'
  import type { Data } from '../../rules/v20'
  let { data = $bindable(), max }: { data: Data; max: number } = $props()
  const groups = ['disciplines', 'backgrounds'] as const
</script>

<div class="grid advantages">
  {#each groups as key (key)}
    {@const discipline = key === 'disciplines'}
    {@const label = discipline ? t('Дисциплины', 'Disciplines') : t('Дополнения', 'Backgrounds')}
    <div>
      <h3>{label}</h3>
      {#each data[key] as item, i (item)}
        <div class="custom">
          {#if discipline}
            <Choice {label} dict={powers} bind:value={item.name} />
          {:else}
            <input aria-label={label} bind:value={item.name} /><span class="paper">{item.name}</span
            >
          {/if}
          <button
            aria-label={t('Убрать', 'Remove') + ' ' + label}
            onclick={() => data[key].splice(i, 1)}><X /></button
          >
          <DotRating
            label={label + ' ' + (i + 1)}
            bind:value={item.value}
            max={discipline ? max : 5}
          />
        </div>
      {/each}
      <button class="add" onclick={() => data[key].push({ name: '', value: 0 })}
        ><Plus />{t('Добавить', 'Add')}</button
      >
    </div>
  {/each}
  <div>
    <h3>{t('Добродетели', 'Virtues')}</h3>
    {#each virtuePairs() as pair, i (i)}
      {@const key = i === 0 ? 'conviction' : 'instinct'}
      {@const label = pair[i < 2 && data[key] ? 1 : 0]}
      <div class="custom">
        {#if i < 2}
          <select aria-label={pair.join(' / ')} bind:value={data[key]}
            ><option value={false}>{pair[0]}</option><option value={true}>{pair[1]}</option></select
          >
        {:else}
          <span class="fixed-virtue">{label}</span>
        {/if}
        <span class="paper">{label}</span>
        <DotRating {label} bind:value={data.virtues[i]} />
      </div>
    {/each}
  </div>
</div>
