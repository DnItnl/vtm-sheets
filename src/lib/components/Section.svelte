<script lang="ts">
  import { ChevronDown } from '@lucide/svelte'
  import type { Snippet } from 'svelte'
  let { name, children }: { name: string; children: Snippet } = $props()
  let open = $state(true)
</script>

<section class:collapsed={!open}>
  <h2>
    <button aria-expanded={open} onclick={() => (open = !open)}
      ><i class="diamond"></i>{name}<ChevronDown /></button
    >
  </h2>
  <div class="body">{@render children()}</div>
</section>
