<script lang="ts">
  /** One fenced block in a text result: a header with its language and Copy, then the code, colored once the block is complete. */
  import { highlightCode, type ReplySegment } from "@chai-ui/core";
  import Icon from "../Icon.svelte";
  import { CheckSymbolIcon, CopyIcon, DataObjectIcon } from "../icons.js";
  import { createTimers } from "../timers.js";

  let {
    segment,
    streaming,
    onCopy,
  }: { segment: Extract<ReplySegment, { type: "code" }>; streaming: boolean; onCopy: () => void } = $props();

  const ready = $derived(segment.complete && !streaming);
  // The colored HTML belongs to the code it was made from: a block still
  // streaming, or one whose code changed, shows plain code until it's redone.
  let highlighted = $state<{ code: string; html: string | null } | null>(null);
  const html = $derived(ready && highlighted?.code === segment.code ? highlighted.html : null);
  let copied = $state(false);

  $effect(() => {
    if (!ready) return;
    const { code, language } = segment;
    let live = true;
    void highlightCode(code, language).then((h) => {
      if (live) highlighted = { code, html: h };
    });
    return () => {
      live = false;
    };
  });

  const timers = createTimers();
  $effect(() => () => timers.clear());

  function copy() {
    navigator.clipboard?.writeText(segment.code).catch(() => {});
    copied = true;
    timers.set(() => (copied = false), 1500);
    onCopy();
  }
</script>

<div class="chai-code-block">
  <div class="chai-code-block__header">
    <span class="chai-code-block__icon"><Icon icon={DataObjectIcon} /></span>
    <span class="chai-code-block__language">{segment.label}</span>
    <button type="button" class="chai-code-block__copy" aria-label={copied ? "Copied" : `Copy ${segment.label} code`} onclick={copy}>
      <Icon icon={copied ? CheckSymbolIcon : CopyIcon} />
    </button>
  </div>
  <!-- highlight.js escapes the code, so its HTML is safe to insert. -->
  <pre class="chai-code-block__body">{#if html}<code>{@html html}</code>{:else}<code>{segment.code}</code>{/if}</pre>
</div>
