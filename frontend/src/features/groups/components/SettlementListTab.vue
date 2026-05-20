<script setup lang="ts">
import BasePagination from "@/components/ui/BasePagination.vue";
import BaseSpinner from "@/components/ui/BaseSpinner.vue";
import type { SettlementResponse } from "@/dto/settlement";

defineProps<{
  list: SettlementResponse[];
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
      <BaseSpinner size="md">{{ $t('group.loadingSettlements') }}</BaseSpinner>
    </div>
    
    <div v-else-if="list.length === 0" class="flex flex-col items-center py-20 text-slate-400">
      <div class="text-4xl mb-4">🤝</div>
      <p>{{ $t('group.noSettlements') }}</p>
    </div>

    <div v-else class="divide-y divide-slate-100 dark:divide-slate-800" :style="totalPages > 1 ? { minHeight: '520px' } : {}">
      <div v-for="set in list" :key="set.id" class="py-3.5 first:pt-0 last:pb-0">
        <div class="flex justify-between items-center">
          <div class="flex gap-3">
            <div
              class="w-9 h-9 flex items-center justify-center bg-emerald-50 dark:bg-emerald-900/30 rounded-sm text-lg border border-emerald-100 dark:border-emerald-800/50"
            >
              🤝
            </div>
            <div>
              <div class="font-semibold text-slate-700 dark:text-slate-300 leading-tight text-sm">
                <i18n-t keypath="group.transferTo" tag="span">
                  <template #from>
                    <span class="font-bold text-slate-900 dark:text-slate-100">{{ set.senderName || $t('group.member') }}</span>
                  </template>
                  <template #to>
                    <span class="font-bold text-slate-900 dark:text-slate-100">{{ set.receiverName || $t('group.member') }}</span>
                  </template>
                </i18n-t>
              </div>
              <div class="text-slate-400 dark:text-slate-500 text-[11px] mt-0.5">
                {{ 
                  new Date(set.settledAt).toLocaleDateString($i18n.locale === 'vi' ? 'vi-VN' : 'en-US', {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit"
                  })
                }}
              </div>
            </div>
          </div>
          <div class="text-right">
            <div class="text-base font-black text-emerald-600 dark:text-emerald-400">
              {{ formatMoney(set.amount, set.currency) }}
            </div>
            <div class="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-tighter">
              {{ $t('group.settlementDesc') }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Pagination Controls -->
    <BasePagination
      :page="page"
      :total-pages="totalPages"
      :loading="loading"
      @change="$emit('change-page', $event)"
    />
  </div>
</template>
