// src/api/GithubApi.js
import ApiBase from "./ApiBase";
import { BASE_URL } from "./config";

class GithubApi extends ApiBase {
    constructor() {
        super(`${BASE_URL}/github`);
    }

    // 🚀 Push code to GitHub
    async pushCode(message = "") {
        try {
            const result = await this.fetchWithErrorHandling(`${this.endpoint}/push`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${this.getAuthToken()}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ message }),
            });

            console.log("Push API response:", result);

            if (result.success) {
                return {
                    success: true,
                    message: result.message || "Code pushed successfully",
                    data: result.data,
                    pushedBy: result.pushedBy,
                };
            }

            return {
                success: false,
                message: result.message || "Push failed",
                apiResponse: result,
            };
        } catch (error) {
            console.error("Error pushing to GitHub:", error);
            return {
                success: false,
                message: error.message || "Failed to push code",
                error,
            };
        }
    }

    // 📊 Get repo status
    async getStatus() {
        try {
            const result = await this.fetchWithErrorHandling(`${this.endpoint}/status`, {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${this.getAuthToken()}`,
                    "Content-Type": "application/json",
                },
            });

            // Handle both envelope shapes
            const payload = result?.data?.data ?? result?.data ?? result;

            if (payload && (payload.branch || payload.recentCommits || payload.repo)) {
                return { success: true, data: payload };
            }

            return {
                success: false,
                message: result?.message || "Failed to fetch status",
            };
        } catch (error) {
            console.error("Error fetching GitHub status:", error);
            return { success: false, message: error.message || "Failed to fetch status" };
        }
    }
}

export default new GithubApi();