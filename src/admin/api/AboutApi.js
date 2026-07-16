import ApiBase from "./ApiBase";
import { BASE_URL } from "./config";

class AboutApi extends ApiBase {
  constructor() {
    super(`${BASE_URL}/about`);
  }

  // Get all about page data (public + team)
  async getAboutInfo() {
    return await this.fetchWithErrorHandling(`${this.endpoint}`, {
      method: 'GET',
    });
  }

  // Unified update/create main content (PUT with upsert)
  async updateAboutContent(aboutData) {
    return await this.fetchWithErrorHandling(`${this.endpoint}/content`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(aboutData),
    });
  }

  // === TIMELINE CRUD ===
  async addTimelineItem(item) {
    return await this.fetchWithErrorHandling(`${this.endpoint}/timeline`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
  }

  async updateTimelineItem(id, item) {
    return await this.fetchWithErrorHandling(`${this.endpoint}/timeline/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
  }

  async deleteTimelineItem(id) {
    return await this.fetchWithErrorHandling(`${this.endpoint}/timeline/${id}`, {
      method: 'DELETE',
    });
  }

  // === STATS CRUD ===
  async addStatItem(stat) {
    return await this.fetchWithErrorHandling(`${this.endpoint}/stats`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(stat),
    });
  }

  async updateStatItem(id, stat) {
    return await this.fetchWithErrorHandling(`${this.endpoint}/stats/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(stat),
    });
  }

  async deleteStatItem(id) {
    return await this.fetchWithErrorHandling(`${this.endpoint}/stats/${id}`, {
      method: 'DELETE',
    });
  }

  // === TEAM MEMBERS ===
  async addTeamMember(memberData, imageFile = null) {
    const formData = new FormData();

    // Append all member data
    Object.keys(memberData).forEach(key => {
      if (memberData[key] !== null && memberData[key] !== undefined) {
        formData.append(key, memberData[key]);
      }
    });

    // Append image if exists
    if (imageFile) {
      formData.append('image', imageFile);
    }

    return await this.fetchWithErrorHandling(`${this.endpoint}/team`, {
      method: 'POST',
      body: formData,
      // Don't set Content-Type, let browser set it with boundary
    });
  }

  async updateTeamMember(id, memberData, imageFile = null) {
    const formData = new FormData();

    // Append all member data
    Object.keys(memberData).forEach(key => {
      if (memberData[key] !== null && memberData[key] !== undefined) {
        formData.append(key, memberData[key]);
      }
    });

    // Append image if exists
    if (imageFile) {
      formData.append('image', imageFile);
    }

    return await this.fetchWithErrorHandling(`${this.endpoint}/team/${id}`, {
      method: 'PUT',
      body: formData,
    });
  }

  async deleteTeamMember(id) {
    return await this.fetchWithErrorHandling(`${this.endpoint}/team/${id}`, {
      method: 'DELETE',
    });
  }

  // === BULK OPERATIONS (Optional) ===
  async reorderTeamMembers(orderedIds) {
    return await this.fetchWithErrorHandling(`${this.endpoint}/team/reorder`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderedIds }),
    });
  }

  async toggleTeamMemberStatus(id, isActive) {
    return await this.fetchWithErrorHandling(`${this.endpoint}/team/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive }),
    });
  }
}

export default new AboutApi();