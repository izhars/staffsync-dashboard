import { BASE_URL } from "./config";
import ApiBase from "./ApiBase";

class ReimbursementApi extends ApiBase {
  constructor() {
    super(`${BASE_URL}/reimbursements`);
  }

  // ─── Create a batch from approved expenses ─────────────────
  // payload: { claimIds: string[], payoutMethod, month?, year? }
  createReimbursement(data) {
    return this.fetchWithErrorHandling(this.endpoint, {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  // ─── List with optional filters ────────────────────────────
  // params: { status?, employeeId?, month?, year?, payoutMethod? }
  listReimbursements(params = {}) {
    const query = new URLSearchParams(params).toString();
    const url = query ? `${this.endpoint}?${query}` : this.endpoint;
    return this.fetchWithErrorHandling(url, { method: "GET" });
  }

  // ─── Single batch (full detail incl. claims + payroll) ─────
  getReimbursement(id) {
    return this.fetchWithErrorHandling(`${this.endpoint}/${id}`, {
      method: "GET",
    });
  }

  // ─── Finance: pay directly (bank-transfer / cash) ──────────
  // payload: { transactionId?, paymentReference? }
  payReimbursement(id, data = {}) {
    return this.fetchWithErrorHandling(`${this.endpoint}/${id}/pay`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  // ─── Finance: cancel a pending batch ───────────────────────
  // payload: { note? }
  cancelReimbursement(id, note = "") {
    return this.fetchWithErrorHandling(`${this.endpoint}/${id}/cancel`, {
      method: "PUT",
      body: JSON.stringify({ note }),
    });
  }

  // ─── Convenience: unbatched approved expenses ──────────────
  // Not a backend endpoint — derives from /expenses/hr/approved.
  // Kept here so Finance screen has one import.
  async getUnbatchedApprovedExpenses() {
    const res = await this.fetchWithErrorHandling(
      `${BASE_URL}/expenses/hr/approved`,
      { method: "GET" }
    );
    const arr = res?.data?.data || res?.data || res?.expenses || [];
    return {
      success: true,
      data: arr.filter((e) => !e.reimbursement),
    };
  }
}

export default new ReimbursementApi();