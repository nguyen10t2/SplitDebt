import { defineStore } from "pinia";
import { ref, watch } from "vue";
import { i18n } from "@/i18n";

export type Language = "en" | "vi";
export type Theme = "light" | "dark";

export const useAppStore = defineStore("app", () => {
  const language = ref<Language>(
    (localStorage.getItem("lang") as Language) || "vi"
  );
  
  const theme = ref<Theme>(
    (localStorage.getItem("theme") as Theme) || 
    (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
  );

  // Initialize state on load
  const init = () => {
    // Sync i18n
    i18n.global.locale.value = language.value;
    
    // Sync theme class
    if (theme.value === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    
    // Sync lang attribute
    document.documentElement.lang = language.value;
  };

  const toggleLanguage = () => {
    language.value = language.value === "vi" ? "en" : "vi";
  };

  const toggleTheme = () => {
    theme.value = theme.value === "dark" ? "light" : "dark";
  };

  // Watchers to handle side effects and persistence
  watch(language, (newLang) => {
    i18n.global.locale.value = newLang;
    localStorage.setItem("lang", newLang);
    document.documentElement.lang = newLang;
  });

  watch(theme, (newTheme) => {
    if (newTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    localStorage.setItem("theme", newTheme);
  });

  return {
    language,
    theme,
    toggleLanguage,
    toggleTheme,
    init
  };
});
