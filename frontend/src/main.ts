import "./assets/styles/global.css";
import { createApp } from "vue";
import { createPinia } from "pinia";

import App from "./App.vue";
import router from "./router";
import { i18n } from "./i18n";
import { useAppStore } from "./stores/app";

const app = createApp(App);

app.use(createPinia());
app.use(router);
app.use(i18n);

// Initialize App settings (Language, Theme)
const appStore = useAppStore();
appStore.init();

app.mount("#app");
