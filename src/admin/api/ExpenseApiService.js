// src/api/ExpenseApiService.js
import ApiBase from "./ApiBase";
import { BASE_URL } from "./config";

class ExpenseApiService extends ApiBase {
  constructor() {
    super(BASE_URL);
  }

  // Get pending expenses for HR
  async getPendingExpenses() {
    return this.fetchWithErrorHandling(`${this.endpoint}/expenses/hr/pending`, {
      method: "GET",
    });
  }

  // Get approved expenses
  async getApprovedExpenses() {
    return this.fetchWithErrorHandling(`${this.endpoint}/expenses/hr/approved`, {
      method: "GET",
    });
  }

  // Get rejected expenses
  async getRejectedExpenses() {
    return this.fetchWithErrorHandling(`${this.endpoint}/expenses/hr/rejected`, {
      method: "GET",
    });
  }

  // HR approve/reject expense
  async hrApproveExpense(expenseId, data) {
    return this.fetchWithErrorHandling(`${this.endpoint}/expenses/${expenseId}/hr-approve`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });
  }

}

export default new ExpenseApiService();