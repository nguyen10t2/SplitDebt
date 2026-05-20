<script setup lang="ts">
import { ref } from "vue";
import { useAuthStore } from "@/stores/auth";
import { useRouter } from "vue-router";
import { useI18n } from "vue-i18n";

const auth = useAuthStore();
const router = useRouter();
const { t } = useI18n();

const form = ref({
  email: "",
  password: "",
});

const error = ref("");
const loading = ref(false);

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
</script>

<template>
  <div class="container flex items-center justify-center min-h-[calc(100vh-16rem)] px-4">
    <div class="w-full max-w-md card">
      <h1 class="text-2xl font-bold text-slate-900 dark:text-slate-100">{{ $t('auth.login') }}</h1>
      <p class="mt-1 text-slate-500 dark:text-slate-400">{{ $t('auth.welcomeBack') }}</p>

      <form @submit.prevent="handleLogin" class="flex flex-col gap-5 mt-8">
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
