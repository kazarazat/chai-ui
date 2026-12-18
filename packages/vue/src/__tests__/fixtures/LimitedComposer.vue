<script setup lang="ts">
// A parent that keeps at most `limit` characters, in the prompt or a world's character field.
import { ref } from "vue";
import Composer from "../../Composer.vue";

const props = withDefaults(defineProps<{ limit?: number; world?: boolean }>(), { limit: 5, world: false });
const value = ref("");
const character = ref("");
const world = { kind: "world", label: "World" } as const;
</script>

<template>
  <Composer
    v-if="props.world"
    v-model="value"
    :use-case="world"
    :character="character"
    @update:character="(v: string) => (character = v.slice(0, props.limit))"
    @submit="() => {}"
  />
  <Composer v-else :model-value="value" @update:model-value="(v: string) => (value = v.slice(0, props.limit))" @submit="() => {}" />
  <p data-testid="parent">{{ value }}|{{ character }}</p>
</template>
