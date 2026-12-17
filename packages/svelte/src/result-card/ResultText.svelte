<script lang="ts">
  /**
   * A text result, streaming or finished. One element for both states, so the
   * scroll position survives the moment a stream completes. Past its max
   * height it scrolls; while streaming it follows the newest text, unless the
   * person has scrolled up to read, in which case it stays where they are.
   */
  import { onMount } from "svelte";
  import { parseReply } from "@chai-ui/core";
  import CodeBlock from "./CodeBlock.svelte";

  let { text, streaming, onCopyCode }: { text: string; streaming: boolean; onCopyCode: () => void } = $props();
  // Plain text stays one paragraph. A reply with code shows its prose as
  // text and each fenced block as a code block, in the model's order.
  const segments = $derived(parseReply(text));
  const hasCode = $derived(segments.some((s) => s.type === "code"));
  let el = $state<HTMLElement>();
  let follow = true;

  function followNewest() {
    if (el && streaming && follow) el.scrollTop = el.scrollHeight;
  }
  // A frame later on mount: set during mount, before the card's first paint,
  // the scroll position doesn't stick in Chromium.
  onMount(() => {
    const frame = requestAnimationFrame(followNewest);
    return () => cancelAnimationFrame(frame);
  });
  $effect(() => {
    void text;
    void streaming;
    followNewest();
  });

  function onscroll(e: Event) {
    const p = e.currentTarget as HTMLElement;
    follow = p.scrollTop + p.clientHeight >= p.scrollHeight - 24;
  }
</script>

<!-- aria-busy: screen readers wait for the finished text instead of announcing every chunk. tabindex: keyboard users can scroll a long answer. -->
{#if hasCode}
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div
    bind:this={el}
    class={["chai-result-card__text-output", "chai-result-card__text-output--code", { "chai-result-card__text-output--streaming": streaming }]}
    aria-busy={streaming}
    tabindex="0"
    {onscroll}
  >
    {#each segments as segment, i (i)}
      {#if segment.type === "prose"}
        <p class="chai-result-card__prose">{segment.text}</p>
      {:else}
        <CodeBlock {segment} {streaming} onCopy={onCopyCode} />
      {/if}
    {/each}
  </div>
{:else}
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <p
    bind:this={el}
    class={["chai-result-card__text-output", { "chai-result-card__text-output--streaming": streaming }]}
    aria-busy={streaming}
    tabindex="0"
    {onscroll}
  >{text}</p>
{/if}
