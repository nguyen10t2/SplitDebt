<script setup lang="ts">
import { ref } from "vue";
import { useAuthStore } from "@/stores/auth";
import { useAppStore } from "@/stores/app";
import { useRouter } from "vue-router";

const auth = useAuthStore();
const appStore = useAppStore();
const router = useRouter();
const showUserMenu = ref(false);

const handleLogout = async () => {
  await auth.logout();
  router.push("/login");
};
</script>

<template>
  <div class="flex flex-col min-h-screen bg-slate-50 dark:bg-slate-900 dark:text-slate-100 transition-colors duration-200">
    <nav class="sticky top-0 z-10 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 transition-colors duration-200">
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
            <div class="relative">
              <button 
                @click="showUserMenu = !showUserMenu"
                class="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors focus:outline-none"
              >
                <div class="w-7 h-7 flex items-center justify-center rounded-full bg-blue-600 text-white text-xs font-bold uppercase">
                  {{ auth.user?.fullName.charAt(0) || 'U' }}
                </div>
                <span class="hidden font-medium sm:inline-block text-sm text-slate-700 dark:text-slate-300">
                  {{ auth.user?.fullName }}
                </span>
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-slate-500" viewBox="0 0 20 20" fill="currentColor">
                  <path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd" />
                </svg>
              </button>

              <!-- Dropdown Overlay to close -->
              <div v-if="showUserMenu" class="fixed inset-0 z-40" @click="showUserMenu = false"></div>

              <!-- Dropdown Menu -->
              <div v-if="showUserMenu" class="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-800 rounded-sm shadow-xl border border-slate-200 dark:border-slate-700 z-50 py-1 overflow-hidden">
                <button @click="appStore.toggleTheme(); showUserMenu = false" class="w-full text-left px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors flex items-center gap-3">
                  <span class="text-lg" v-if="appStore.theme === 'dark'">☀️</span>
                  <span class="text-lg" v-else>🌙</span>
                  <span>{{ appStore.theme === 'dark' ? $t('layout.lightMode') : $t('layout.darkMode') }}</span>
                </button>
                
                <button @click="appStore.toggleLanguage(); showUserMenu = false" class="w-full text-left px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors flex items-center gap-3">
                  <span class="text-lg">🌐</span>
                  <span>{{ appStore.language === 'vi' ? 'Tiếng Anh (EN)' : 'Vietnamese (VI)' }}</span>
                </button>
                
                <button @click="router.push('/settings'); showUserMenu = false" class="w-full text-left px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors flex items-center gap-3">
                  <span class="text-lg">⚙️</span>
                  <span>{{ $t('layout.changePassword') }}</span>
                </button>
                
                <div class="border-t border-slate-100 dark:border-slate-700 my-1"></div>
                
                <button @click="handleLogout(); showUserMenu = false" class="w-full text-left px-4 py-2.5 text-sm font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors flex items-center gap-3">
                  <span class="text-lg">🚪</span>
                  <span>{{ $t('layout.logout') }}</span>
                </button>
              </div>
            </div>
          </template>
          
          <template v-else>
            <!-- Theme Toggle for Guests -->
            <button @click="appStore.toggleTheme" class="w-9 h-9 flex items-center justify-center rounded-sm text-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 focus:outline-none transition-colors" aria-label="Toggle Dark Mode">
              <span v-if="appStore.theme === 'dark'">☀️</span>
              <span v-else>🌙</span>
            </button>
            <button @click="appStore.toggleLanguage" class="w-9 h-9 flex items-center justify-center rounded-sm text-sm font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 focus:outline-none transition-colors text-slate-700 dark:text-slate-300" aria-label="Toggle Language">
              {{ appStore.language === 'vi' ? 'VI' : 'EN' }}
            </button>
            <router-link
              to="/login"
              class="font-medium text-slate-600 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 transition-colors"
              >{{ $t('layout.login') }}</router-link
            >
            <router-link to="/signup" class="btn btn-primary">{{ $t('layout.signup') }}</router-link>
          </template>
        </div>
      </div>
    </nav>

    <main class="flex-grow py-8">
      <router-view></router-view>
    </main>

    <footer class="py-8 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-colors duration-200">
      <div class="container text-center">
        <p class="text-sm text-slate-500 dark:text-slate-400">{{ $t('layout.footer') }}</p>
      </div>
    </footer>
  </div>
</template>

<style scoped>
/* Scoped styles removed in favor of Tailwind utility classes */
</style>
