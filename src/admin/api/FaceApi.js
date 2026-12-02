// src/admin/api/FaceApi.js
import ApiBase from "./ApiBase";
import { BASE_URL } from "./config";

class FaceApi extends ApiBase {
  constructor() {
    super(`${BASE_URL}/face`);
  }

  _unwrap(res, defaultMessage = "") {
    const body = res?.data;
    const isSuccess = Boolean(res?.success && (body?.success ?? true));
    const payload = body?.data !== undefined ? body.data : body;
    const message = body?.message || res?.message || defaultMessage;
    return {
      success: isSuccess,
      data: payload,
      message,
      ...(typeof body === "object" && body !== null ? body : {}),
      ...(payload !== undefined ? { data: payload } : {}),
    };
  }

  /** GET /face/admin/enrollments */
  async getEnrollments(params = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== "") {
        query.append(key, val);
      }
    });
    const qs = query.toString();
    const url = `${this.endpoint}/admin/enrollments${qs ? `?${qs}` : ""}`;
    const res = await this.fetchWithErrorHandling(url, { method: "GET" });
    const unwrapped = this._unwrap(res, "Failed to load enrollments");
    const list = Array.isArray(unwrapped.data)
      ? unwrapped.data
      : Array.isArray(res?.data)
      ? res.data
      : [];
    return {
      ...unwrapped,
      data: list,
      pagination: unwrapped.pagination || { total: list.length, page: 1, limit: list.length },
    };
  }

  /** GET /face/admin/enrollments/:employeeId */
  async getEnrollmentByEmployee(employeeId) {
    const url = `${this.endpoint}/admin/enrollments/${employeeId}`;
    const res = await this.fetchWithErrorHandling(url, { method: "GET" });
    return this._unwrap(res, "Failed to load enrollment details");
  }

  /** PATCH /face/admin/enrollments/:employeeId/toggle */
  async toggleEnrollment(employeeId, isActive) {
    const url = `${this.endpoint}/admin/enrollments/${employeeId}/toggle`;
    const res = await this.fetchWithErrorHandling(url, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    });
    return this._unwrap(res, `Failed to ${isActive ? "activate" : "deactivate"} enrollment`);
  }

  /** DELETE /face/enrollments/:employeeId - Soft delete / reset for re-enrollment */
  async resetEnrollment(employeeId) {
    const url = `${this.endpoint}/enrollments/${employeeId}`;
    const res = await this.fetchWithErrorHandling(url, { method: "DELETE" });
    return this._unwrap(res, "Failed to reset face enrollment");
  }

  /** DELETE /face/admin/enrollments/:employeeId/purge - Permanent deletion */
  async purgeEnrollment(employeeId) {
    const url = `${this.endpoint}/admin/enrollments/${employeeId}/purge`;
    const res = await this.fetchWithErrorHandling(url, { method: "DELETE" });
    return this._unwrap(res, "Failed to permanently delete face record");
  }

  /** GET /face/admin/stats */
  async getStats() {
    const url = `${this.endpoint}/admin/stats`;
    const res = await this.fetchWithErrorHandling(url, { method: "GET" });
    return this._unwrap(res, "Failed to fetch face enrollment statistics");
  }

  /** GET /face/admin/not-enrolled */
  async getNotEnrolled(params = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== "") {
        query.append(key, val);
      }
    });
    const qs = query.toString();
    const url = `${this.endpoint}/admin/not-enrolled${qs ? `?${qs}` : ""}`;
    const res = await this.fetchWithErrorHandling(url, { method: "GET" });
    const unwrapped = this._unwrap(res, "Failed to load not-enrolled employees");
    const list = Array.isArray(unwrapped.data) ? unwrapped.data : [];
    return {
      ...unwrapped,
      data: list,
      pagination: unwrapped.pagination || { total: list.length, page: 1, limit: list.length },
    };
  }

  /** POST /face/admin/remind/:employeeId */
  async sendReminder(employeeId) {
    const url = `${this.endpoint}/admin/remind/${employeeId}`;
    const res = await this.fetchWithErrorHandling(url, { method: "POST" });
    return this._unwrap(res, "Failed to send enrollment reminder");
  }

  /** POST /face/admin/remind-all */
  async sendBulkReminder() {
    const url = `${this.endpoint}/admin/remind-all`;
    const res = await this.fetchWithErrorHandling(url, { method: "POST" });
    return this._unwrap(res, "Failed to send bulk enrollment reminders");
  }

  /** POST /face/admin/verify-against/:employeeId */
  async verifyAgainstEmployee(employeeId, embedding) {
    const url = `${this.endpoint}/admin/verify-against/${employeeId}`;
    const res = await this.fetchWithErrorHandling(url, {
      method: "POST",
      body: JSON.stringify({ embedding }),
    });
    return this._unwrap(res, "Face verification check failed");
  }

  /** POST /face/compare */
  async compareEmbeddings(embeddingA, embeddingB, threshold = 0.8) {
    const url = `${this.endpoint}/compare`;
    const res = await this.fetchWithErrorHandling(url, {
      method: "POST",
      body: JSON.stringify({ embeddingA, embeddingB, threshold }),
    });
    return this._unwrap(res, "Face embedding comparison failed");
  }

  /** GET /face/admin/export */
  async exportEnrollments(format = "csv") {
    const token = this.getAuthToken();
    const url = `${this.endpoint}/admin/export?format=${format}`;
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (!response.ok) {
      throw new Error(`Export failed: ${response.statusText}`);
    }
    const blob = await response.blob();
    const downloadUrl = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = downloadUrl;
    a.download = `face-enrollments-${new Date().toISOString().split("T")[0]}.${format}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(downloadUrl);
    return { success: true };
  }

  /** PATCH /face/admin/bypass/:employeeId */
  async setFaceBypass(employeeId, { enabled = true, durationHours = 24, reason = "" } = {}) {
    const url = `${this.endpoint}/admin/bypass/${employeeId}`;
    const res = await this.fetchWithErrorHandling(url, {
      method: "PATCH",
      body: JSON.stringify({ enabled, durationHours, reason }),
    });
    return this._unwrap(res, enabled ? "Failed to enable face bypass" : "Failed to revoke face bypass");
  }
}

export default new FaceApi();
