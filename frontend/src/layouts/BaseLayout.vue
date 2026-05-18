<script setup lang="ts">
import { useAuthStore } from "@/stores/auth";
import { useRouter } from "vue-router";

const auth = useAuthStore();
const router = useRouter();

const handleLogout = async () => {
  await auth.logout();
  router.push("/login");
};
</script>

<template>
  <div class="flex flex-col min-h-screen bg-slate-50">
    <nav class="sticky top-0 z-10 bg-white border-b border-slate-200">
      <div class="container flex items-center justify-between h-16">
        <div
          class="flex items-center gap-2 text-xl font-bold cursor-pointer"
          @click="router.push('/')"
        >
          <span class="text-2xl">💸</span>
          <span>SplitDebt</span>
        </div>

        <div class="flex items-center gap-4">
          <template v-if="auth.isAuthenticated">
            <span class="hidden font-medium sm:inline-block text-slate-700">{{
              auth.user?.fullName
            }}</span>
            <button class="btn btn-outline" @click="handleLogout">Đăng xuất</button>
          </template>
          <template v-else>
            <router-link
              to="/login"
              class="font-medium text-slate-600 hover:text-blue-600 transition-colors"
              >Đăng nhập</router-link
            >
            <router-link to="/signup" class="btn btn-primary">Đăng ký</router-link>
          </template>
        </div>
      </div>
    </nav>

    <main class="flex-grow py-8">
      <router-view></router-view>
    </main>

    <footer class="py-8 border-t border-slate-200 bg-white">
      <div class="container text-center">
        <p class="text-sm text-slate-500">© 2026 SplitDebt Internal Tool</p>
      </div>
    </footer>
  </div>
</template>

<style scoped>
/* Scoped styles removed in favor of Tailwind utility classes */
</style>
