<script setup lang="ts">
import { ref, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ApiClient } from "@/api/client";
import type { GroupSummaryResponse } from "@/dto/group";
import type { ExpenseResponse } from "@/dto/expense";
import type { Paginated } from "@/dto/common";

const route = useRoute();
const router = useRouter();
const groupId = route.params.id as string;

const summary = ref<GroupSummaryResponse | null>(null);
const expenses = ref<ExpenseResponse[]>([]);
const loading = ref(true);

const fetchData = async () => {
  try {
    const [summaryRes, expensesRes] = await Promise.all([
      ApiClient.get<GroupSummaryResponse>(`/groups/${groupId}/summary`),
      ApiClient.get<Paginated<ExpenseResponse>>(`/expenses/group/${groupId}`),
    ]);
    summary.value = summaryRes.data;
    expenses.value = expensesRes.data.items;
  } catch (e) {
    console.error(e);
  } finally {
    loading.value = false;
  }
};

onMounted(fetchData);

const formatMoney = (amount: number, currency: string) => {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: currency === "VND" ? "VND" : "USD",
  }).format(currency === "USD" ? amount / 100 : amount);
};
</script>

<template>
  <div class="container px-4 py-6" v-if="!loading && summary">
    <header class="flex flex-col gap-4 mb-10 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 class="text-3xl font-bold text-slate-900">{{ summary.name }}</h1>
        <div class="flex items-center gap-4 mt-1">
          <p class="text-slate-500">
            {{ summary.description || "Hệ thống chia sẻ chi phí nội bộ" }}
          </p>
          <div
            class="flex items-center gap-1 px-2 py-0.5 bg-slate-100 rounded text-xs font-mono text-slate-600 border border-slate-200"
            title="Mã mời để chia sẻ cho người khác"
          >
            CODE: <span class="font-bold text-slate-900">{{ summary.inviteCode }}</span>
          </div>
        </div>
      </div>

      <div class="flex gap-3">
        <button class="btn btn-outline px-4" @click="router.push('/')">← Quay lại</button>
        <button
          class="btn btn-primary px-5"
          @click="router.push(`/groups/${groupId}/expenses/new`)"
        >
          + Thêm hóa đơn
        </button>
      </div>
    </header>

    <div class="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <!-- Cột trái: Số dư & Gợi ý ( chiếm 5 cột trên màn hình lớn) -->
      <div class="flex flex-col gap-8 lg:col-span-5">
        <section class="card">
          <h3 class="text-lg font-bold text-slate-900 mb-4 pb-2 border-b border-slate-100">
            Số dư thành viên
          </h3>
          <div class="space-y-1">
            <div
              v-for="bal in summary.balances"
              :key="bal.userId"
              class="flex items-center justify-between py-3 px-1 hover:bg-slate-50 transition-colors rounded-sm"
            >
              <div class="flex items-center gap-3">
                <div
                  class="w-8 h-8 flex items-center justify-center bg-slate-100 rounded-full text-xs font-bold text-slate-600"
                >
                  {{ bal.fullName.substring(0, 2).toUpperCase() }}
                </div>
                <span class="font-medium text-slate-700">{{ bal.fullName }}</span>
              </div>
              <span
                :class="
                  bal.netAmount >= 0 ? 'text-emerald-600 font-bold' : 'text-rose-600 font-bold'
                "
              >
                {{ bal.netAmount > 0 ? "+" : ""
                }}{{ formatMoney(bal.netAmount, summary.defaultCurrency) }}
              </span>
            </div>
          </div>
        </section>

        <section class="p-6 bg-blue-50 border border-blue-100 rounded-sm">
          <h3 class="text-lg font-bold text-blue-900 mb-1">Gợi ý thanh toán</h3>
          <p class="text-sm text-blue-700 mb-6">Các giao dịch tối ưu để xóa nợ nhóm</p>

          <div
            v-if="summary.suggestions.length === 0"
            class="flex flex-col items-center py-6 text-blue-600 bg-white/50 rounded-sm"
          >
            <span class="text-2xl mb-2">🎉</span>
            <p class="font-medium">Nhóm hiện không có nợ nần!</p>
          </div>

          <div v-else class="space-y-3">
            <div
              v-for="(sug, idx) in summary.suggestions"
              :key="idx"
              class="flex flex-col p-4 bg-white border border-blue-200 rounded-sm shadow-sm"
            >
              <div class="flex items-center justify-between gap-2">
                <div class="flex flex-col">
                  <span class="text-xs text-slate-500 uppercase font-bold tracking-wider"
                    >Người trả</span
                  >
                  <span class="font-bold text-slate-900">{{ sug.fromUserName }}</span>
                </div>
                <div class="text-blue-400">→</div>
                <div class="flex flex-col text-right">
                  <span class="text-xs text-slate-500 uppercase font-bold tracking-wider"
                    >Người nhận</span
                  >
                  <span class="font-bold text-slate-900">{{ sug.toUserName }}</span>
                </div>
              </div>
              <div
                class="mt-4 pt-3 border-t border-slate-50 text-right text-lg font-black text-blue-600"
              >
                {{ formatMoney(sug.amount, summary.defaultCurrency) }}
              </div>
            </div>
          </div>
        </section>
      </div>

      <!-- Cột phải: Lịch sử chi tiêu (chiếm 7 cột trên màn hình lớn) -->
      <section class="card lg:col-span-7">
        <h3 class="text-lg font-bold text-slate-900 mb-4 pb-2 border-b border-slate-100">
          Lịch sử chi tiêu
        </h3>

        <div v-if="expenses.length === 0" class="flex flex-col items-center py-20 text-slate-400">
          <div class="text-4xl mb-4">📄</div>
          <p>Chưa có hóa đơn nào được ghi lại.</p>
        </div>

        <div v-else class="divide-y divide-slate-100">
          <div v-for="exp in expenses" :key="exp.id" class="py-5 first:pt-0 last:pb-0">
            <div class="flex justify-between items-start">
              <div class="flex gap-4">
                <div
                  class="w-10 h-10 flex items-center justify-center bg-slate-50 rounded-sm text-xl border border-slate-100"
                >
                  💰
                </div>
                <div>
                  <div class="font-bold text-slate-900 leading-tight">{{ exp.description }}</div>
                  <div class="text-slate-500 text-xs mt-1">
                    {{
                      new Date(exp.expenseDate).toLocaleDateString("vi-VN", {
                        day: "2-digit",
                        month: "long",
                        year: "numeric",
                      })
                    }}
                  </div>
                </div>
              </div>
              <div class="text-right">
                <div class="text-lg font-black text-slate-900">
                  {{ formatMoney(exp.amount, exp.currency) }}
                </div>
                <div class="text-[10px] uppercase font-bold text-slate-400 tracking-tighter mt-1">
                  Trả bởi {{ exp.payerName || exp.payerId }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>

  <div v-else-if="loading" class="flex flex-col items-center justify-center py-40">
    <div
      class="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"
    ></div>
    <p class="mt-4 text-slate-500 font-medium">Đang tải thông tin nhóm...</p>
  </div>
</template>

<style scoped>
/* Scoped styles removed */
</style>
