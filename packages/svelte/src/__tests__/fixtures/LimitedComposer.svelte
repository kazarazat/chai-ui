<script lang="ts">
  // A parent that keeps at most `limit` characters, in the prompt or a world's character field.
  import Composer from "../../Composer.svelte";
  let { limit = 5, world = false }: { limit?: number; world?: boolean } = $props();
  let value = $state("");
  let character = $state("");
</script>

{#if world}
  <Composer
    {value}
    onChange={(v) => (value = v)}
    useCase={{ kind: "world", label: "World" }}
    {character}
    onCharacterChange={(v) => (character = v.slice(0, limit))}
    onSubmit={() => {}}
  />
{:else}
  <Composer {value} onChange={(v) => (value = v.slice(0, limit))} onSubmit={() => {}} />
{/if}
<p data-testid="parent">{value}|{character}</p>
