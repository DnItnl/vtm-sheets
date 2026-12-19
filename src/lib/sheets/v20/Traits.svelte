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
    <div>
      <h3>{group.title}</h3>
      {#each group.traits as { label, index } (index)}
        <div class="trait">
          <span>{label}</span><DotRating
            {label}
            bind:value={values[index]}
            {max}
            min={attributes ? 1 : 0}
          />
        </div>
      {/each}
    </div>
  {/each}
</div>
