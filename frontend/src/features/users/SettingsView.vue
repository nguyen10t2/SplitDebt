<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import { ApiClient } from "@/api/client";
import { useAuthStore } from "@/stores/auth";
import { useAppStore } from "@/stores/app";
import { useI18n } from "vue-i18n";

const auth = useAuthStore();
const appStore = useAppStore();
const router = useRouter();
const { t } = useI18n();

const form = ref({
  oldPassword: "",
  newPassword: "",
  confirmPassword: "",
});

const loading = ref(false);
const error = ref("");
const success = ref("");

const handleChangePassword = async () => {
  if (form.value.newPassword.length < 6) {
    error.value = t('settings.passwordMinLength');
    return;
  }
  
  if (form.value.newPassword !== form.value.confirmPassword) {
    error.value = t('settings.passwordMismatch');
    return;
  }
  
  if (form.value.newPassword === form.value.oldPassword) {
    error.value = t('settings.passwordSameAsOld');
    return;
  }
  
  loading.value = true;
  error.value = "";
  success.value = "";
  
  try {
    await ApiClient.post("/users/me/password", {
      oldPassword: form.value.oldPassword,
      newPassword: form.value.newPassword,
    });
    
    success.value = t('settings.successMessage');
    
    setTimeout(async () => {
      await auth.logout();
      router.push("/login");
    }, 2000);
  } catch (e: unknown) {
    if (typeof e === "object" && e !== null && "message" in e) {
      error.value = String((e as { message: unknown }).message);
    } else {
      error.value = t('settings.errorMessage');
    }
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <div class="container px-4">
    <div class="flex flex-col gap-4 mb-8 sm:flex-row sm:items-center sm:justify-between">
      <h1 class="text-3xl font-bold text-slate-900 dark:text-slate-100">{{ $t('settings.title') }}</h1>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <!-- Preferences Section -->
      <div class="lg:col-span-1 flex flex-col gap-6">
        <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-sm p-6 shadow-sm">
          <h2 class="text-xl font-bold text-slate-900 dark:text-slate-100 mb-6 pb-2 border-b border-slate-100 dark:border-slate-700">
            {{ $t('settings.language') }} & {{ $t('settings.theme') }}
          </h2>
          
          <div class="flex flex-col gap-6">
            <div>
              <label class="form-label mb-2 block">{{ $t('settings.language') }}</label>
              <div class="flex gap-2">
                <button 
                  @click="appStore.language = 'vi'"
                  class="flex-1 px-4 py-2 text-sm font-medium rounded-sm border transition-colors"
                  :class="appStore.language === 'vi' 
                    ? 'bg-blue-600 text-white border-blue-600' 
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'"
                >
                  Tiếng Việt
                </button>
                <button 
                  @click="appStore.language = 'en'"
                  class="flex-1 px-4 py-2 text-sm font-medium rounded-sm border transition-colors"
                  :class="appStore.language === 'en' 
                    ? 'bg-blue-600 text-white border-blue-600' 
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'"
                >
                  English
                </button>
              </div>
            </div>

            <div>
              <label class="form-label mb-2 block">{{ $t('settings.theme') }}</label>
              <div class="flex gap-2">
                <button 
                  @click="appStore.theme = 'light'"
                  class="flex-1 px-4 py-2 text-sm font-medium rounded-sm border transition-colors flex items-center justify-center gap-2"
                  :class="appStore.theme === 'light' 
                    ? 'bg-blue-600 text-white border-blue-600' 
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'"
                >
                  <span>☀️</span> {{ $t('settings.light') }}
                </button>
                <button 
                  @click="appStore.theme = 'dark'"
                  class="flex-1 px-4 py-2 text-sm font-medium rounded-sm border transition-colors flex items-center justify-center gap-2"
                  :class="appStore.theme === 'dark' 
                    ? 'bg-blue-600 text-white border-blue-600' 
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'"
                >
                  <span>🌙</span> {{ $t('settings.dark') }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Password Section -->
      <div class="lg:col-span-2">
        <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-sm p-6 shadow-sm">
          <h2 class="text-xl font-bold text-slate-900 dark:text-slate-100 mb-6 pb-2 border-b border-slate-100 dark:border-slate-700">
            {{ $t('settings.changePassword') }}
          </h2>
          
          <form @submit.prevent="handleChangePassword" class="flex flex-col gap-5">
            <div>
              <label class="form-label">{{ $t('settings.oldPassword') }}</label>
              <input
                v-model="form.oldPassword"
                type="password"
                placeholder="••••••••"
                required
                class="form-input"
              />
            </div>

            <div>
              <label class="form-label">{{ $t('settings.newPassword') }}</label>
              <input
                v-model="form.newPassword"
                type="password"
                placeholder="••••••••"
                required
                class="form-input"
                minlength="6"
              />
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {{ $t('settings.passwordMinLength') }}
              </p>
            </div>
            
            <div>
              <label class="form-label">{{ $t('settings.confirmPassword') }}</label>
              <input
                v-model="form.confirmPassword"
                type="password"
                placeholder="••••••••"
                required
                class="form-input"
                minlength="6"
              />
            </div>

            <div
              v-if="error"
              class="p-3 text-sm rounded-sm bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-900/50"
            >
              {{ error }}
            </div>
            
            <div
              v-if="success"
              class="p-3 text-sm rounded-sm bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/50"
            >
              {{ success }}
            </div>

            <div class="flex justify-end mt-4">
              <button type="submit" class="px-6 py-2 btn btn-primary" :disabled="loading || !!success">
                {{ loading ? $t('auth.processing') : $t('settings.savePassword') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>
