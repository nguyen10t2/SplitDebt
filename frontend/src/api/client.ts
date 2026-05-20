import type { ApiResponse } from "@/dto/common";

const BASE_URL = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

export class ApiClient {
  private static accessToken: string | null = null;
  private static refreshPromise: Promise<string | null> | null = null;

  static setToken(token: string | null) {
    this.accessToken = token;
  }

  static async request<T>(path: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
    const lang = localStorage.getItem("lang") || "vi";
    const headers = {
      "Content-Type": "application/json",
      "Accept-Language": lang,
      ...(this.accessToken && { Authorization: `Bearer ${this.accessToken}` }),
      ...options.headers,
    } as Record<string, string>;

    try {
      const response = await fetch(`${BASE_URL}${path}`, {
        ...options,
        headers,
        // Critical for sending/receiving HttpOnly cookies
        credentials: "include",
      });

      // Handle 401 Unauthorized - potential token expiration
      if (
        response.status === 401 &&
        !path.includes("/users/refresh") &&
        !path.includes("/users/signin")
      ) {
        const newToken = await this.handleRefresh();
        if (newToken) {
          // Retry original request with new token
          return this.request<T>(path, options);
        }
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw {
          status: response.status,
          message: errorData.message || "Something went wrong",
        };
      }

      return response.json();
    } catch (error: unknown) {
      if (error instanceof TypeError && error.message === "Failed to fetch") {
        console.error("Network Error: Could not connect to backend at", BASE_URL);
        throw {
          status: 0,
          message: `Cannot connect to server at ${BASE_URL}. Is the backend running?`,
        };
      }
      throw error;
    }
  }

  private static async handleRefresh(): Promise<string | null> {
    // Prevent multiple simultaneous refresh calls
    if (this.refreshPromise) return this.refreshPromise;

    this.refreshPromise = (async () => {
      try {
        const response = await fetch(`${BASE_URL}/users/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
        });

        if (response.ok) {
          const { data } = await response.json();
          this.setToken(data.accessToken);
          return data.accessToken;
        }

        this.setToken(null);
        return null;
      } catch {
        this.setToken(null);
        return null;
      } finally {
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  static get<T>(path: string) {
    return this.request<T>(path, { method: "GET" });
  }
  static post<T>(path: string, body: unknown) {
    return this.request<T>(path, { method: "POST", body: JSON.stringify(body) });
  }
  static patch<T>(path: string, body: unknown) {
    return this.request<T>(path, { method: "PATCH", body: JSON.stringify(body) });
  }
  static delete<T>(path: string) {
    return this.request<T>(path, { method: "DELETE" });
  }
}
