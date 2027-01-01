// src/api/AuthApi.js
import ApiBase from "./ApiBase";
import { BASE_URL } from "./config";

class AuthApi extends ApiBase {
  constructor() {
    super(`${BASE_URL}/auth`);
  }

  async login(credentials) {
    try {

      let deviceId = localStorage.getItem('web_device_id');
      if (!deviceId) {
        const uuid =
          typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function"
              ? (() => {
                  const bytes = crypto.getRandomValues(new Uint8Array(16));
                  bytes[6] = (bytes[6] & 0x0f) | 0x40;
                  bytes[8] = (bytes[8] & 0x3f) | 0x80;
                  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
                  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
                })()
              : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
        deviceId = 'web_' + uuid;
        localStorage.setItem('web_device_id', deviceId);
      }
      const body = { ...credentials, deviceId, platform: 'web' };
      const result = await this.fetchWithErrorHandling(`${this.endpoint}/login`, {
        method: 'POST',
        body: JSON.stringify(body),
      });

      if (result.success && result.data?.user) {
        localStorage.removeItem("token");
        localStorage.setItem("isAuthenticated", "1");
        localStorage.setItem("user", JSON.stringify(result.data.user));
        if (result.data.organization) {
          localStorage.setItem("organization", JSON.stringify(result.data.organization));
          if (result.data.organization.companyCode) {
            localStorage.setItem("organizationCode", result.data.organization.companyCode);
          }
        }
      }

      return result.success
        ? { success: true, ...result.data }
        : {
          success: false,
          message:
            result.data?.message ||
            result.message ||
            "Login failed",
        };
    } catch (error) {
      console.error("[AuthApi.login] threw:", error);
      let message = error?.message || "Login failed";
      // Try to unwrap a JSON error body if present
      if (typeof message === "string" && message.trim().startsWith("{")) {
        try {
          const parsed = JSON.parse(message);
          message = parsed.message || parsed.error || message;
        } catch { /* ignore */ }
      }
      if (error?.response?.data?.message) {
        message = error.response.data.message;
      }
      return { success: false, message };
    }
  }

  async registerEmployee(employeeData) {
    try {
      const isFormData = employeeData instanceof FormData;
      const options = {
        method: "POST",
        headers: { Authorization: `Bearer ${this.getAuthToken()}` },
        body: isFormData
          ? employeeData
          : JSON.stringify({ ...employeeData, role: employeeData.role || "employee" }),
      };
      if (!isFormData) options.headers["Content-Type"] = "application/json";

      const result = await this.fetchWithErrorHandling(`${this.endpoint}/register`, options);
      return result.success
        ? { success: true, ...result.data }
        : { success: false, message: result.data?.message };
    } catch (error) {
      let message = error.message;
      if (message.startsWith("{")) {
        try {
          message = Object.values(JSON.parse(message)).join(", ");
        } catch { /* ignore */ }
      }
      return { success: false, message };
    }
  }

  async forgotPassword(email) {
    try {
      const url = `${this.endpoint}/forgot-password`;
      const result = await this.fetchWithErrorHandling(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      return result.success
        ? { success: true, message: result.data?.message || "Reset link sent" }
        : { success: false, message: result.data?.message || "Failed to send reset link" };
    } catch (error) {
      return { success: false, message: error.message || "Something went wrong" };
    }
  }

  async resetPassword(token, newPassword) {
    try {
      const url = `${this.endpoint}/reset-password/${token}`;
      const result = await this.fetchWithErrorHandling(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newPassword }),
      });

      if (result.success) {
        return {
          success: true,
          message: result.data?.message || result.message || "Password reset successful",
        };
      }
      return {
        success: false,
        message:
          result.data?.message || result.message || "Failed to reset password",
      };
    } catch (error) {
      let message = error?.message || "Something went wrong";
      try {
        if (typeof message === "string" && message.trim().startsWith("{")) {
          const parsed = JSON.parse(message);
          message = parsed.message || parsed.error || message;
        }
      } catch { /* ignore */ }
      if (error?.response?.data?.message) {
        message = error.response.data.message;
      }
      return { success: false, message };
    }
  }

  async getManagers() {
    try {
      const url = `${this.endpoint}/managers`;
      const result = await this.fetchWithErrorHandling(url, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          "Content-Type": "application/json",
        },
      });
      return result.success
        ? { success: true, data: result.data?.data || result.data }
        : { success: false, message: result.data?.message };
    } catch (error) {
      return { success: false, message: error.message || "Failed to fetch managers" };
    }
  }

  async assignManager(employeeId, reportingManagerEmployeeId) {
    try {
      const result = await this.fetchWithErrorHandling(
        `${this.endpoint}/assign-manager/${employeeId}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${this.getAuthToken()}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ reportingManager: reportingManagerEmployeeId }),
        }
      );
      return result.success
        ? {
          success: true,
          message: result.data?.message || "Manager assigned",
          reportingManager: result.data?.reportingManager,
        }
        : { success: false, message: result.data?.message || "Failed to assign manager" };
    } catch (error) {
      return { success: false, message: error.message || "Failed to assign manager" };
    }
  }

  async toggleVerification(userId, isVerified) {
    const url = `${BASE_URL}/auth/verify/${userId}`;
    try {
      const result = await this.fetchWithErrorHandling(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isVerified }),
      });
      return result;
    } catch (error) {
      console.error("Error toggling verification:", error);
      return { success: false, message: error.message };
    }
  }

  async toggleWebAccess(userId, allowWebLogin) {
    const url = `${BASE_URL}/auth/users/${userId}/web-access`;
    try {
      const result = await this.fetchWithErrorHandling(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ allowWebLogin: Boolean(allowWebLogin) }),
      });
      return result;
    } catch (error) {
      console.error("Error toggling web access:", error);
      return { success: false, message: error.message };
    }
  }

  async registerHR(hrData) {
    try {
      const isFormData = hrData instanceof FormData;
      const options = {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
        },
        body: isFormData ? hrData : JSON.stringify(hrData),   // <-- don't inject role
      };
      if (!isFormData) options.headers["Content-Type"] = "application/json";

      const result = await this.fetchWithErrorHandling(`${this.endpoint}/register`, options);
      return result.success
        ? { success: true, ...result.data }
        : { success: false, message: result.data?.message };
    } catch (error) {
      return { success: false, message: error.message || "Failed to create HR account" };
    }
  }

  async getMe() {
    try {
      const result = await this.fetchWithErrorHandling(`${this.endpoint}/me`, {
        method: "GET",
      });
      if (result.success && result.data?.user)
        localStorage.setItem("user", JSON.stringify(result.data.user));
      return { success: result.success, ...result.data };
    } catch (error) {
      if (error.message.includes("Session expired")) this.clearAuth();
      return { success: false, message: error.message || "Failed to fetch profile" };
    }
  }

  /**
 * Upload / replace the current user's profile picture.
 * PUT /auth/profile-picture  (multipart, field name: "file")
 * @param {File} file
 */
  async uploadProfilePicture(file) {
    try {
      if (!file) {
        return { success: false, message: "No file selected" };
      }
      if (!file.type.startsWith("image/")) {
        return { success: false, message: "Please choose an image file" };
      }

      const formData = new FormData();
      formData.append("file", file);

      const result = await this.fetchWithErrorHandling(
        `${this.endpoint}/profile-picture`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${this.getAuthToken()}`,
            // NOTE: do NOT set Content-Type — the browser sets the multipart
            // boundary automatically when body is a FormData instance.
          },
          body: formData,
        }
      );

      if (result.success && result.data?.profilePicture) {
        // Keep localStorage["user"] in sync so a refresh shows the new picture
        try {
          const cached = JSON.parse(localStorage.getItem("user") || "{}");
          localStorage.setItem(
            "user",
            JSON.stringify({ ...cached, profilePicture: result.data.profilePicture })
          );
        } catch { /* ignore */ }

        return {
          success: true,
          message: result.data?.message || "Profile picture updated",
          profilePicture: result.data.profilePicture,
        };
      }

      return {
        success: false,
        message:
          result.data?.message || result.message || "Failed to update profile picture",
      };
    } catch (error) {
      console.error("[AuthApi.uploadProfilePicture] threw:", error);
      let message = error?.message || "Failed to update profile picture";
      try {
        if (typeof message === "string" && message.trim().startsWith("{")) {
          const parsed = JSON.parse(message);
          message = parsed.message || parsed.error || message;
        }
      } catch { /* ignore */ }
      return { success: false, message };
    }
  }

  async getUsers(params = {}) {
    try {
      const query = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
          query.append(key, value);
        }
      });
      const queryString = query.toString();
      const url = `${BASE_URL}/auth/users${queryString ? `?${queryString}` : ""}`;

      const result = await this.fetchWithErrorHandling(url, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          "Content-Type": "application/json",
        },
      });

      if (result.success) {
        return {
          success: true,
          data: result.data?.data || result.data?.users || result.data || [],
          total: result.data?.total || 0,
          page: result.data?.page || 1,
          limit: result.data?.limit || 0,
          totalPages: result.data?.totalPages || 1,
        };
      }
      return {
        success: false,
        message: result.data?.message || "Failed to fetch users",
        data: [],
      };
    } catch (error) {
      console.error("[GET USERS] Error:", error);
      return {
        success: false,
        message: error.message || "Failed to fetch users",
        data: [],
      };
    }
  }

  async logout() {
    try {
      await this.fetchWithErrorHandling(`${this.endpoint}/logout`, { method: "POST" });
    } catch (error) {
      console.warn("Logout error:", error.message);
    } finally {
      this.clearAuth();
      return { success: true, message: "Logged out successfully" };
    }
  }

  async resetDevice(employeeId) {
    try {
      const result = await this.fetchWithErrorHandling(
        `${this.endpoint}/reset-device/${employeeId}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${this.getAuthToken()}`,
            "Content-Type": "application/json",
          },
        }
      );
      return result.success
        ? { success: true, message: result.data?.message || "Device reset successfully" }
        : { success: false, message: result.data?.message || "Failed to reset device" };
    } catch (error) {
      return { success: false, message: error.message || "Error resetting device" };
    }
  }
}

export default new AuthApi();