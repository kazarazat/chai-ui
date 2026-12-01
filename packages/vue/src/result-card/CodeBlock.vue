<script setup lang="ts">
/** One fenced block in a text result: a header with its language and Copy, then the code, colored once the block is complete. */
import { computed, ref, watch } from "vue";
import { highlightCode, type ReplySegment } from "@chai-ui/core";
import { CheckSymbolIcon, CopyIcon, DataObjectIcon } from "../icons.js";

const props = defineProps<{ segment: Extract<ReplySegment, { type: "code" }>; streaming: boolean }>();
const emit = defineEmits<{ copy: [] }>();

const ready = computed(() => props.segment.complete && !props.streaming);
// The colored HTML belongs to the code it was made from: a block still
// streaming, or one whose code changed, shows plain code until it's redone.
const highlighted = ref<{ code: string; html: string | null } | null>(null);
const html = computed(() => (ready.value && highlighted.value?.code === props.segment.code ? highlighted.value.html : null));
const copied = ref(false);

watch(
  () => [ready.value, props.segment.code, props.segment.language] as const,
  ([isReady, code, language], _, onCleanup) => {
    if (!isReady) return;
    let live = true;
    onCleanup(() => (live = false));
    void highlightCode(code, language).then((h) => live && (highlighted.value = { code, html: h }));
  },
  { immediate: true }
);

function copy() {
  navigator.clipboard?.writeText(props.segment.code).catch(() => {});
  copied.value = true;
  setTimeout(() => (copied.value = false), 1500);
  emit("copy");
}
</script>

<template>
  <div class="chai-code-block">
    <div class="chai-code-block__header">
      <span class="chai-code-block__icon"><DataObjectIcon /></span>
      <span class="chai-code-block__language">{{ segment.label }}</span>
      <button type="button" class="chai-code-block__copy" :aria-label="copied ? 'Copied' : `Copy ${segment.label} code`" @click="copy">
        <CheckSymbolIcon v-if="copied" />
        <CopyIcon v-else />
      </button>
    </div>
    <!-- highlight.js escapes the code, so its HTML is safe to insert. -->
    <pre class="chai-code-block__body"><code v-if="html" v-html="html" /><code v-else>{{ segment.code }}</code></pre>
  </div>
</template>
