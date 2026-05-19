<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import { ApiClient } from "@/api/client";
import { useRouter } from "vue-router";
import type { GroupResponse } from "@/dto/group";

const groups = ref<GroupResponse[]>([]);
const loading = ref(true);
const router = useRouter();

const showJoinModal = ref(false);
const inviteCode = ref("");
const joining = ref(false);
const joinError = ref("");

const netBalance = computed(() => {
  return groups.value.reduce((total, group) => total + (group.userBalance || 0), 0);
});

const fetchGroups = async () => {
  try {
    const { data } = await ApiClient.get<GroupResponse[]>("/groups");
    groups.value = data;
  } catch (e) {
    console.error(e);
  } finally {
    loading.value = false;
  }
};

onMounted(fetchGroups);

const handleCreateGroup = () => {
  router.push("/groups/create");
};

const handleJoinGroup = async () => {
  if (!inviteCode.value) return;
  joining.value = true;
  joinError.value = "";
  try {
    const { data } = await ApiClient.post<GroupResponse>("/groups/join", {
      code: inviteCode.value.toUpperCase(),
    });
    showJoinModal.value = false;
    inviteCode.value = "";
    router.push(`/groups/${data.id}`);
  } catch (e: unknown) {
    if (e instanceof Error) {
      joinError.value = e.message;
    } else if (typeof e === "object" && e !== null && "message" in e) {
      joinError.value = String((e as { message: unknown }).message);
    } else {
      joinError.value = "Mã mời không hợp lệ";
    }
  } finally {
    joining.value = false;
  }
};
</script>

<template>
  <div class="container px-4">
    <div class="flex flex-col gap-4 mb-8 sm:flex-row sm:items-center sm:justify-between">
      <h1 class="text-3xl font-bold text-slate-900">Nhóm của bạn</h1>
      <div class="flex gap-2">
        <button class="btn btn-outline px-6" @click="showJoinModal = true">Gia nhập nhóm</button>
        <button class="btn btn-primary px-6" @click="handleCreateGroup">
          <span class="text-lg">+</span> Tạo nhóm mới
        </button>
      </div>
    </div>

    <!-- Summary Section -->
    <div v-if="!loading && groups.length > 0" class="mb-10">
      <div
        v-if="netBalance > 0"
        class="p-6 bg-emerald-50 border border-emerald-100 rounded-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <p class="text-sm font-bold text-emerald-700 uppercase tracking-wider mb-1">
            Tổng số tiền bạn được nhận
          </p>
          <div class="text-3xl font-black text-emerald-600">
            +{{ netBalance.toLocaleString() }}
            <span class="text-sm font-normal ml-1">VND</span>
          </div>
        </div>
        <div class="text-4xl opacity-20 hidden sm:block text-emerald-600">💰</div>
      </div>

      <div
        v-else-if="netBalance < 0"
        class="p-6 bg-rose-50 border border-rose-100 rounded-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <p class="text-sm font-bold text-rose-700 uppercase tracking-wider mb-1">
            Tổng số tiền bạn đang nợ
          </p>
          <div class="text-3xl font-black text-rose-600">
            {{ netBalance.toLocaleString() }}
            <span class="text-sm font-normal ml-1">VND</span>
          </div>
        </div>
        <div class="text-4xl opacity-20 hidden sm:block text-rose-600">💸</div>
      </div>

      <div
        v-else
        class="p-6 bg-slate-50 border border-slate-100 rounded-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <p class="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">
            Trạng thái tài chính
          </p>
          <div class="text-2xl font-bold text-slate-400">Tất cả đã được quyết toán</div>
        </div>
        <div class="text-4xl opacity-20 hidden sm:block">🎉</div>
      </div>
    </div>

    <!-- Join Group Modal (Simple) -->
    <div
      v-if="showJoinModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
    >
      <div class="w-full max-w-md bg-white p-8 rounded-sm shadow-xl">
        <h2 class="text-xl font-bold mb-4">Gia nhập bằng mã mời</h2>
        <input
          v-model="inviteCode"
          placeholder="VD: ABCD123"
          class="form-input mb-4 uppercase"
          @keyup.enter="handleJoinGroup"
        />
        <div v-if="joinError" class="text-rose-600 text-sm mb-4">{{ joinError }}</div>
        <div class="flex gap-2 justify-end">
          <button class="btn btn-outline" @click="showJoinModal = false">Hủy</button>
          <button class="btn btn-primary" @click="handleJoinGroup" :disabled="joining">
            {{ joining ? "Đang xử lý..." : "Gia nhập" }}
          </button>
        </div>
      </div>
    </div>

    <div v-if="loading" class="flex flex-col items-center justify-center py-20">
      <div
        class="w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"
      ></div>
      <p class="mt-4 text-slate-500">Đang tải danh sách nhóm...</p>
    </div>

    <div v-else-if="groups.length === 0" class="py-20 text-center card border-dashed border-2">
      <div class="text-5xl mb-4">🏠</div>
      <h3 class="text-xl font-semibold text-slate-900">Chưa có nhóm nào</h3>
      <p class="mt-2 text-slate-500">Hãy tạo nhóm đầu tiên để bắt đầu chia sẻ chi phí.</p>
      <button class="mt-6 btn btn-outline" @click="handleCreateGroup">Bắt đầu ngay</button>
    </div>

    <div v-else class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <div
        v-for="group in groups"
        :key="group.id"
        class="flex flex-col p-6 transition-all duration-200 bg-white border cursor-pointer border-slate-200 rounded-sm hover:shadow-md hover:border-blue-300"
        @click="router.push(`/groups/${group.id}`)"
      >
        <div class="flex items-start justify-between mb-4">
          <div class="flex items-center justify-center w-12 h-12 text-2xl bg-slate-100 rounded-sm">
            👥
          </div>
          <span class="px-2 py-1 text-xs font-bold text-emerald-700 bg-emerald-50 rounded-sm">
            {{ group.defaultCurrency }}
          </span>
        </div>

        <div class="flex-1">
          <h3 class="text-lg font-bold text-slate-900 mb-1">{{ group.name }}</h3>
          <p class="text-sm text-slate-500 line-clamp-1 mb-4">
            {{ group.description || "Không có mô tả cho nhóm này." }}
          </p>

          <div v-if="group.userBalance !== undefined" class="flex flex-col gap-1">
            <template v-if="group.userBalance > 0">
              <span class="text-xs font-medium text-slate-400 uppercase tracking-wider"
                >Bạn được nhận</span
              >
              <span class="text-xl font-bold text-emerald-600">
                +{{ group.userBalance.toLocaleString() }}
                <span class="text-xs font-normal ml-0.5">{{ group.defaultCurrency }}</span>
              </span>
            </template>
            <template v-else-if="group.userBalance < 0">
              <span class="text-xs font-medium text-slate-400 uppercase tracking-wider"
                >Bạn đang nợ</span
              >
              <span class="text-xl font-bold text-rose-600">
                {{ group.userBalance.toLocaleString() }}
                <span class="text-xs font-normal ml-0.5">{{ group.defaultCurrency }}</span>
              </span>
            </template>
            <template v-else>
              <span class="text-xs font-medium text-slate-400 uppercase tracking-wider"
                >Trạng thái</span
              >
              <span class="text-lg font-bold text-slate-400">Đã cân bằng</span>
            </template>
          </div>
        </div>

        <div
          class="mt-4 pt-4 border-t border-slate-50 flex items-center text-blue-600 text-sm font-medium"
        >
          Xem chi tiết <span class="ml-1">→</span>
        </div>
      </div>
    </div>
  </div>
</template>
