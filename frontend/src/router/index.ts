import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import BaseLayout from "@/layouts/BaseLayout.vue";

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: "/",
      component: BaseLayout,
      children: [
        {
          path: "",
          name: "dashboard",
          component: () => import("@/features/groups/DashboardView.vue"),
        },
        {
          path: "groups/create",
          name: "group-create",
          component: () => import("@/features/groups/GroupCreateView.vue"),
        },
        {
          path: "groups/:id",
          name: "group-detail",
          component: () => import("@/features/groups/GroupDetailView.vue"),
        },
        {
          path: "groups/:id/expenses/new",
          name: "expense-create",
          component: () => import("@/features/expenses/ExpenseCreateView.vue"),
        },

        {
          path: "/login",
          name: "login",
          component: () => import("@/features/auth/LoginView.vue"),
        },
        {
          path: "/signup",
          name: "signup",
          component: () => import("@/features/auth/SignupView.vue"),
        },
        {
          path: "/forgot-password",
          name: "forgot-password",
          component: () => import("@/features/auth/ForgotPasswordView.vue"),
        },
        {
          path: "settings",
          name: "settings",
          component: () => import("@/features/users/SettingsView.vue"),
        },
      ],
    },
  ],
});

// Auth Guard
router.beforeEach(async (to) => {
  const auth = useAuthStore();

  // Ensure auth is initialized (tries to refresh token from cookie)
  if (!auth.isInitialized) {
    await auth.initialize();
  }

  const publicPages = ["login", "signup", "forgot-password"];
  const authRequired = !publicPages.includes(to.name as string);

  if (authRequired && !auth.isAuthenticated) {
    return { name: "login" };
  }

  // Redirect to dashboard if logged in and trying to access login/signup
  if (!authRequired && auth.isAuthenticated) {
    return { name: "dashboard" };
  }
});

export default router;
