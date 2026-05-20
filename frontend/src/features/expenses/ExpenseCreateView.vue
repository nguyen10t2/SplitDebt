<script setup lang="ts">
import { ref, onMounted, computed, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ApiClient } from "@/api/client";
import { useAuthStore } from "@/stores/auth";
import { useI18n } from "vue-i18n";
import type { GroupResponse, GroupMemberResponse } from "@/dto/group";
import type { CreateExpenseRequest } from "@/dto/expense";

const auth = useAuthStore();
const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const groupId = route.params.id as string;

const group = ref<GroupResponse | null>(null);
const members = ref<GroupMemberResponse[]>([]);
const loading = ref(true);
const error = ref("");

const form = ref<Omit<CreateExpenseRequest, "shares">>({
  groupId,
  payerId: auth.user?.id || "",
  amount: 0,
  currency: "VND",
  description: "",
  splitType: "EQUAL",
  expenseDate: new Date().toISOString().slice(0, 16), // datetime-local format
});

const includePayer = ref(true);

interface ShareInput {
  userId: string;
  shareAmount: number;
  sharePercentage: number;
  isSelected: boolean;
}

const shares = ref<ShareInput[]>([]);

const payerShareData = computed(() => shares.value.find((s) => s.userId === form.value.payerId));

const filteredShares = computed(() => {
  return shares.value.filter((s) => s.userId !== form.value.payerId);
});

const totalSelectedAmount = computed(() =>
  shares.value.filter((s) => s.isSelected).reduce((sum, s) => sum + s.shareAmount, 0),
);
const totalPercentage = computed(() =>
  shares.value.filter((s) => s.isSelected).reduce((sum, s) => sum + s.sharePercentage, 0),
);

// Reset values when deselected in manual modes
watch(
  () => shares.value.map((s) => s.isSelected),
  (newSelected, oldSelected) => {
    if (form.value.splitType === "EQUAL") return;

    shares.value.forEach((s, idx) => {
      if (!s.isSelected && oldSelected && oldSelected[idx] === true) {
        s.shareAmount = 0;
        s.sharePercentage = 0;
      }
    });
  },
);

// Sync includePayer toggle with payer's isSelected state
watch(includePayer, (val) => {
  if (payerShareData.value) {
    payerShareData.value.isSelected = val;
  }
});

const payerShare = computed(() => {
  if (!includePayer.value) return 0;
  if (form.value.splitType === "EQUAL") {
    const selectedCount = shares.value.filter((s) => s.isSelected).length;
    if (selectedCount === 0) return 0;
    const base = Math.floor(form.value.amount / selectedCount);
    return base;
  }
  return payerShareData.value?.shareAmount || 0;
});

const payerPercentage = computed(() => {
  if (!includePayer.value) return 0;
  if (form.value.splitType === "EQUAL") {
    const selectedCount = shares.value.filter((s) => s.isSelected).length;
    if (selectedCount === 0) return 0;
    return Number(((1 / selectedCount) * 100).toFixed(2));
  }
  return payerShareData.value?.sharePercentage || 0;
});

const fetchData = async () => {
  try {
    const [groupRes, membersRes] = await Promise.all([
      ApiClient.get<GroupResponse>(`/groups/${groupId}`),
      ApiClient.get<GroupMemberResponse[]>(`/groups/${groupId}/members`),
    ]);
    group.value = groupRes.data;
    members.value = membersRes.data;
    form.value.currency = group.value.defaultCurrency;

    // Initialize shares
    shares.value = members.value.map((m) => ({
      userId: m.userId,
      shareAmount: 0,
      sharePercentage: 0,
      isSelected: true,
    }));
  } catch (e: unknown) {
    if (typeof e === "object" && e !== null && "message" in e) {
      error.value = String((e as { message: unknown }).message);
    } else {
      error.value = t('expense.unknownError');
    }
  } finally {
    loading.value = false;
  }
};

onMounted(fetchData);

// Logic chia tiền tự động
const redistributeEqual = () => {
  const selectedCount = shares.value.filter((s) => s.isSelected).length;
  if (selectedCount === 0) return;

  const equalAmount = Math.floor(form.value.amount / selectedCount);
  const remainder = form.value.amount % selectedCount;

  // Find first selected person to give the remainder
  let remainderApplied = false;

  shares.value.forEach((s) => {
    if (s.isSelected) {
      s.shareAmount = equalAmount;
      if (!remainderApplied) {
        s.shareAmount += remainder;
        remainderApplied = true;
      }
      s.sharePercentage = Number(((s.shareAmount / form.value.amount) * 100).toFixed(2));
    } else {
      s.shareAmount = 0;
      s.sharePercentage = 0;
    }
  });
};

watch(
  [
    () => form.value.amount,
    () => form.value.splitType,
    () => includePayer.value,
    () => shares.value.map((s) => s.isSelected),
  ],
  () => {
    if (form.value.splitType === "EQUAL") {
      redistributeEqual();
    }
  },
  { deep: true },
);

const isValid = computed(() => {
  if (!form.value.description || form.value.amount <= 0 || !form.value.payerId) return false;

  const selectedCount = shares.value.filter((s) => s.isSelected).length;
  if (selectedCount === 0) return false;

  if (form.value.splitType === "EXACT") {
    return Math.abs(totalSelectedAmount.value - form.value.amount) < 0.01;
  }

  if (form.value.splitType === "PERCENTAGE") {
    return Math.abs(totalPercentage.value - 100) < 0.01;
  }

  return true;
});

const validationMessage = computed(() => {
  if (form.value.amount <= 0) return t('expense.invalidAmount');
  if (!form.value.description) return t('expense.invalidDescription');

  const selectedCount = shares.value.filter((s) => s.isSelected).length;
  if (selectedCount === 0) return t('expense.selectAtLeastOne');

  if (form.value.splitType === "EXACT") {
    const diff = form.value.amount - totalSelectedAmount.value;
    if (Math.abs(diff) > 0.01)
      return t('expense.totalMismatch', {
        total: totalSelectedAmount.value.toLocaleString(),
        amount: form.value.amount.toLocaleString()
      });
  }

  if (form.value.splitType === "PERCENTAGE") {
    if (Math.abs(totalPercentage.value - 100) > 0.01)
      return t('expense.percentageMismatch', { total: totalPercentage.value });
  }

  return "";
});

const handleSubmit = async () => {
  error.value = "";
  if (!isValid.value) {
    error.value = validationMessage.value || t('expense.checkSplit');
    return;
  }

  try {
    const finalShares = shares.value
      .filter((s) => s.isSelected)
      .map((s) => ({
        userId: s.userId,
        shareAmount: s.shareAmount,
        sharePercentage:
          form.value.splitType === "PERCENTAGE" ? s.sharePercentage * 100 : undefined,
      }));

    const payload: CreateExpenseRequest = {
      ...form.value,
      expenseDate: form.value.expenseDate
        ? new Date(form.value.expenseDate).toISOString()
        : undefined,
      shares: finalShares,
    } as CreateExpenseRequest;
    await ApiClient.post("/expenses", payload);
    router.push(`/groups/${groupId}`);
  } catch (e: unknown) {
    if (typeof e === "object" && e !== null && "message" in e) {
      error.value = String((e as { message: unknown }).message);
    } else {
      error.value = t('expense.unknownError');
    }
  }
};
</script>

<template>
  <div class="container px-4 py-6" v-if="!loading">
    <header class="flex flex-col gap-4 mb-8 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 class="text-3xl font-bold text-slate-900 dark:text-slate-100">{{ $t('expense.title') }}</h1>
        <p class="mt-1 text-slate-500 dark:text-slate-400 font-medium">{{ $t('expense.groupName', { name: group?.name }) }}</p>
      </div>
      <button class="btn btn-outline px-6" @click="router.back()">{{ $t('expense.cancel') }}</button>
    </header>

    <div class="grid grid-cols-1 gap-8 lg:grid-cols-2">
      <!-- Cột trái: Thông tin chính -->
      <div class="card h-fit">
        <h3 class="text-lg font-bold text-slate-900 dark:text-slate-100 mb-6 pb-2 border-b border-slate-100 dark:border-slate-700">
          {{ $t('expense.details') }}
        </h3>
        <form @submit.prevent="handleSubmit" class="flex flex-col gap-5">
          <div>
            <label class="form-label">{{ $t('expense.description') }}</label>
            <input
              v-model="form.description"
              type="text"
              :placeholder="$t('expense.descriptionPlaceholder')"
              required
              class="form-input"
            />
          </div>

          <div>
            <label class="form-label">{{ $t('expense.amount') }}</label>
            <div class="relative">
              <input
                v-model.number="form.amount"
                type="number"
                min="1"
                step="any"
                required
                class="form-input pr-20"
              />
              <span
                class="absolute right-3 top-1/2 -translate-y-1/2 font-bold text-slate-400 pointer-events-none uppercase text-sm"
                >{{ form.currency }}</span
              >
            </div>
          </div>

          <div>
            <label class="form-label">{{ $t('expense.payer') }}</label>
            <div
              class="form-input bg-slate-50 dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2 border-slate-200 dark:border-slate-700"
            >
              <span class="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
              {{ auth.user?.fullName }} ({{ $t('expense.you') }})
            </div>
          </div>

          <div>
            <label class="form-label">{{ $t('expense.date') }}</label>
            <input v-model="form.expenseDate" type="datetime-local" class="form-input" />
          </div>

          <div>
            <label class="form-label">{{ $t('expense.splitType') }}</label>
            <div class="grid grid-cols-3 gap-2">
              <button
                type="button"
                class="px-2 py-2 text-xs font-bold rounded-sm border transition-colors uppercase tracking-tight"
                :class="
                  form.splitType === 'EQUAL'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                "
                @click="form.splitType = 'EQUAL'"
              >
                {{ $t('expense.splitEqual') }}
              </button>
              <button
                type="button"
                class="px-2 py-2 text-xs font-bold rounded-sm border transition-colors uppercase tracking-tight"
                :class="
                  form.splitType === 'EXACT'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                "
                @click="form.splitType = 'EXACT'"
              >
                {{ $t('expense.splitExact') }}
              </button>
              <button
                type="button"
                class="px-2 py-2 text-xs font-bold rounded-sm border transition-colors uppercase tracking-tight"
                :class="
                  form.splitType === 'PERCENTAGE'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                "
                @click="form.splitType = 'PERCENTAGE'"
              >
                {{ $t('expense.splitPercentage') }}
              </button>
            </div>
          </div>

          <div
            v-if="error"
            class="p-3 text-sm rounded-sm bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-900/50"
          >
            {{ error }}
          </div>

          <button type="submit" class="w-full py-4 btn btn-primary mt-4" :disabled="!isValid">
            {{ $t('expense.save') }}
          </button>
        </form>
      </div>

      <!-- Cột phải: Phân chia chi tiết -->
      <div class="card h-fit">
        <div class="flex items-center justify-between mb-1">
          <h3 class="text-lg font-bold text-slate-900 dark:text-slate-100">{{ $t('expense.splitWith') }}</h3>
          <label class="flex items-center gap-2 cursor-pointer group">
            <span
              class="text-xs font-bold text-slate-500 group-hover:text-blue-600 transition-colors"
              >{{ $t('expense.includeMe') }}</span
            >
            <div class="relative inline-flex items-center">
              <input type="checkbox" v-model="includePayer" class="sr-only peer" />
              <div
                class="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"
              ></div>
            </div>
          </label>
        </div>
        <p class="text-sm text-slate-500 dark:text-slate-400 mb-6 pb-2 border-b border-slate-100 dark:border-slate-700">
          {{ $t('expense.splitWithDesc') }}
        </p>

        <div class="space-y-1">
          <!-- Payer Row -->
          <div
            v-if="includePayer"
            class="flex items-center justify-between py-3 px-2 rounded-sm bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 mb-2"
          >
            <div class="flex items-center gap-3 flex-1">
              <div
                class="w-5 h-5 flex items-center justify-center bg-blue-600 rounded-sm text-white"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  class="h-3 w-3"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fill-rule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clip-rule="evenodd"
                  />
                </svg>
              </div>
              <div class="flex flex-col">
                <span class="font-bold text-blue-900 dark:text-blue-300 leading-none"
                  >{{ auth.user?.fullName }} ({{ $t('expense.you') }})</span
                >
                <span class="text-[10px] text-blue-500 mt-1 uppercase font-black"
                  >{{ $t('expense.fixedPayer') }}</span
                >
              </div>
            </div>

            <div class="w-44" v-if="form.splitType !== 'EQUAL' && payerShareData">
              <div class="relative">
                <input
                  type="number"
                  v-model.number="payerShareData.shareAmount"
                  v-if="form.splitType === 'EXACT'"
                  class="w-full text-right py-2 px-3 pr-12 border border-blue-200 rounded-sm focus:border-blue-500 outline-none font-bold bg-white text-blue-900"
                  placeholder="0"
                />
                <input
                  type="number"
                  v-model.number="payerShareData.sharePercentage"
                  v-if="form.splitType === 'PERCENTAGE'"
                  class="w-full text-right py-2 px-3 pr-8 border border-blue-200 rounded-sm focus:border-blue-500 outline-none font-bold bg-white text-blue-900"
                  max="100"
                  placeholder="0"
                />
                <span
                  class="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-black text-blue-400 pointer-events-none uppercase"
                >
                  {{ form.splitType === "EXACT" ? form.currency : "%" }}
                </span>
              </div>
            </div>

            <div class="text-right" v-else>
              <div class="font-black text-blue-600">
                {{
                  form.splitType === "PERCENTAGE"
                    ? payerPercentage + "%"
                    : payerShare.toLocaleString($i18n.locale === 'vi' ? 'vi-VN' : 'en-US')
                }}
              </div>
              <div
                v-if="form.splitType !== 'PERCENTAGE'"
                class="text-[10px] text-blue-400 font-black uppercase"
              >
                {{ form.currency }}
              </div>
            </div>
          </div>

          <!-- Other Members Rows -->
          <div
            v-for="s in filteredShares"
            :key="s.userId"
            class="flex items-center justify-between py-3 px-2 rounded-sm transition-colors"
            :class="s.isSelected ? 'bg-slate-50 dark:bg-slate-800/50' : 'opacity-60'"
          >
            <div class="flex items-center gap-3 flex-1">
              <input
                type="checkbox"
                v-model="s.isSelected"
                class="w-5 h-5 rounded-sm border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <div class="flex flex-col">
                <span class="font-bold text-slate-700 dark:text-slate-300 leading-none">{{
                  members.find((m) => m.userId === s.userId)?.fullName || s.userId
                }}</span>
                <span class="text-[10px] text-slate-400 mt-1 uppercase font-black"
                  >{{ $t('expense.groupMember') }}</span
                >
              </div>
            </div>

            <div class="w-44" v-if="form.splitType !== 'EQUAL'">
              <div class="relative">
                <input
                  type="number"
                  v-model.number="s.shareAmount"
                  v-if="form.splitType === 'EXACT'"
                  class="w-full text-right py-2 px-3 pr-12 border border-slate-200 rounded-sm focus:border-blue-500 outline-none font-bold transition-all"
                  :class="!s.isSelected ? 'bg-slate-50 text-slate-300' : 'bg-white text-slate-900'"
                  :disabled="!s.isSelected"
                  placeholder="0"
                />
                <input
                  type="number"
                  v-model.number="s.sharePercentage"
                  v-if="form.splitType === 'PERCENTAGE'"
                  class="w-full text-right py-2 px-3 pr-8 border border-slate-200 rounded-sm focus:border-blue-500 outline-none font-bold transition-all"
                  :class="!s.isSelected ? 'bg-slate-50 text-slate-300' : 'bg-white text-slate-900'"
                  :disabled="!s.isSelected"
                  max="100"
                  placeholder="0"
                />
                <span
                  class="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-400 pointer-events-none uppercase"
                >
                  {{ form.splitType === "EXACT" ? form.currency : "%" }}
                </span>
              </div>
            </div>

            <div class="text-right" v-else>
              <div class="font-bold text-slate-900 dark:text-slate-100">
                {{ s.shareAmount.toLocaleString($i18n.locale === 'vi' ? 'vi-VN' : 'en-US') }}
              </div>
              <div class="text-[10px] text-slate-400 font-black uppercase">{{ form.currency }}</div>
            </div>
          </div>
        </div>

        <div class="mt-8 pt-6 border-t border-slate-100 dark:border-slate-700" v-if="form.splitType !== 'EQUAL'">
          <div class="flex flex-col gap-2 bg-slate-900 text-white p-4 rounded-sm">
            <div class="flex justify-between items-center">
              <span class="font-bold text-sm uppercase tracking-widest opacity-70"
                >{{ $t('expense.totalPeople') }}</span
              >
              <div class="text-right">
                <div
                  class="text-xl font-black"
                  :class="{
                    'text-rose-400': !isValid && validationMessage,
                    'text-emerald-400': isValid,
                  }"
                >
                  {{
                    form.splitType === "EXACT"
                      ? totalSelectedAmount.toLocaleString($i18n.locale === 'vi' ? 'vi-VN' : 'en-US')
                      : totalPercentage + "%"
                  }}
                </div>
              </div>
            </div>
            <div
              v-if="validationMessage"
              class="text-[10px] font-bold text-rose-400 uppercase border-t border-white/10 pt-2"
            >
              ⚠️ {{ validationMessage }}
            </div>
            <div
              v-else
              class="text-[10px] font-bold text-emerald-400 uppercase border-t border-white/10 pt-2"
            >
              ✅ {{ $t('expense.valid') }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div v-else class="flex flex-col items-center justify-center py-40">
    <div
      class="w-12 h-12 border-4 border-blue-200 dark:border-slate-700 border-t-blue-600 dark:border-t-blue-500 rounded-full animate-spin"
    ></div>
    <p class="mt-4 text-slate-500 dark:text-slate-400 font-medium">{{ $t('expense.loading') }}</p>
  </div>
</template>
