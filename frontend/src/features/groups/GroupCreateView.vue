<script setup lang="ts">
import { ref } from "vue";
import { ApiClient } from "@/api/client";
import { useRouter } from "vue-router";
import type { GroupResponse } from "@/dto/group";

const router = useRouter();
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
  <div class="container flex justify-center px-4">
    <div class="w-full max-w-xl card">
      <h1 class="text-2xl font-bold text-slate-900">Tạo nhóm mới</h1>
      <p class="mt-1 text-slate-500">
        Nhóm giúp bạn quản lý chi tiêu chung cho một mục đích cụ thể.
      </p>

      <form @submit.prevent="handleSubmit" class="flex flex-col gap-5 mt-8">
        <div>
          <label class="form-label">Tên nhóm</label>
          <input
            v-model="form.name"
            type="text"
            placeholder="Ví dụ: Ăn trưa, Du lịch Đà Lạt..."
            required
            class="form-input"
          />
        </div>

        <div>
          <label class="form-label">Mô tả (tùy chọn)</label>
          <textarea
            v-model="form.description"
            rows="3"
            placeholder="Ghi chú về nhóm này..."
            class="form-input"
          ></textarea>
        </div>

        <div>
          <label class="form-label">Tiền tệ mặc định</label>
          <select v-model="form.defaultCurrency" class="form-input">
            <option value="VND">VND (Việt Nam Đồng)</option>
            <option value="USD">USD (Đô la Mỹ)</option>
          </select>
        </div>

        <div
          v-if="error"
          class="p-3 text-sm rounded-sm bg-red-50 text-red-600 border border-red-100"
        >
          {{ error }}
        </div>

        <div class="flex flex-col-reverse gap-3 mt-4 sm:flex-row sm:justify-end">
          <button type="button" class="px-6 btn btn-outline" @click="router.back()">Hủy</button>
          <button type="submit" class="px-8 btn btn-primary" :disabled="loading">
            {{ loading ? "Đang tạo..." : "Tạo nhóm" }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
/* Scoped styles removed */
</style>
