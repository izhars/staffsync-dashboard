// src/api/common/ApiBase.js
import { getCsrfToken } from "./csrf";

class ApiBase {
  constructor(endpoint) {
    this.endpoint = endpoint;
    this.defaultHeaders = { "Content-Type": "application/json" };
  }

  clearAuth() {
    localStorage.removeItem("token");
    localStorage.removeItem("isAuthenticated");
    localStorage.removeItem("user");
    localStorage.removeItem("organizationCode");
    localStorage.removeItem("organization");
  }

  async fetchWithErrorHandling(url, options = {}) {
    try {
      const isAuthFreeRoute =
        url.includes("/login") ||
        url.includes("/register") ||
        url.includes("/forgot-password") ||
        url.includes("/reset-password") ||
        url.includes("/dev/unlock");

      let headers = { ...this.defaultHeaders };

      // Handle FormData
      if (options.body instanceof FormData) headers = {};

      const orgCode = localStorage.getItem("organizationCode");
      const csrfToken = getCsrfToken();
      const method = String(options.method || "GET").toUpperCase();
      headers = {
        ...headers,
        ...(orgCode && { "x-organization-code": orgCode }),
        ...(csrfToken && method !== "GET" && method !== "HEAD" && { "X-CSRF-Token": csrfToken }),
        ...options.headers,
      };

      const response = await fetch(url, {
        ...options,
        credentials: "include",
        headers,
      });

      if (!response.ok) {
        let errorData;
        try {
          errorData = await response.json();
        } catch {
          errorData = { message: response.statusText };
        }

        if (response.status === 401) {
          if (isAuthFreeRoute) {
            throw new Error(errorData.message || "Authentication failed.");
          }
          this.clearAuth();
          throw new Error("Session expired. Please log in again.");
        }
        if (response.status === 403) throw new Error(errorData.message || "Access denied.");
        if (response.status === 400 && errorData.errors)
          throw new Error(JSON.stringify(errorData.errors));

        throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      const contentType = response.headers.get("content-type");
      if (!contentType?.includes("application/json"))
        return { success: true, data: null };

      const data = await response.json();
      return { success: true, data };
    } catch (error) {
      if (error.name === "TypeError" && error.message.includes("fetch"))
        throw new Error("Network error. Check connection.");
      if (error.name === "AbortError") throw new Error("Request was cancelled.");
      throw error;
    }
  }

  isAuthenticated() {
    return localStorage.getItem("isAuthenticated") === "1" && !!localStorage.getItem("user");
  }

  getCurrentUser() {
    try { return JSON.parse(localStorage.getItem("user")); } catch { return null; }
  }
}

export default ApiBase;
