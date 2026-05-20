<script setup lang="ts">
defineProps<{
  page: number;
  totalPages: number;
  loading?: boolean;
}>();

defineEmits<{
  (e: 'change', newPage: number): void;
}>();
</script>

<template>
  <div class="flex items-center justify-center gap-4 mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
    <button
      v-show="page > 1"
      class="btn btn-outline btn-sm px-3"
      @click="$emit('change', page - 1)"
      :disabled="loading"
    >
      ← {{ $t('common.pagination.previous') }}
    </button>

    <span class="text-sm font-medium text-slate-600 bg-slate-50 border border-slate-200 px-3 py-1 rounded dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300">
      {{ $t('common.pagination.pageInfo', { page: page, total: totalPages }) }}
    </span>

    <button
      v-show="page < totalPages"
      class="btn btn-outline btn-sm px-3"
      @click="$emit('change', page + 1)"
      :disabled="loading"
    >
      {{ $t('common.pagination.next') }} →
    </button>
  </div>
</template>
