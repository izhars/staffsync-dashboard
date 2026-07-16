// src/api/CategoryApiService.js
import ApiBase from "./ApiBase";
import { BASE_URL } from "./config";

class CategoryApiService extends ApiBase {
  constructor() {
    super(BASE_URL);
  }

  async getExpenseCategories(params = {}) {
    const queryParams = new URLSearchParams();
    
    // Add optional query parameters
    if (params.search) queryParams.append('search', params.search);
    if (params.requiresApproval !== undefined) queryParams.append('requiresApproval', params.requiresApproval);
    if (params.page) queryParams.append('page', params.page);
    if (params.limit) queryParams.append('limit', params.limit);
    
    const queryString = queryParams.toString();
    const url = `${this.endpoint}/expense-categories${queryString ? `?${queryString}` : ''}`;
    
    return this.fetchWithErrorHandling(url, {
      method: "GET",
    });
  }

  async createExpenseCategory(categoryData) {
    return this.fetchWithErrorHandling(`${this.endpoint}/expense-categories`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(categoryData),
    });
  }

  async updateExpenseCategory(id, categoryData) {
    return this.fetchWithErrorHandling(`${this.endpoint}/expense-categories/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(categoryData),
    });
  }

  async deleteExpenseCategory(id) {
    return this.fetchWithErrorHandling(`${this.endpoint}/expense-categories/${id}`, {
      method: "DELETE",
    });
  }

  async getCategoryById(id) {
    return this.fetchWithErrorHandling(`${this.endpoint}/expense-categories/${id}`, {
      method: "GET",
    });
  }
}

export default new CategoryApiService();