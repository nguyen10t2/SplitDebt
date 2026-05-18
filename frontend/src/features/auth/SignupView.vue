<script setup lang="ts">
import { ref } from "vue";
import { useAuthStore } from "@/stores/auth";
import { useRouter } from "vue-router";

const auth = useAuthStore();
const router = useRouter();

const form = ref({
  fullName: "",
  email: "",
  password: "",
});

const error = ref("");
const loading = ref(false);

const handleSignup = async () => {
  error.value = "";
  loading.value = true;
  try {
    await auth.signup(form.value);
    router.push("/login");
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
      <h1 class="text-2xl font-bold text-slate-900">Tạo tài khoản</h1>
      <p class="mt-1 text-slate-500">Bắt đầu chia sẻ chi phí cùng đồng nghiệp</p>

      <form @submit.prevent="handleSignup" class="flex flex-col gap-5 mt-8">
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
          {{ loading ? "Đang tạo..." : "Đăng ký" }}
        </button>
      </form>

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
