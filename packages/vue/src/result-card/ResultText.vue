<script setup lang="ts">
/**
 * A text result, streaming or finished. One element for both states, so the
 * scroll position survives the moment a stream completes. Past its max
 * height it scrolls; while streaming it follows the newest text, unless the
 * person has scrolled up to read, in which case it stays where they are.
 */
import { computed, onMounted, ref, watch } from "vue";
import { parseReply } from "@chai-ui/core";
import CodeBlock from "./CodeBlock.vue";

const props = defineProps<{ text: string; streaming: boolean }>();
const emit = defineEmits<{ copyCode: [] }>();
// Plain text stays one paragraph. A reply with code shows its prose as
// text and each fenced block as a code block, in the model's order.
const segments = computed(() => parseReply(props.text));
const hasCode = computed(() => segments.value.some((s) => s.type === "code"));
const el = ref<HTMLElement>();
let follow = true;

function followNewest() {
  if (el.value && props.streaming && follow) el.value.scrollTop = el.value.scrollHeight;
}
// A frame later on mount: set during mount, before the card's first paint,
// the scroll position didn't stick in Chromium (React's effect runs after paint).
onMounted(() => requestAnimationFrame(followNewest));
watch(() => [props.text, props.streaming], followNewest, { flush: "post" });

function onScroll(e: Event) {
  const p = e.currentTarget as HTMLElement;
  follow = p.scrollTop + p.clientHeight >= p.scrollHeight - 24;
}
</script>

<template>
  <!-- aria-busy: screen readers wait for the finished text instead of announcing every chunk. tabindex: keyboard users can scroll a long answer. -->
  <div
    v-if="hasCode"
    ref="el"
    :class="['chai-result-card__text-output', 'chai-result-card__text-output--code', { 'chai-result-card__text-output--streaming': streaming }]"
    :aria-busy="streaming"
    tabindex="0"
    @scroll="onScroll"
  >
    <template v-for="(segment, i) in segments" :key="i">
      <p v-if="segment.type === 'prose'" class="chai-result-card__prose">{{ segment.text }}</p>
      <CodeBlock v-else :segment="segment" :streaming="streaming" @copy="emit('copyCode')" />
    </template>
  </div>
  <p
    v-else
    ref="el"
    :class="['chai-result-card__text-output', { 'chai-result-card__text-output--streaming': streaming }]"
    :aria-busy="streaming"
    tabindex="0"
    @scroll="onScroll"
  >{{ text }}</p>
</template>
