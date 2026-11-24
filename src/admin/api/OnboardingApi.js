// src/api/common/OnboardingApi.js
import ApiBase from "./ApiBase";
import { BASE_URL } from "./config";

class HROnboardingApi extends ApiBase {
  constructor() {
    super(`${BASE_URL}/onboarding`);
  }

  // ── Collection ──────────────────────────
  // List all onboarding records (paginated, filterable by status/employee)
  async list({ page = 1, limit = 20, status, employee } = {}) {
    const params = new URLSearchParams();
    params.set("page", page);
    params.set("limit", limit);
    if (status) params.set("status", status);
    if (employee) params.set("employee", employee);

    return this.fetchWithErrorHandling(
      `${this.endpoint}?${params.toString()}`,
      { method: "GET" }
    );
  }

  // Start an onboarding workflow for a given employee/user
  async initiate(userId, payload = {}) {
    return this.fetchWithErrorHandling(`${this.endpoint}/${userId}`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  // ── Single ──────────────────────────────
  async getById(id) {
    return this.fetchWithErrorHandling(`${this.endpoint}/${id}`, {
      method: "GET",
    });
  }

  // ── Documents ───────────────────────────
  //
  // ⚠️ EMPLOYEE-ONLY: `uploadDocument` should be called ONLY from the
  //    employee mobile app when the logged-in employee uploads their
  //    own document. It must NOT be exposed on the HR web page.
  //
  //    Backend MUST enforce:
  //      - req.user.role === "employee"
  //      - req.user._id === onboarding.employee
  //
  //    If you need an HR "proxy upload" (rare exception, e.g. physical
  //    docs handed to HR), create a separate endpoint like
  //    POST /onboarding/:id/documents/proxy that requires a `reason`
  //    and records `uploadedByRole: "hr"` for the audit log.
  //
  //    On the HR web page we only use `verifyDocument` + `deleteDocument`.
  async uploadDocument(id, file, type, notes) {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("type", type);
    if (notes) fd.append("notes", notes);

    return this.fetchWithErrorHandling(
      `${this.endpoint}/${id}/documents`,
      { method: "POST", body: fd }
    );
  }

  // HR-only: reject a document. The employee will need to re-upload.
  async deleteDocument(id, docId) {
    return this.fetchWithErrorHandling(
      `${this.endpoint}/${id}/documents/${docId}`,
      { method: "DELETE" }
    );
  }

  // HR-only: verify/approve an employee-uploaded document
  async verifyDocument(id, docId) {
    return this.fetchWithErrorHandling(
      `${this.endpoint}/${id}/verify-document/${docId}`,
      { method: "POST" }
    );
  }

  // ── Checklist ───────────────────────────
  // HR can tick/untick checklist items for an employee
  async updateChecklistItem(id, key, completed, notes) {
    return this.fetchWithErrorHandling(
      `${this.endpoint}/${id}/checklist/${encodeURIComponent(key)}`,
      {
        method: "PATCH",
        body: JSON.stringify({ completed, notes }),
      }
    );
  }

  // ── Lifecycle ───────────────────────────
  // Cancel an onboarding workflow (HR-only action)
  async cancel(id) {
    return this.fetchWithErrorHandling(`${this.endpoint}/${id}/cancel`, {
      method: "POST",
    });
  }
}

export default new HROnboardingApi();