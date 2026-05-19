<script setup lang="ts">
import { ref } from "vue";
import { useAuthStore } from "@/stores/auth";
import { useRouter } from "vue-router";

const auth = useAuthStore();
const router = useRouter();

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
    const err = e as { message?: string };
    error.value = err.message || "Không thể gửi mã OTP";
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
    const err = e as { message?: string };
    error.value = err.message || "Đăng ký thất bại";
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <div class="container flex items-center justify-center min-h-[calc(100vh-16rem)] px-4">
    <div class="w-full max-w-md card">
      <template v-if="step === 1">
        <h1 class="text-2xl font-bold text-slate-900">Tạo tài khoản</h1>
        <p class="mt-1 text-slate-500">Bắt đầu chia sẻ chi phí cùng đồng nghiệp</p>

        <form @submit.prevent="handleRequestOtp" class="flex flex-col gap-5 mt-8">
          <div>
            <label class="form-label">Họ và tên</label>
            <input
              v-model="form.fullName"
              type="text"
              placeholder="Nguyễn Văn A"
              required
              class="form-input"
            />
          </div>

          <div>
            <label class="form-label">Email công việc</label>
            <input
              v-model="form.email"
              type="email"
              placeholder="email@congty.com"
              required
              class="form-input"
            />
          </div>

          <div>
            <label class="form-label">Mật khẩu</label>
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
            class="p-3 text-sm rounded-sm bg-red-50 text-red-600 border border-red-100"
          >
            {{ error }}
          </div>

          <button type="submit" class="w-full py-3 btn btn-primary" :disabled="loading">
            {{ loading ? "Đang gửi OTP..." : "Tiếp tục" }}
          </button>
        </form>
      </template>

      <template v-else>
        <h1 class="text-2xl font-bold text-slate-900">Xác thực OTP</h1>
        <p class="mt-1 text-slate-500">
          Mã xác thực đã được gửi tới <b>{{ form.email }}</b>
        </p>

        <form @submit.prevent="handleSignup" class="flex flex-col gap-5 mt-8">
          <div>
            <label class="form-label">Mã OTP (6 chữ số)</label>
            <input
              v-model="form.otp"
              type="text"
              placeholder="123456"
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
            {{ loading ? "Đang xác thực..." : "Hoàn tất đăng ký" }}
          </button>

          <button
            type="button"
            @click="step = 1"
            class="text-sm text-slate-500 hover:text-slate-800"
            :disabled="loading"
          >
            Quay lại chỉnh sửa email
          </button>
        </form>
      </template>

      <div class="mt-8 text-center">
        <p class="text-sm text-slate-600">
          Đã có tài khoản?
          <router-link to="/login" class="font-semibold text-blue-600 hover:underline"
            >Đăng nhập</router-link
          >
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Scoped styles removed */
</style>
