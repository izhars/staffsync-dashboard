// src/api/ExpenseApiService.js
import ApiBase from "./ApiBase";
import { BASE_URL } from "./config";

class ExpenseApiService extends ApiBase {
  constructor() {
    super(BASE_URL);
  }

  // ─── Employee / HR expense reads ─────────────────────────────
  async getPendingExpenses() {
    return this.fetchWithErrorHandling(`${this.endpoint}/expenses/hr/pending`, { method: "GET" });
  }

  async getApprovedExpenses() {
    return this.fetchWithErrorHandling(`${this.endpoint}/expenses/hr/approved`, { method: "GET" });
  }

  async getRejectedExpenses() {
    return this.fetchWithErrorHandling(`${this.endpoint}/expenses/hr/rejected`, { method: "GET" });
  }

  async getAllExpensesForHR(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.fetchWithErrorHandling(
      `${this.endpoint}/expenses/hr/all${qs ? `?${qs}` : ""}`,
      { method: "GET" }
    );
  }

  async getExpenseStats(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.fetchWithErrorHandling(
      `${this.endpoint}/expenses/hr/stats${qs ? `?${qs}` : ""}`,
      { method: "GET" }
    );
  }

  async getExpenseDetail(expenseId) {
    return this.fetchWithErrorHandling(`${this.endpoint}/expenses/${expenseId}`, { method: "GET" });
  }

  // ─── HR action ───────────────────────────────────────────────
  async hrApproveExpense(expenseId, data) {
    return this.fetchWithErrorHandling(`${this.endpoint}/expenses/${expenseId}/hr-approve`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  }

  async bulkApproveExpenses(expenseIds, comments) {
    return this.fetchWithErrorHandling(`${this.endpoint}/expenses/hr/bulk-approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expenseIds, comments }),
    });
  }

  // ─── Reimbursements (Finance) ────────────────────────────────
  async listReimbursements(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.fetchWithErrorHandling(
      `${this.endpoint}/reimbursements${qs ? `?${qs}` : ""}`,
      { method: "GET" }
    );
  }

  async getReimbursement(id) {
    return this.fetchWithErrorHandling(`${this.endpoint}/reimbursements/${id}`, { method: "GET" });
  }

  async createReimbursement(payload) {
    return this.fetchWithErrorHandling(`${this.endpoint}/reimbursements`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  }

  async payReimbursement(id, payload) {
    return this.fetchWithErrorHandling(`${this.endpoint}/reimbursements/${id}/pay`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  }

  async cancelReimbursement(id, note = "") {
    return this.fetchWithErrorHandling(`${this.endpoint}/reimbursements/${id}/cancel`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note }),
    });
  }

  // ─── Payroll ─────────────────────────────────────────────────
  async generatePayroll(payload) {
    return this.fetchWithErrorHandling(`${this.endpoint}/payroll/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  }

  async listPayrolls(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.fetchWithErrorHandling(
      `${this.endpoint}/payroll${qs ? `?${qs}` : ""}`,
      { method: "GET" }
    );
  }

  async getPayroll(id) {
    return this.fetchWithErrorHandling(`${this.endpoint}/payroll/${id}`, { method: "GET" });
  }

  async updatePayroll(id, payload) {
    return this.fetchWithErrorHandling(`${this.endpoint}/payroll/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  }

  async approvePayroll(id) {
    return this.fetchWithErrorHandling(`${this.endpoint}/payroll/${id}/approve`, { method: "PUT" });
  }

  async processPayroll(id) {
    return this.fetchWithErrorHandling(`${this.endpoint}/payroll/${id}/process`, { method: "PUT" });
  }

  async markPayrollPaid(id, payload) {
    return this.fetchWithErrorHandling(`${this.endpoint}/payroll/${id}/pay`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  }
}

export default new ExpenseApiService();