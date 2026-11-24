// src/api/payrollApi.js (additions)
import { BASE_URL } from "./config";
import ApiBase from "./ApiBase";

class PayrollApi extends ApiBase {
  constructor() {
    super(`${BASE_URL}/payroll`);
  }

  generatePayroll(data) {
    return this.fetchWithErrorHandling(`${this.endpoint}/generate`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  getAllPayrolls(params = {}) {
    const query = new URLSearchParams(params).toString();
    const url = query ? `${this.endpoint}?${query}` : this.endpoint;
    return this.fetchWithErrorHandling(url, { method: "GET" });
  }

  getMyPayroll(params = {}) {
    const query = new URLSearchParams(params).toString();
    const url = query
      ? `${this.endpoint}/my-payroll?${query}`
      : `${this.endpoint}/my-payroll`;
    return this.fetchWithErrorHandling(url, { method: "GET" });
  }

  getPayrollById(id) {
    return this.fetchWithErrorHandling(`${this.endpoint}/${id}`, {
      method: "GET",
    });
  }

  updatePayroll(id, data) {
    return this.fetchWithErrorHandling(`${this.endpoint}/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  // ✅ NEW: needed because backend has PUT /:id/approve
  approvePayroll(id) {
    return this.fetchWithErrorHandling(`${this.endpoint}/${id}/approve`, {
      method: "PUT",
    });
  }

  processPayroll(id) {
    return this.fetchWithErrorHandling(`${this.endpoint}/${id}/process`, {
      method: "PUT",
    });
  }

  markAsPaid(id, data) {
    return this.fetchWithErrorHandling(`${this.endpoint}/${id}/pay`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  returnPayrollToDraft(id, data = {}) {
    return this.fetchWithErrorHandling(`${this.endpoint}/${id}/return-to-draft`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  getPayrollSummary(params = {}) {
    const query = new URLSearchParams(params).toString();
    const url = query ? `${this.endpoint}/summary?${query}` : `${this.endpoint}/summary`;
    return this.fetchWithErrorHandling(url, { method: "GET" });
  }

  getPayrollReports(params = {}) {
    const query = new URLSearchParams(params).toString();
    const url = query ? `${this.endpoint}/reports?${query}` : `${this.endpoint}/reports`;
    return this.fetchWithErrorHandling(url, { method: "GET" });
  }

  async getPayrollStats() {
    const result = await this.getAllPayrolls();
    if (!result?.success) return result;
    const payrolls = result.payrolls || [];
    const stats = payrolls.reduce(
      (acc, p) => {
        acc.total++;
        acc[p.status] = (acc[p.status] || 0) + 1;
        acc.totalAmount += p.netSalary || 0;
        return acc;
      },
      { total: 0, draft: 0, approved: 0, processed: 0, paid: 0, totalAmount: 0 }
    );
    return { success: true, data: stats };
  }
}

export default new PayrollApi();