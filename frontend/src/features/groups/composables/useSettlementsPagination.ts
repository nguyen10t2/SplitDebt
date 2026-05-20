import { ref } from "vue";
import { ApiClient } from "@/api/client";
import type { SettlementResponse } from "@/dto/settlement";
import type { Paginated } from "@/dto/common";

export function useSettlementsPagination(groupId: string, limit = 8) {
  const page = ref(1);
  const total = ref(0);
  const totalPages = ref(1);
  const cache = ref<Map<number, SettlementResponse[]>>(new Map());
  const list = ref<SettlementResponse[]>([]);
  const loading = ref(false);

  const loadPage = async (targetPage: number) => {
    if (targetPage < 1) return;
    page.value = targetPage;

    // Evict cached pages except [P - 1, P, P + 1] (and except page 1)
    for (const cachedPage of Array.from(cache.value.keys())) {
      if (cachedPage !== targetPage && cachedPage !== targetPage - 1 && cachedPage !== targetPage + 1) {
        cache.value.delete(cachedPage);
      }
    }

    const isPage1 = targetPage === 1;
    if (!isPage1 && cache.value.has(targetPage)) {
      list.value = cache.value.get(targetPage)!;
    } else {
      loading.value = true;
      try {
        const res = await ApiClient.get<Paginated<SettlementResponse>>(
          `/settlements/group/${groupId}?page=${targetPage}&limit=${limit}`
        );
        list.value = res.data.items;
        total.value = res.data.meta.total;
        totalPages.value = res.data.meta.totalPages || 1;

        if (!isPage1) {
          cache.value.set(targetPage, res.data.items);
        }
      } catch (e: unknown) {
        console.error("Error loading settlements page:", e);
      } finally {
        loading.value = false;
      }
    }

    // Preload Page P + 1 in background
    const nextPage = targetPage + 1;
    if (nextPage <= totalPages.value && !cache.value.has(nextPage)) {
      ApiClient.get<Paginated<SettlementResponse>>(
        `/settlements/group/${groupId}?page=${nextPage}&limit=${limit}`
      ).then((res) => {
        cache.value.set(nextPage, res.data.items);
      }).catch((err) => {
        console.error("Preload error:", err);
      });
    }
  };

  const reset = () => {
    cache.value.clear();
    loadPage(1);
  };

  return {
    page,
    limit,
    total,
    totalPages,
    list,
    loading,
    loadPage,
    reset,
  };
}
