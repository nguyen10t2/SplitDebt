<script setup lang="ts">
import { ref, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ApiClient } from "@/api/client";
import { useAuthStore } from "@/stores/auth";
import { useI18n } from "vue-i18n";
import type { GroupSummaryResponse, SettlementSuggestion } from "@/dto/group";
import ExpenseListTab from "./components/ExpenseListTab.vue";
import SettlementListTab from "./components/SettlementListTab.vue";

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const { t } = useI18n();
const groupId = route.params.id as string;

const summary = ref<GroupSummaryResponse | null>(null);
const loading = ref(true);
const settling = ref(false);

const activeTab = ref<"expenses" | "settlements">("expenses");

import { useExpensesPagination } from "./composables/useExpensesPagination";
import { useSettlementsPagination } from "./composables/useSettlementsPagination";

// Expenses pagination state via Composable
const {
  page: expensePage,
  totalPages: expensesTotalPages,
  list: expensesList,
  loading: expensesLoading,
  loadPage: loadExpensesPage,
  reset: resetExpenses
} = useExpensesPagination(groupId);

// Settlements pagination state via Composable
const {
  page: settlementPage,
  totalPages: settlementsTotalPages,
  list: settlementsList,
  loading: settlementsLoading,
  loadPage: loadSettlementsPage,
  reset: resetSettlements
} = useSettlementsPagination(groupId);

const fetchData = async () => {
  try {
    const summaryRes = await ApiClient.get<GroupSummaryResponse>(`/groups/${groupId}/summary`);
    summary.value = summaryRes.data;
    
    resetExpenses();
    resetSettlements();
  } catch (e: unknown) {
    console.error(e);
  } finally {
    loading.value = false;
  }
};

onMounted(fetchData);

const handleSettle = async (suggestion: SettlementSuggestion) => {
  if (
    !confirm(
      t('group.settleConfirm', {
        amount: formatMoney(suggestion.amount, summary.value!.defaultCurrency),
        from: suggestion.fromUserName,
        to: suggestion.toUserName
      })
    )
  ) {
    return;
  }

  settling.value = true;
  try {
    await ApiClient.post("/settlements", {
      groupId,
      senderId: suggestion.fromUserId,
      receiverId: suggestion.toUserId,
      amount: suggestion.amount,
      currency: summary.value!.defaultCurrency,
    });
    // Refresh data after settlement
    await fetchData();
  } catch (e: unknown) {
    const err = e as { message?: string };
    alert(err.message || t('group.settleError'));
  } finally {
    settling.value = false;
  }
};

const formatMoney = (amount: number, currency: string) => {
  const locale = localStorage.getItem('lang') === 'vi' ? 'vi-VN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currency === "VND" ? "VND" : "USD",
  }).format(currency === "USD" ? amount / 100 : amount);
};

const codeCopied = ref(false);
const copyInviteCode = () => {
  if (!summary.value || !summary.value.inviteCode) return;
  navigator.clipboard.writeText(summary.value.inviteCode);
  codeCopied.value = true;
  setTimeout(() => { codeCopied.value = false; }, 2000);
};
</script>

<template>
  <div class="container px-4 py-6" v-if="!loading && summary">
    <header class="flex flex-col gap-4 mb-10 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 class="text-3xl font-bold text-slate-900 dark:text-slate-100">{{ summary.name }}</h1>
        <div class="flex items-center gap-4 mt-1">
          <p class="text-slate-500 dark:text-slate-400">
            {{ summary.description || $t('group.defaultDescription') }}
          </p>
          <div
            class="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded text-sm font-mono text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            :title="$t('group.inviteCodeTooltip')"
            @click="copyInviteCode"
          >
            <span class="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">{{ $t('group.inviteCode') }}</span>
            <span class="font-bold text-base text-slate-900 dark:text-slate-100 tracking-widest">{{ summary.inviteCode }}</span>
            <span v-if="codeCopied" class="text-xs font-bold text-emerald-600 dark:text-emerald-400">✓ {{ $t('group.copied') }}</span>
            <svg v-else xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-slate-400 dark:text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
              <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"></path>
            </svg>
          </div>
        </div>
      </div>

      <div class="flex gap-3">
        <button class="btn btn-outline px-4" @click="router.push('/')">← {{ $t('group.back') }}</button>
        <button
          class="btn btn-primary px-5"
          @click="router.push(`/groups/${groupId}/expenses/new`)"
        >
          + {{ $t('group.addExpense') }}
        </button>
      </div>
    </header>

    <div class="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <!-- Cột trái: Số dư & Gợi ý ( chiếm 4 cột trên màn hình lớn) -->
      <div class="flex flex-col gap-8 lg:col-span-4">
        <section class="card p-5">
          <h3 class="text-lg font-bold text-slate-900 dark:text-slate-100 mb-4 pb-2 border-b border-slate-100 dark:border-slate-700">
            {{ $t('group.memberBalances') }}
          </h3>
          <div class="space-y-0.5">
            <div
              v-for="bal in summary.balances"
              :key="bal.userId"
              class="flex items-center justify-between py-2 px-1 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors rounded-sm text-sm"
            >
              <div class="flex items-center gap-2">
                <div
                  class="w-7 h-7 flex items-center justify-center bg-slate-100 dark:bg-slate-700 rounded-full text-[10px] font-bold text-slate-600 dark:text-slate-300"
                >
                  {{ bal.fullName.substring(0, 2).toUpperCase() }}
                </div>
                <span class="font-medium text-slate-700 dark:text-slate-300">{{ bal.fullName }}</span>
              </div>
              <span
                :class="
                  bal.netAmount >= 0 ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-rose-600 dark:text-rose-400 font-bold'
                "
              >
                {{ bal.netAmount > 0 ? "+" : ""
                }}{{ formatMoney(bal.netAmount, summary.defaultCurrency) }}
              </span>
            </div>
          </div>
        </section>

        <section class="p-5 bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/50 rounded-sm">
          <h3 class="text-base font-bold text-blue-900 dark:text-blue-300 mb-1">{{ $t('group.paymentSuggestions') }}</h3>
          <p class="text-xs text-blue-700 dark:text-blue-400 mb-4">{{ $t('group.paymentSuggestionsDesc') }}</p>

          <div
            v-if="summary.suggestions.length === 0"
            class="flex flex-col items-center py-6 text-blue-600 dark:text-blue-400 bg-white/50 dark:bg-slate-800/50 rounded-sm"
          >
            <span class="text-2xl mb-2">🎉</span>
            <p class="text-sm font-medium">{{ $t('group.noDebt') }}</p>
          </div>

          <div v-else class="space-y-2.5">
            <div
              v-for="(sug, idx) in summary.suggestions"
              :key="idx"
              class="flex flex-col p-3 bg-white dark:bg-slate-800 border border-blue-200 dark:border-slate-700 rounded-sm shadow-sm dark:shadow-none"
            >
              <div class="flex items-center justify-between gap-1.5">
                <div class="flex flex-col">
                  <span class="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider"
                    >{{ $t('group.payer') }}</span
                  >
                  <span class="text-sm font-bold text-slate-900 dark:text-slate-100 leading-tight">{{
                    sug.fromUserName
                  }}</span>
                </div>
                <div class="text-blue-300 dark:text-blue-600 text-xs">→</div>
                <div class="flex flex-col text-right">
                  <span class="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider"
                    >{{ $t('group.receiver') }}</span
                  >
                  <span class="text-sm font-bold text-slate-900 dark:text-slate-100 leading-tight">{{
                    sug.toUserName
                  }}</span>
                </div>
              </div>
              <div class="mt-3 pt-2 border-t border-slate-50 dark:border-slate-700 flex items-center justify-between">
                <template v-if="auth.user?.id === sug.toUserId">
                  <button
                    class="text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 uppercase tracking-tight"
                    @click="handleSettle(sug)"
                    :disabled="settling"
                  >
                    {{ settling ? "..." : '✓ ' + $t('group.confirm') }}
                  </button>
                </template>
                <template v-else-if="auth.user?.id === sug.fromUserId">
                  <span
                    class="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-tight italic"
                  >
                    {{ $t('group.waitConfirm') }}
                  </span>
                </template>
                <div v-else></div>

                <div class="text-base font-black text-blue-600 dark:text-blue-400">
                  {{ formatMoney(sug.amount, summary.defaultCurrency) }}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <!-- Cột phải: Lịch sử chi tiêu & giao dịch (chiếm 8 cột trên màn hình lớn) -->
      <section class="card lg:col-span-8 p-5">
        <!-- Tabs header -->
        <div class="flex border-b border-slate-200 dark:border-slate-700 mb-6">
          <button
            class="pb-3 px-4 font-bold text-sm border-b-2 transition-colors duration-150 flex items-center gap-1.5 focus:outline-none"
            :class="activeTab === 'expenses' ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'"
            @click="activeTab = 'expenses'"
          >
            💰 {{ $t('group.expenseHistory') }}
          </button>
          <button
            class="pb-3 px-4 font-bold text-sm border-b-2 transition-colors duration-150 flex items-center gap-1.5 focus:outline-none"
            :class="activeTab === 'settlements' ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'"
            @click="activeTab = 'settlements'"
          >
            🤝 {{ $t('group.transactionHistory') }}
          </button>
        </div>

        <!-- Tab 1: Lịch sử chi tiêu -->
        <div v-if="activeTab === 'expenses'">
          <ExpenseListTab
            :list="expensesList"
            :loading="expensesLoading"
            :page="expensePage"
            :total-pages="expensesTotalPages"
            :format-money="formatMoney"
            @change-page="loadExpensesPage"
          />
        </div>

        <!-- Tab 2: Lịch sử giao dịch (Quyết toán) -->
        <div v-else-if="activeTab === 'settlements'">
          <SettlementListTab
            :list="settlementsList"
            :loading="settlementsLoading"
            :page="settlementPage"
            :total-pages="settlementsTotalPages"
            :format-money="formatMoney"
            @change-page="loadSettlementsPage"
          />
        </div>
      </section>
    </div>
  </div>

  <div v-else-if="loading" class="flex flex-col items-center justify-center py-40">
    <div
      class="w-12 h-12 border-4 border-blue-200 dark:border-slate-700 border-t-blue-600 dark:border-t-blue-500 rounded-full animate-spin"
    ></div>
    <p class="mt-4 text-slate-500 dark:text-slate-400 font-medium">{{ $t('group.loading') }}</p>
  </div>
</template>
