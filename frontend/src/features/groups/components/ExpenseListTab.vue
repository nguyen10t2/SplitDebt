<script setup lang="ts">
import BasePagination from "@/components/ui/BasePagination.vue";
import BaseSpinner from "@/components/ui/BaseSpinner.vue";
import type { ExpenseResponse } from "@/dto/expense";

defineProps<{
  list: ExpenseResponse[];
  loading: boolean;
  page: number;
  totalPages: number;
  formatMoney: (amount: number, currency: string) => string;
}>();

defineEmits<{
  (e: 'change-page', page: number): void;
}>();
</script>

<template>
  <div>
    <div v-if="loading && list.length === 0" class="flex flex-col items-center py-20 text-slate-400">
      <BaseSpinner size="md">{{ $t('group.loadingExpenses') }}</BaseSpinner>
    </div>

    <div v-else-if="list.length === 0" class="flex flex-col items-center py-20 text-slate-400">
      <div class="text-4xl mb-4">📄</div>
      <p>{{ $t('group.noExpenses') }}</p>
    </div>

    <div v-else class="divide-y divide-slate-100 dark:divide-slate-800" :style="totalPages > 1 ? { minHeight: '520px' } : {}">
      <div v-for="exp in list" :key="exp.id" class="py-3.5 first:pt-0 last:pb-0">
        <div class="flex justify-between items-center">
          <div class="flex gap-3">
            <div
              class="w-9 h-9 flex items-center justify-center bg-slate-50 dark:bg-slate-800 rounded-sm text-lg border border-slate-100 dark:border-slate-700"
            >
              💰
            </div>
            <div>
              <div class="font-bold text-slate-900 dark:text-slate-100 leading-tight text-sm">
                {{ exp.description }}
              </div>
              <div class="text-slate-400 dark:text-slate-500 text-[11px] mt-0.5">
                {{ $t('group.expenseDate', { date: new Date(exp.expenseDate).toLocaleDateString($i18n.locale === 'vi' ? 'vi-VN' : 'en-US') }) }}
              </div>
            </div>
          </div>
          <div class="text-right">
            <div class="text-base font-black text-slate-900 dark:text-slate-100">
              {{ formatMoney(exp.amount, exp.currency) }}
            </div>
            <div class="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-tighter">
              {{ $t('group.paidBy', { name: exp.payerName || exp.payerId }) }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Pagination Controls for Expenses -->
    <BasePagination
      :page="page"
      :total-pages="totalPages"
      :loading="loading"
      @change="$emit('change-page', $event)"
    />
  </div>
</template>
