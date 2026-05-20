<script setup lang="ts">
defineProps<{
  size?: 'sm' | 'md' | 'lg';
}>();
</script>

<template>
  <div class="flex flex-col items-center justify-center">
    <div
      class="border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin dark:border-slate-700 dark:border-t-blue-500"
      :class="{
        'w-6 h-6': size === 'sm',
        'w-8 h-8': size === 'md' || !size,
        'w-12 h-12': size === 'lg'
      }"
    ></div>
    <div v-if="$slots.default" class="mt-4 text-slate-500 font-medium dark:text-slate-400">
      <slot></slot>
    </div>
  </div>
</template>
