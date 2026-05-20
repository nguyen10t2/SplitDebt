<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import { ApiClient } from "@/api/client";
import { useI18n } from "vue-i18n";

const router = useRouter();
const { t } = useI18n();

const step = ref<1 | 2>(1);
const form = ref({
  email: "",
  otp: "",
  newPassword: "",
  confirmPassword: "",
});

const loading = ref(false);
const error = ref("");
const success = ref("");

const handleRequestOtp = async () => {
  if (!form.value.email) return;
  
  loading.value = true;
  error.value = "";
  try {
    await ApiClient.post("/users/forgot-password/otp", {
      email: form.value.email,
    });
    // Regardless of whether the email exists, we go to step 2 
    // to prevent email enumeration attacks.
    step.value = 2;
  } catch (e: unknown) {
    if (typeof e === "object" && e !== null && "message" in e) {
      error.value = String((e as { message: unknown }).message);
    } else {
      error.value = t("auth.sendOtpGenericError");
    }
  } finally {
    loading.value = false;
  }
};

const handleResetPassword = async () => {
  if (form.value.newPassword.length < 6) {
    error.value = t('settings.passwordMinLength');
    return;
  }
  
  if (form.value.newPassword !== form.value.confirmPassword) {
    error.value = t('settings.passwordMismatch');
    return;
  }
  
  loading.value = true;
  error.value = "";
  try {
    await ApiClient.post("/users/forgot-password/reset", {
      email: form.value.email,
      otp: form.value.otp,
      newPassword: form.value.newPassword,
    });
    
    success.value = t('auth.resetPasswordSuccess');
    setTimeout(() => {
      router.push("/login");
    }, 2000);
  } catch (e: unknown) {
    if (typeof e === "object" && e !== null && "message" in e) {
      error.value = String((e as { message: unknown }).message);
    } else {
      error.value = t("auth.invalidOtp");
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
        <h1 class="text-2xl font-bold text-slate-900 dark:text-slate-100">{{ $t('auth.forgotPasswordTitle') }}</h1>
        <p class="mt-1 text-slate-500 dark:text-slate-400">{{ $t('auth.forgotPasswordSubtitle') }}</p>

        <form @submit.prevent="handleRequestOtp" class="flex flex-col gap-5 mt-8">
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

          <div
            v-if="error"
            class="p-3 text-sm rounded-sm bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-900/50"
          >
            {{ error }}
          </div>

          <button type="submit" class="w-full py-3 btn btn-primary" :disabled="loading">
            {{ loading ? $t('auth.sendOtpLoading') : $t('auth.getOtp') }}
          </button>
        </form>
      </template>

      <template v-else>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-slate-100">{{ $t('auth.resetPasswordTitle') }}</h1>
        <p class="mt-1 text-slate-500 dark:text-slate-400">
          {{ $t('auth.otpSentTo', { email: form.email }) }}
        </p>

        <form @submit.prevent="handleResetPassword" class="flex flex-col gap-5 mt-8">
          <div>
            <label class="form-label">{{ $t('auth.otpLabelDigits') }}</label>
            <input
              v-model="form.otp"
              type="text"
              maxlength="6"
              :placeholder="$t('auth.otpPlaceholder')"
              required
              class="tracking-widest text-center form-input text-lg font-bold"
            />
          </div>
          
          <div>
            <label class="form-label">{{ $t('auth.newPassword') }}</label>
            <input
              v-model="form.newPassword"
              type="password"
              placeholder="••••••••"
              required
              class="form-input"
              minlength="6"
            />
          </div>
          
          <div>
            <label class="form-label">{{ $t('auth.confirmNewPassword') }}</label>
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

          <button type="submit" class="w-full py-3 btn btn-primary" :disabled="loading || !!success">
            {{ loading ? $t('auth.processing') : $t('auth.login') }}
          </button>
          
          <div class="text-center mt-2">
            <button
              type="button"
              @click="step = 1"
              class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              :disabled="loading || !!success"
            >
              {{ $t('auth.backToEmail') }}
            </button>
          </div>
        </form>
      </template>

      <div class="mt-8 text-center" v-if="step === 1">
        <p class="text-sm text-slate-600 dark:text-slate-400">
          {{ $t('auth.rememberPassword') }}
          <router-link to="/login" class="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >{{ $t('auth.login') }}</router-link
          >
        </p>
      </div>
    </div>
  </div>
</template>
