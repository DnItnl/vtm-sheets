<script lang="ts">
  let {
    label,
    value = $bindable(),
    max = 5,
    min = 0,
    square = false,
    cap = max,
    change,
  }: {
    label: string
    value: number
    max?: number
    min?: number
    square?: boolean
    cap?: number
    change?: (n: number) => void
  } = $props()
  function set(n: number) {
    value = Math.max(min, n === value ? n - 1 : n)
    change?.(value)
  }
</script>

<div class="rating" class:wide={max > 5} class:square role="group" aria-label={label}>
  {#each Array(max) as _, i}
    <button
      disabled={i >= cap}
      aria-label={label + ' ' + (i + 1)}
      aria-pressed={value > i}
      onclick={() => set(i + 1)}><span></span></button
    >
  {/each}
</div>
