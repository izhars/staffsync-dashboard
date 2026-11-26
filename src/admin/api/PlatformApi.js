// src/admin/api/PlatformApi.js
import ApiBase from "./ApiBase";
import { BASE_URL } from "./config";

class PlatformApi extends ApiBase {
  constructor() {
    super(BASE_URL);
  }

  // ── Helper to build query strings ──────────────────────────
  buildQuery(params = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        query.append(key, val);
      }
    });
    const qs = query.toString();
    return qs ? `?${qs}` : '';
  }

  // ── 1. Overview ────────────────────────────────────────────
  async getOverview() {
    try {
      const url = `${this.endpoint}/platform/overview`;
      const res = await this.fetchWithErrorHandling(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          'Content-Type': 'application/json',
        },
      });
      return res.success ? { success: true, ...res.data } : { success: false, message: res.data?.message };
    } catch (err) {
      return { success: false, message: err.message };
    }
  }

  // ── 2. Organizations ───────────────────────────────────────
  async getOrganizations(params = {}) {
    try {
      const qs = this.buildQuery(params);
      const url = `${this.endpoint}/platform/organizations${qs}`;
      const res = await this.fetchWithErrorHandling(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          'Content-Type': 'application/json',
        },
      });
      return res.success ? { success: true, ...res.data } : { success: false, message: res.data?.message };
    } catch (err) {
      return { success: false, message: err.message };
    }
  }

  async getOrganization(id) {
    try {
      const url = `${this.endpoint}/platform/organizations/${id}`;
      const res = await this.fetchWithErrorHandling(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          'Content-Type': 'application/json',
        },
      });
      return res.success ? { success: true, ...res.data } : { success: false, message: res.data?.message };
    } catch (err) {
      return { success: false, message: err.message };
    }
  }

  async updateOrganizationStatus(id, status, reason = '') {
    try {
      const url = `${this.endpoint}/platform/organizations/${id}/status`;
      const res = await this.fetchWithErrorHandling(url, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status, reason }),
      });
      return res.success ? { success: true, ...res.data } : { success: false, message: res.data?.message };
    } catch (err) {
      return { success: false, message: err.message };
    }
  }

  async extendTrial(id, days = 14) {
    try {
      const url = `${this.endpoint}/platform/organizations/${id}/extend-trial`;
      const res = await this.fetchWithErrorHandling(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ days }),
      });
      return res.success ? { success: true, ...res.data } : { success: false, message: res.data?.message };
    } catch (err) {
      return { success: false, message: err.message };
    }
  }

  async overrideLimits(id, limits = {}) {
    try {
      const url = `${this.endpoint}/platform/organizations/${id}/limits`;
      const res = await this.fetchWithErrorHandling(url, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(limits),
      });
      return res.success ? { success: true, ...res.data } : { success: false, message: res.data?.message };
    } catch (err) {
      return { success: false, message: err.message };
    }
  }

  // ── 3. Subscriptions ───────────────────────────────────────
  async getSubscriptions(params = {}) {
    try {
      const qs = this.buildQuery(params);
      const url = `${this.endpoint}/platform/subscriptions${qs}`;
      const res = await this.fetchWithErrorHandling(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          'Content-Type': 'application/json',
        },
      });
      return res.success ? { success: true, ...res.data } : { success: false, message: res.data?.message };
    } catch (err) {
      return { success: false, message: err.message };
    }
  }

  async changeSubscriptionPlan(payload) {
    try {
      const url = `${this.endpoint}/platform/subscriptions/change-plan`;
      const res = await this.fetchWithErrorHandling(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      return res.success ? { success: true, ...res.data } : { success: false, message: res.data?.message };
    } catch (err) {
      return { success: false, message: err.message };
    }
  }

  async cancelSubscription(id, payload = {}) {
    try {
      const url = `${this.endpoint}/platform/subscriptions/${id}/cancel`;
      const res = await this.fetchWithErrorHandling(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      return res.success ? { success: true, ...res.data } : { success: false, message: res.data?.message };
    } catch (err) {
      return { success: false, message: err.message };
    }
  }

  // ── 4. Plans & Pricing ─────────────────────────────────────
  async getPlans() {
    try {
      const url = `${this.endpoint}/platform/plans`;
      const res = await this.fetchWithErrorHandling(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          'Content-Type': 'application/json',
        },
      });
      return res.success ? { success: true, plans: res.data?.plans || [] } : { success: false, plans: [], message: res.data?.message };
    } catch (err) {
      return { success: false, plans: [], message: err.message };
    }
  }

  async createPlan(planData) {
    try {
      const url = `${this.endpoint}/platform/plans`;
      const res = await this.fetchWithErrorHandling(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(planData),
      });
      return res.success ? { success: true, ...res.data } : { success: false, message: res.data?.message };
    } catch (err) {
      return { success: false, message: err.message };
    }
  }

  async updatePlan(id, planData) {
    try {
      const url = `${this.endpoint}/platform/plans/${id}`;
      const res = await this.fetchWithErrorHandling(url, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(planData),
      });
      return res.success ? { success: true, ...res.data } : { success: false, message: res.data?.message };
    } catch (err) {
      return { success: false, message: err.message };
    }
  }

  async deletePlan(id) {
    try {
      const url = `${this.endpoint}/platform/plans/${id}`;
      const res = await this.fetchWithErrorHandling(url, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          'Content-Type': 'application/json',
        },
      });
      return res.success ? { success: true, ...res.data } : { success: false, message: res.data?.message };
    } catch (err) {
      return { success: false, message: err.message };
    }
  }

  // ── 5. Revenue & Invoices ──────────────────────────────────
  async getRevenueAnalytics() {
    try {
      const url = `${this.endpoint}/platform/revenue/analytics`;
      const res = await this.fetchWithErrorHandling(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          'Content-Type': 'application/json',
        },
      });
      return res.success ? { success: true, ...res.data } : { success: false, message: res.data?.message };
    } catch (err) {
      return { success: false, message: err.message };
    }
  }

  async getInvoices(params = {}) {
    try {
      const qs = this.buildQuery(params);
      const url = `${this.endpoint}/platform/invoices${qs}`;
      const res = await this.fetchWithErrorHandling(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          'Content-Type': 'application/json',
        },
      });
      return res.success ? { success: true, ...res.data } : { success: false, message: res.data?.message };
    } catch (err) {
      return { success: false, message: err.message };
    }
  }

  async recordOfflinePayment(payload) {
    try {
      const url = `${this.endpoint}/platform/invoices/record-payment`;
      const res = await this.fetchWithErrorHandling(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      return res.success ? { success: true, ...res.data } : { success: false, message: res.data?.message };
    } catch (err) {
      return { success: false, message: err.message };
    }
  }

  // ── 6. Employee Analytics (Cross-Tenant Aggregate) ─────────
  async getEmployeeAnalytics() {
    try {
      const url = `${this.endpoint}/platform/analytics/employees`;
      const res = await this.fetchWithErrorHandling(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          'Content-Type': 'application/json',
        },
      });
      return res.success ? { success: true, ...res.data } : { success: false, message: res.data?.message };
    } catch (err) {
      return { success: false, message: err.message };
    }
  }

  // ── 7. Usage Analytics ─────────────────────────────────────
  async getUsageAnalytics() {
    try {
      const url = `${this.endpoint}/platform/analytics/usage`;
      const res = await this.fetchWithErrorHandling(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          'Content-Type': 'application/json',
        },
      });
      return res.success ? { success: true, ...res.data } : { success: false, message: res.data?.message };
    } catch (err) {
      return { success: false, message: err.message };
    }
  }

  // ── 8. Support & Audit Logs ────────────────────────────────
  async getSupportTickets(params = {}) {
    try {
      const qs = this.buildQuery(params);
      const url = `${this.endpoint}/platform/support/tickets${qs}`;
      const res = await this.fetchWithErrorHandling(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          'Content-Type': 'application/json',
        },
      });
      return res.success ? { success: true, ...res.data } : { success: false, message: res.data?.message };
    } catch (err) {
      return { success: false, message: err.message };
    }
  }

  async getAuditLogs(params = {}) {
    try {
      const qs = this.buildQuery(params);
      const url = `${this.endpoint}/platform/audit-logs${qs}`;
      const res = await this.fetchWithErrorHandling(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          'Content-Type': 'application/json',
        },
      });
      return res.success ? { success: true, ...res.data } : { success: false, message: res.data?.message };
    } catch (err) {
      return { success: false, message: err.message };
    }
  }
}

export default new PlatformApi();
