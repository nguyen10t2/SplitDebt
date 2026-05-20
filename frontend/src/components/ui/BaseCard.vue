<script setup lang="ts">
defineProps<{
  title?: string;
  className?: string;
}>();
</script>

<template>
  <section class="card" :class="className">
    <div v-if="title || $slots.header" class="mb-4">
      <slot name="header">
        <h2 class="text-xl font-bold text-slate-900 dark:text-slate-100">{{ title }}</h2>
      </slot>
    </div>
    <slot></slot>
  </section>
</template>
