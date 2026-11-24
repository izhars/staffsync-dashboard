
// src/api/ApkApi.js
import { BASE_URL } from "./config";
import ApiBase from "./ApiBase";

class ApkApi extends ApiBase {
  constructor() {
    super(`${BASE_URL}/apk`);
  }

  // Upload APK
  async uploadApk(formData, onProgress) {
    return this.fetchWithErrorHandling(`${this.endpoint}/upload`, {
      method: "POST",
      body: formData,
      onUploadProgress: (event) => {
        if (onProgress && event.total) {
          onProgress(
            Math.round((event.loaded * 100) / event.total)
          );
        }
      },
    });
  }

  // Publish APK version
  async publishApk(id) {
    return this.fetchWithErrorHandling(
      `${this.endpoint}/publish/${id}`,
      { method: "PATCH" }
    );
  }

  // Get all APK versions
  async getVersions() {
    return this.fetchWithErrorHandling(this.endpoint);
  }

  // Delete APK version
  async deleteVersion(id) {
    return this.fetchWithErrorHandling(`${this.endpoint}/${id}`, {
      method: "DELETE",
    });
  }

  // Check for latest APK version
  async getLatestVersion() {
    return this.fetchWithErrorHandling(`${this.endpoint}/latest`);
  }
}

export default new ApkApi();
