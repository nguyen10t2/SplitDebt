import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { ApiClient } from "@/api/client";
import type { UserResponse, SignInResponse } from "@/dto/user";

export const useAuthStore = defineStore("auth", () => {
  const user = ref<UserResponse | null>(null);
  const isInitialized = ref(false);
  const isAuthenticated = computed(() => !!user.value);

  async function login(credentials: unknown) {
    const { data } = await ApiClient.post<SignInResponse>("/users/signin", credentials);
    ApiClient.setToken(data.accessToken);
    await fetchProfile();
  }

  async function signup(userData: unknown) {
    await ApiClient.post<void>("/users/signup", userData);
  }

  async function fetchProfile() {
    try {
      const { data } = await ApiClient.get<UserResponse>("/users/me");
      user.value = data;
    } catch {
      logout();
    }
  }

  async function initialize() {
    if (isInitialized.value) return;
    try {
      // Attempt to refresh token on startup using the HttpOnly cookie
      const { data } = await ApiClient.post<{ accessToken: string }>("/users/refresh", {});
      ApiClient.setToken(data.accessToken);
      await fetchProfile();
    } catch {
      // Silent fail - user just needs to log in
    } finally {
      isInitialized.value = true;
    }
  }

  async function logout() {
    try {
      await ApiClient.post("/users/signout", {});
    } catch {
      // Ignore errors on logout
    } finally {
      user.value = null;
      ApiClient.setToken(null);
    }
  }

  return { user, isAuthenticated, isInitialized, login, signup, fetchProfile, initialize, logout };
});
