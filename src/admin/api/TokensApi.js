// src/api/TokensApi.js
import ApiBase from "./ApiBase";
import { BASE_URL } from "./config";

class TokensApi extends ApiBase {
  constructor() {
    // Correct the endpoint URL
    super(`${BASE_URL}/tokens`);
  }

  // Get all tokens
  async getAllTokens() {
    try {
      const result = await this.fetchWithErrorHandling(this.endpoint, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          "Content-Type": "application/json",
        },
      });

      console.log("API Response:", result); // Debug log

      if (result.success && result.data?.data?.length) {
        // Save tokens in localStorage by user ID
        result.data.data.forEach((tokenItem) => {
          if (tokenItem.user?.id) {
            localStorage.setItem(`token_${tokenItem.user.id}`, tokenItem.token);
          }
        });

        return { success: true, data: result.data.data };
      } else if (result.success && result.data?.count === 0) {
        // Handle case when no tokens exist
        return { success: true, data: [] };
      } else {
        return { 
          success: false, 
          message: result.data?.message || "No tokens found",
          apiResponse: result // Include full response for debugging
        };
      }
    } catch (error) {
      console.error("Error fetching tokens:", error);
      return { 
        success: false, 
        message: error.message || "Failed to fetch tokens",
        error: error 
      };
    }
  }

   async deleteToken(tokenId) {
    try {
      const result = await this.fetchWithErrorHandling(`${this.endpoint}/by-id/${tokenId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          "Content-Type": "application/json",
        },
      });

      console.log(`Delete token ${tokenId} response:`, result);

      if (result.success) {
        // Remove token from localStorage if it exists
        Object.keys(localStorage).forEach((key) => {
          if (localStorage.getItem(key) === tokenId) {
            localStorage.removeItem(key);
          }
        });
        return { success: true, message: result.message };
      } else {
        return { success: false, message: result.message || "Failed to delete token" };
      }
    } catch (error) {
      console.error(`Error deleting token ${tokenId}:`, error);
      return { success: false, message: error.message || "Failed to delete token", error };
    }
  }
}

export default new TokensApi();