<script lang="ts">
  // A parent holding the edit in $state, as an app would.
  import type { EditRegion, EditVersion } from "@chai-ui/core";
  import EditCard from "../../EditCard.svelte";
  let { onEmit }: { onEmit: (next: EditRegion[]) => void } = $props();
  const src = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="#888"/></svg>')}`;
  let versions = $state<EditVersion[]>([{ id: "v0", status: "done", src, regions: [] }]);
  let regions = $state<EditRegion[]>([]);
  let active = $state(0);
</script>

<EditCard
  {versions}
  activeVersion={active}
  onActiveVersionChange={(i) => (active = i)}
  {regions}
  onRegionsChange={(next) => {
    onEmit(next);
    regions = next;
  }}
/>
