<script setup lang="ts">
// Parents that give two handlers for one event, which Vue merges into an array.
import { ref } from "vue";
import type { ChaiEvent, ComposerAttachment } from "@chai-ui/core";
import Composer from "../../Composer.vue";
import SidePanel from "../../SidePanel.vue";
import ComposerWrapper from "./ComposerWrapper.vue";

const props = defineProps<{ variant: "attachments" | "autoSelect" | "open" | "wrapper"; log: string[] }>();
const value = ref("a mug");
const attachments = ref<ComposerAttachment[]>([{ id: "a1", kind: "image", src: "data:image/gif;base64,R0lGODlhAQABAAAAACw=" }]);
const open = ref(true);
const autoSelect = ref(false);
const useCase = { kind: "image", label: "Image" } as const;
const models = [{ id: "a", label: "Model A", provider: "P", speed: "fast" as const }];
</script>

<template>
  <Composer
    v-if="props.variant === 'attachments'"
    v-model="value"
    v-model:attachments="attachments"
    @update:attachments="(next: ComposerAttachment[]) => props.log.push(`attachments:${next.length}`)"
  />
  <Composer
    v-else-if="props.variant === 'autoSelect'"
    v-model="value"
    v-model:auto-select-model="autoSelect"
    :use-case="useCase"
    :models="models"
    :model-id="null"
    show-auto-select-toggle
    @update:model-id="() => {}"
    @update:auto-select-model="(on: boolean) => props.log.push(`autoSelect:${on}`)"
    @event="(e: ChaiEvent) => props.log.push(e.name)"
  />
  <SidePanel
    v-else-if="props.variant === 'open'"
    title="Assistant"
    v-model:open="open"
    @update:open="(next: boolean) => props.log.push(`open:${next}`)"
  />
  <ComposerWrapper v-else v-model="value" :log="props.log" @enhance="(text: string) => props.log.push(`parent:${text}`)" />
  <p data-testid="state">{{ attachments.length }}|{{ open }}|{{ autoSelect }}</p>
</template>
