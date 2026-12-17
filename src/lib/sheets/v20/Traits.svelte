<script lang="ts">
  import DotRating from '../../components/DotRating.svelte'
  import { traitGroups } from './labels'
  let {
    attributes = false,
    values = $bindable(),
    max,
  }: { attributes?: boolean; values: number[]; max: number } = $props()
  const groups = $derived(traitGroups(attributes))
</script>

<div class={['grid traits', { attributes }]}>
  {#each groups as group, column (column)}
    {@const labels = group.split('|')}
    <div>
      <h3>{labels[0]}</h3>
      {#each labels.slice(1) as label, i (i)}
        <div class="trait">
          <span>{label}</span><DotRating
            {label}
            bind:value={values[column * (labels.length - 1) + i]}
            {max}
            min={attributes ? 1 : 0}
          />
        </div>
      {/each}
    </div>
  {/each}
</div>
