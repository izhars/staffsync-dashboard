// src/api/AssetsApi.js
import ApiBase from "./ApiBase";
import { BASE_URL } from "./config";

class AssetsApi extends ApiBase {
    constructor() {
        super(`${BASE_URL}/assets`);
    }

    // ✅ Get all assets (HR/Admin)
    getAllAssets = async (filters = {}) => {
        const query = new URLSearchParams(filters).toString();
        return await this.fetchWithErrorHandling(`${this.endpoint}?${query}`, {
            method: "GET",
        });
    };

    // ✅ Get single asset by ID
    getAssetById = async (id) => {
        return await this.fetchWithErrorHandling(`${this.endpoint}/${id}`, {
            method: "GET",
        });
    };

    // ✅ Create new asset
    createAsset = async (assetData) => {
        return await this.fetchWithErrorHandling(this.endpoint, {
            method: "POST",
            body: JSON.stringify(assetData),
        });
    };

    // ✅ Update asset
    updateAsset = async (id, assetData) => {
        return await this.fetchWithErrorHandling(`${this.endpoint}/${id}`, {
            method: "PUT",
            body: JSON.stringify(assetData),
        });
    };

    // ✅ Delete asset
    deleteAsset = async (id) => {
        return await this.fetchWithErrorHandling(`${this.endpoint}/${id}`, {
            method: "DELETE",
        });
    };

    // ✅ Assign asset to employee
    assignAsset = async (id, employeeId) => {
        return await this.fetchWithErrorHandling(`${this.endpoint}/${id}/assign`, {
            method: "PUT",
            body: JSON.stringify({ employeeId }),
        });
    };

    // ✅ Return asset from employee
    returnAsset = async (id, condition = "good", remarks = "") => {
        return await this.fetchWithErrorHandling(`${this.endpoint}/${id}/return`, {
            method: "PUT",
            body: JSON.stringify({ condition, remarks }),
        });
    };

    // ✅ Change asset status
    changeAssetStatus = async (id, statusData) => {
        return await this.fetchWithErrorHandling(`${this.endpoint}/${id}/status`, {
            method: "PUT",
            body: JSON.stringify(statusData),
        });
    };
}

export default new AssetsApi();
