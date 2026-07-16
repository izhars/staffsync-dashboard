// src/api/TaskApi.js
import ApiBase from "./ApiBase";
import { BASE_URL } from "./config";

class TaskApi extends ApiBase {
  constructor() {
    super(`${BASE_URL}/tasks`);
  }

  // Get all tasks with filters
  getTasks(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.fetchWithErrorHandling(
      `${this.endpoint}?${query}`,
      { method: "GET" }
    );
  }

  // Get single task
  getTask(id) {
    return this.fetchWithErrorHandling(
      `${this.endpoint}/${id}`,
      { method: "GET" }
    );
  }

  // Create task
  createTask(taskData) {
    return this.fetchWithErrorHandling(
      this.endpoint,
      {
        method: "POST",
        body: JSON.stringify(taskData),
      }
    );
  }

  // Update task
  updateTask(id, taskData) {
    return this.fetchWithErrorHandling(
      `${this.endpoint}/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(taskData),
      }
    );
  }

  // Complete task
  completeTask(id) {
    return this.fetchWithErrorHandling(
      `${this.endpoint}/${id}/complete`,
      { method: "POST" }
    );
  }

  // Add comment
  addComment(id, text) {
    return this.fetchWithErrorHandling(
      `${this.endpoint}/${id}/comments`,
      {
        method: "POST",
        body: JSON.stringify({ text }),
      }
    );
  }

  // Delete task
  deleteTask(id) {
    return this.fetchWithErrorHandling(
      `${this.endpoint}/${id}`,
      { method: "DELETE" }
    );
  }
}

export default new TaskApi();
