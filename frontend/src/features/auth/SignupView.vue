<script setup lang="ts">
import { ref } from "vue";
import { useAuthStore } from "@/stores/auth";
import { useRouter } from "vue-router";
import { useI18n } from "vue-i18n";

const auth = useAuthStore();
const router = useRouter();
const { t } = useI18n();

const step = ref(1); // 1: Details, 2: OTP
const form = ref({
  fullName: "",
  email: "",
  password: "",
  otp: "",
});

const error = ref("");
const loading = ref(false);

const handleRequestOtp = async () => {
  error.value = "";
  loading.value = true;
  try {
    await auth.requestOtp(form.value.email);
    step.value = 2;
  } catch (e: unknown) {
    if (typeof e === "object" && e !== null && "message" in e) {
      error.value = String((e as { message: unknown }).message);
    } else {
      error.value = t('auth.sendOtpError');
    }
  } finally {
    loading.value = false;
  }
};

const handleSignup = async () => {
  error.value = "";
  loading.value = true;
  try {
    await auth.signup(form.value);
    router.push("/login");
  } catch (e: unknown) {
    if (typeof e === "object" && e !== null && "message" in e) {
      error.value = String((e as { message: unknown }).message);
    } else {
      error.value = t('auth.signupError');
    }
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <div class="container flex items-center justify-center min-h-[calc(100vh-16rem)] px-4">
    <div class="w-full max-w-md card">
      <template v-if="step === 1">
        <h1 class="text-2xl font-bold text-slate-900 dark:text-slate-100">{{ $t('auth.createAccount') }}</h1>
        <p class="mt-1 text-slate-500 dark:text-slate-400">{{ $t('auth.createAccountSubtitle') }}</p>

        <form @submit.prevent="handleRequestOtp" class="flex flex-col gap-5 mt-8">
          <div>
            <label class="form-label">{{ $t('auth.fullName') }}</label>
            <input
              v-model="form.fullName"
              type="text"
              :placeholder="$t('auth.fullNamePlaceholder')"
              required
              class="form-input"
            />
          </div>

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
            <input
              v-model="form.password"
              type="password"
              minlength="6"
              required
              class="form-input"
            />
          </div>

          <div
            v-if="error"
            class="p-3 text-sm rounded-sm bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-900/50"
          >
            {{ error }}
          </div>

          <button type="submit" class="w-full py-3 btn btn-primary" :disabled="loading">
            {{ loading ? $t('auth.sendOtp') : $t('auth.continue') }}
          </button>
        </form>
      </template>

      <template v-else>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-slate-100">{{ $t('auth.verifyOtp') }}</h1>
        <p class="mt-1 text-slate-500 dark:text-slate-400">
          {{ $t('auth.otpSent', { email: form.email }) }}
        </p>

        <form @submit.prevent="handleSignup" class="flex flex-col gap-5 mt-8">
          <div>
            <label class="form-label">{{ $t('auth.otpLabel') }}</label>
            <input
              v-model="form.otp"
              type="text"
              :placeholder="$t('auth.otpPlaceholder')"
              pattern="\d{6}"
              maxlength="6"
              required
              class="form-input text-center text-2xl tracking-[1em] font-mono"
            />
          </div>

          <div
            v-if="error"
            class="p-3 text-sm rounded-sm bg-red-50 text-red-600 border border-red-100"
          >
            {{ error }}
          </div>

          <button type="submit" class="w-full py-3 btn btn-primary" :disabled="loading">
            {{ loading ? $t('auth.verifying') : $t('auth.finishSignup') }}
          </button>

          <button
            type="button"
            @click="step = 1"
            class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            :disabled="loading"
          >
            {{ $t('auth.backToEmail') }}
          </button>
        </form>
      </template>

      <div class="mt-8 text-center">
        <p class="text-sm text-slate-600 dark:text-slate-400">
          {{ $t('auth.alreadyHaveAccount') }}
          <router-link to="/login" class="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >{{ $t('auth.login') }}</router-link
          >
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Scoped styles removed */
</style>
