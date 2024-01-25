<script setup lang="ts">
import { computed } from 'vue';
import { GridsterProps } from './props';

defineOptions({
  name: 'Gridster'
})

const props = defineProps<GridsterProps>()

const getValue = computed(() => props.age * 9)
</script>

<template>
  <div>
    {{ getValue }}
  </div>
</template>

<style>
</style>
