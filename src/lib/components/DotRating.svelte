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

<div class={['rating', { square }]} role="group" aria-label={label}>
  {#each Array(max) as _, i (i)}
    <button
      disabled={i >= cap}
      aria-label={label + ' ' + (i + 1)}
      aria-pressed={value > i}
      onclick={() => set(i + 1)}><span></span></button
    >
  {/each}
</div>

<div class={['compact-rating', { square }]}>
  <div class="marks" aria-hidden="true">
    {#each Array(max) as _, i (i)}
      <i class={{ filled: i < value }}></i>
    {/each}
  </div>
  <select aria-label={label} {value} onchange={(event) => set(Number(event.currentTarget.value))}>
    {#each Array(cap - min + 1) as _, i (i)}
      <option value={i + min}>{i + min}</option>
    {/each}
  </select>
</div>

<style>
  .compact-rating {
    display: none;
  }
  @media screen and (max-width: 980px) {
    .rating {
      display: none;
    }
    .compact-rating {
      display: grid;
      position: relative;
      align-items: center;
      width: 100%;
      min-height: 44px;
      padding-block: 5px;
    }
    .marks {
      display: grid;
      grid-template-columns: repeat(5, 10px);
      gap: 5px;
      justify-content: center;
    }
    i {
      width: 10px;
      height: 10px;
      border: 1px solid var(--muted);
      border-radius: 50%;
    }
    .square i {
      border-radius: 2px;
    }
    .filled {
      background: var(--accent);
      border-color: var(--accent);
    }
    select {
      position: absolute;
      inset: 0;
      height: 100%;
      opacity: 0;
    }
    .compact-rating:focus-within {
      outline: 2px solid var(--accent);
      border-radius: 4px;
    }
  }
</style>
