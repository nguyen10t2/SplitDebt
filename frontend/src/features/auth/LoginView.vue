<script setup lang="ts">
import { ref } from "vue";
import { useAuthStore } from "@/stores/auth";
import { useRouter } from "vue-router";

const auth = useAuthStore();
const router = useRouter();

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
    if (e instanceof Error) {
      error.value = e.message;
    } else if (typeof e === "object" && e !== null && "message" in e) {
      error.value = String((e as { message: unknown }).message);
    } else {
      error.value = "Đã có lỗi xảy ra";
    }
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <div class="container flex items-center justify-center min-h-[calc(100vh-16rem)] px-4">
    <div class="w-full max-w-md card">
      <h1 class="text-2xl font-bold text-slate-900">Đăng nhập</h1>
      <p class="mt-1 text-slate-500">Chào mừng bạn quay lại SplitDebt</p>

      <form @submit.prevent="handleLogin" class="flex flex-col gap-5 mt-8">
        <div>
          <label class="form-label">Email</label>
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
          <input v-model="form.password" type="password" required class="form-input" />
        </div>

        <div
          v-if="error"
          class="p-3 text-sm rounded-sm bg-red-50 text-red-600 border border-red-100"
        >
          {{ error }}
        </div>

        <button type="submit" class="w-full py-3 btn btn-primary" :disabled="loading">
          {{ loading ? "Đang xử lý..." : "Đăng nhập" }}
        </button>
      </form>

      <div class="mt-8 text-center">
        <p class="text-sm text-slate-600">
          Chưa có tài khoản?
          <router-link to="/signup" class="font-semibold text-blue-600 hover:underline"
            >Đăng ký ngay</router-link
          >
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Scoped styles removed */
</style>
