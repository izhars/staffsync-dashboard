// src/admin/api/ProjectApi.js
import ApiBase from "./ApiBase";
import { BASE_URL } from "./config";

class ProjectApi extends ApiBase {
  constructor() {
    super(`${BASE_URL}/projects`);
  }

  // Get all projects with filters
  getProjects(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.fetchWithErrorHandling(
      `${this.endpoint}${query ? `?${query}` : ""}`,
      { method: "GET" }
    );
  }

  // Get single project details
  getProject(id) {
    return this.fetchWithErrorHandling(
      `${this.endpoint}/${id}`,
      { method: "GET" }
    );
  }

  // Create new project
  createProject(projectData) {
    return this.fetchWithErrorHandling(
      this.endpoint,
      {
        method: "POST",
        body: JSON.stringify(projectData),
      }
    );
  }

  // Update project
  updateProject(id, projectData) {
    return this.fetchWithErrorHandling(
      `${this.endpoint}/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(projectData),
      }
    );
  }

  // Delete / cancel project
  deleteProject(id) {
    return this.fetchWithErrorHandling(
      `${this.endpoint}/${id}`,
      { method: "DELETE" }
    );
  }

  // Update project progress
  updateProgress(id, progressData) {
    return this.fetchWithErrorHandling(
      `${this.endpoint}/${id}/progress`,
      {
        method: "PATCH",
        body: JSON.stringify(progressData),
      }
    );
  }

  // Project tasks
  getProjectTasks(id) {
    return this.fetchWithErrorHandling(
      `${this.endpoint}/${id}/tasks`,
      { method: "GET" }
    );
  }

  createProjectTask(id, taskData) {
    return this.fetchWithErrorHandling(
      `${this.endpoint}/${id}/tasks`,
      {
        method: "POST",
        body: JSON.stringify(taskData),
      }
    );
  }

  updateProjectTask(id, taskId, taskData) {
    return this.fetchWithErrorHandling(
      `${this.endpoint}/${id}/tasks/${taskId}`,
      {
        method: "PUT",
        body: JSON.stringify(taskData),
      }
    );
  }

  deleteProjectTask(id, taskId) {
    return this.fetchWithErrorHandling(
      `${this.endpoint}/${id}/tasks/${taskId}`,
      { method: "DELETE" }
    );
  }

  // Project chat messages
  getProjectMessages(id, params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.fetchWithErrorHandling(
      `${this.endpoint}/${id}/messages${query ? `?${query}` : ""}`,
      { method: "GET" }
    );
  }

  sendProjectMessage(id, messageData) {
    return this.fetchWithErrorHandling(
      `${this.endpoint}/${id}/messages`,
      {
        method: "POST",
        body: JSON.stringify(messageData),
      }
    );
  }

  uploadChatAttachment(id, formData) {
    return this.fetchWithErrorHandling(
      `${this.endpoint}/${id}/messages/upload`,
      {
        method: "POST",
        body: formData,
      }
    );
  }

  // Team members
  addTeamMember(projectId, memberData) {
    return this.fetchWithErrorHandling(
      `${this.endpoint}/${projectId}/team-members`,
      {
        method: "POST",
        body: JSON.stringify(memberData),
      }
    );
  }

  removeTeamMember(projectId, memberId) {
    return this.fetchWithErrorHandling(
      `${this.endpoint}/${projectId}/team-members/${memberId}`,
      { method: "DELETE" }
    );
  }

  // Expenses
  addExpense(id, expenseData) {
    return this.fetchWithErrorHandling(
      `${this.endpoint}/${id}/expenses`,
      {
        method: "POST",
        body: JSON.stringify(expenseData),
      }
    );
  }

  getExpenseHistory(id) {
    return this.fetchWithErrorHandling(
      `${this.endpoint}/${id}/expenses`,
      { method: "GET" }
    );
  }
}

export default new ProjectApi();
