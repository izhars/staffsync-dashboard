import ApiBase from "./ApiBase";
import { BASE_URL } from "./config";

class BadgeApi extends ApiBase {
  constructor() {
    super(`${BASE_URL}/badges`);
  }

  async createBadge(formData) {
    return this.fetchWithErrorHandling(this.endpoint, {
      method: "POST",
      body: formData,
      // Don't set Content-Type header for FormData
    });
  }

  async getBadges() {
    return this.fetchWithErrorHandling(this.endpoint);
  }

  async getBadge(badgeId) {
    return this.fetchWithErrorHandling(
      `${this.endpoint}/${badgeId}`
    );
  }

  async updateBadge(badgeId, formData) {
    return this.fetchWithErrorHandling(
      `${this.endpoint}/${badgeId}`,
      {
        method: "PUT",
        body: formData,
        // Don't set Content-Type header for FormData
      }
    );
  }

  async deleteBadge(badgeId) {
    return this.fetchWithErrorHandling(
      `${this.endpoint}/${badgeId}`,
      { method: "DELETE" }
    );
  }
}

export default new BadgeApi();