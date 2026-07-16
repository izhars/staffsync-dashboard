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

  updatePayroll(id, data) {
    return this.fetchWithErrorHandling(`${this.endpoint}/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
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

  getPayrollById(id) {
    return this.fetchWithErrorHandling(`${this.endpoint}/${id}`, {
      method: "GET",
    });
  }

  // Additional method to get payroll statistics
  async getPayrollStats() {
    const result = await this.getAllPayrolls();
    if (result.success) {
      const payrolls = result.data.payrolls || [];
      const stats = payrolls.reduce((acc, payroll) => {
        acc.total++;
        acc[payroll.status] = (acc[payroll.status] || 0) + 1;
        acc.totalAmount += payroll.netSalary || 0;
        return acc;
      }, {
        total: 0,
        draft: 0,
        processed: 0,
        paid: 0,
        totalAmount: 0
      });
      return { success: true, data: stats };
    }
    return result;
  }
}

export default new PayrollApi();