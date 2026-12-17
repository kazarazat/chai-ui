<script setup lang="ts">
// A builder's wrapper: forwards whatever the parent gives and adds its own listener.
import Composer from "../../Composer.vue";
defineOptions({ inheritAttrs: false });
const props = defineProps<{ log: string[] }>();
</script>

<template>
  <Composer v-bind="$attrs" @enhance="(value: string) => props.log.push(`wrapper:${value}`)" />
</template>
