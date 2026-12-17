<script setup lang="ts">
// Parents that give two handlers for one event, which Vue merges into an array.
import { ref } from "vue";
import type { ComposerAttachment } from "@chai-ui/core";
import Composer from "../../Composer.vue";
import SidePanel from "../../SidePanel.vue";
import ComposerWrapper from "./ComposerWrapper.vue";

const props = defineProps<{ variant: "attachments" | "open" | "wrapper"; log: string[] }>();
const value = ref("a mug");
const attachments = ref<ComposerAttachment[]>([{ id: "a1", kind: "image", src: "data:image/gif;base64,R0lGODlhAQABAAAAACw=" }]);
const open = ref(true);
</script>

<template>
  <Composer
    v-if="props.variant === 'attachments'"
    v-model="value"
    v-model:attachments="attachments"
    @update:attachments="(next: ComposerAttachment[]) => props.log.push(`attachments:${next.length}`)"
  />
  <SidePanel
    v-else-if="props.variant === 'open'"
    title="Assistant"
    v-model:open="open"
    @update:open="(next: boolean) => props.log.push(`open:${next}`)"
  />
  <ComposerWrapper v-else v-model="value" :log="props.log" @enhance="(text: string) => props.log.push(`parent:${text}`)" />
  <p data-testid="state">{{ attachments.length }}|{{ open }}</p>
</template>
