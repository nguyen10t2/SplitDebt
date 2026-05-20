<script setup lang="ts">
import { ref, onMounted } from "vue";
import { useAuthStore } from "@/stores/auth";
import { useRoute, useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import { ApiClient } from "@/api/client";

const auth = useAuthStore();
const route = useRoute();
const router = useRouter();
const { t } = useI18n();

const form = ref({
  email: "",
  password: "",
});

const error = ref("");
const loading = ref(false);

onMounted(async () => {
  const token = route.query.token as string;
  if (token) {
    loading.value = true;
    try {
      ApiClient.setToken(token);
      await auth.fetchProfile();
      // Clean up URL
      router.replace("/");
    } catch (e) {
      error.value = t("auth.unknownError");
      loading.value = false;
    }
  }
});

const handleLogin = async () => {
  error.value = "";
  loading.value = true;
  try {
    await auth.login(form.value);
    router.push("/");
  } catch (e: unknown) {
    if (typeof e === "object" && e !== null && "message" in e) {
      error.value = String((e as { message: unknown }).message);
    } else {
      error.value = t("auth.unknownError");
    }
  } finally {
    loading.value = false;
  }
};

const loginWithGoogle = () => {
  const apiBase = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
  window.location.href = `${apiBase}/users/auth/google`;
};
</script>

<template>
  <div class="container flex items-center justify-center min-h-[calc(100vh-16rem)] px-4">
    <div class="w-full max-w-md card">
      <h1 class="text-2xl font-bold text-slate-900 dark:text-slate-100">{{ $t('auth.login') }}</h1>
      <p class="mt-1 text-slate-500 dark:text-slate-400">{{ $t('auth.welcomeBack') }}</p>
      
      <button 
        @click="loginWithGoogle" 
        :disabled="loading"
        class="w-full mt-6 py-3 px-4 border border-slate-300 dark:border-slate-700 rounded-sm text-sm font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center justify-center gap-3"
      >
        <svg class="w-5 h-5" viewBox="0 0 24 24">
          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          <path d="M1 1h22v22H1z" fill="none"/>
        </svg>
        {{ $t('auth.continueWithGoogle') }}
      </button>

      <div class="relative flex items-center py-5">
        <div class="flex-grow border-t border-slate-200 dark:border-slate-700"></div>
        <span class="flex-shrink-0 mx-4 text-slate-400 text-xs font-bold uppercase">{{ $t('auth.orEmail') }}</span>
        <div class="flex-grow border-t border-slate-200 dark:border-slate-700"></div>
      </div>

      <form @submit.prevent="handleLogin" class="flex flex-col gap-5">
        <div>
          <label class="form-label">{{ $t('auth.email') }}</label>
          <input
            v-model="form.email"
            type="email"
            :placeholder="$t('auth.emailPlaceholder')"
            required
            class="form-input"
          />
        </div>

        <div>
          <label class="form-label">{{ $t('auth.password') }}</label>
          <input v-model="form.password" type="password" required class="form-input" />
        </div>

        <div class="flex items-center justify-between mt-2 mb-4">
          <router-link to="/forgot-password" class="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline">
            {{ $t('auth.forgotPassword') }}
          </router-link>
        </div>

        <div
          v-if="error"
          class="p-3 text-sm rounded-sm bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-900/50"
        >
          {{ error }}
        </div>

        <button type="submit" class="w-full py-3 btn btn-primary" :disabled="loading">
          {{ loading ? $t('auth.processing') : $t('auth.login') }}
        </button>
      </form>

      <div class="mt-8 text-center">
        <p class="text-sm text-slate-600 dark:text-slate-400">
          {{ $t('auth.noAccount') }}
          <router-link to="/signup" class="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >{{ $t('auth.registerNow') }}</router-link
          >
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Scoped styles removed */
</style>
