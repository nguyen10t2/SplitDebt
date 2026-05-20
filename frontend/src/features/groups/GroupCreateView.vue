<script setup lang="ts">
import { ref } from "vue";
import { ApiClient } from "@/api/client";
import { useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import type { GroupResponse } from "@/dto/group";

const router = useRouter();
const { t } = useI18n();
const form = ref({
  name: "",
  description: "",
  defaultCurrency: "VND",
});

const loading = ref(false);
const error = ref("");

const handleSubmit = async () => {
  loading.value = true;
  error.value = "";
  try {
    const { data } = await ApiClient.post<GroupResponse>("/groups", form.value);
    router.push(`/groups/${data.id}`);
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
</script>

<template>
  <div class="container flex justify-center px-4">
    <div class="w-full max-w-xl card">
      <h1 class="text-2xl font-bold text-slate-900 dark:text-slate-100">{{ $t('dashboard.create.title') }}</h1>
      <p class="mt-1 text-slate-500 dark:text-slate-400">
        {{ $t('dashboard.create.subtitle') }}
      </p>

      <form @submit.prevent="handleSubmit" class="flex flex-col gap-5 mt-8">
        <div>
          <label class="form-label">{{ $t('dashboard.create.name') }}</label>
          <input
            v-model="form.name"
            type="text"
            :placeholder="$t('dashboard.create.namePlaceholder')"
            required
            class="form-input"
          />
        </div>

        <div>
          <label class="form-label">{{ $t('dashboard.create.description') }}</label>
          <textarea
            v-model="form.description"
            rows="3"
            :placeholder="$t('dashboard.create.descriptionPlaceholder')"
            class="form-input"
          ></textarea>
        </div>

        <div>
          <label class="form-label">{{ $t('dashboard.create.currency') }}</label>
          <select v-model="form.defaultCurrency" class="form-input">
            <option value="VND">{{ $t('dashboard.create.currencyVND') }}</option>
            <option value="USD">{{ $t('dashboard.create.currencyUSD') }}</option>
          </select>
        </div>

        <div
          v-if="error"
          class="p-3 text-sm rounded-sm bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-900/50"
        >
          {{ error }}
        </div>

        <div class="flex flex-col-reverse gap-3 mt-4 sm:flex-row sm:justify-end">
          <button type="button" class="px-6 btn btn-outline" @click="router.back()">{{ $t('dashboard.cancel') }}</button>
          <button type="submit" class="px-8 btn btn-primary" :disabled="loading">
            {{ loading ? $t('dashboard.create.submitting') : $t('dashboard.create.submit') }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
/* Scoped styles removed */
</style>
