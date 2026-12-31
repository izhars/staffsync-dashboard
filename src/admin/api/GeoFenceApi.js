// src/api/common/GeoFenceApi.js
import ApiBase from "./ApiBase";
import { BASE_URL } from "./config";

class GeoFenceApi extends ApiBase {
  constructor() {
    super(`${BASE_URL}/geo-fence/locations`);
  }

  // GET all locations
  async getLocations() {
    return this.fetchWithErrorHandling(`${this.endpoint}`, {
      method: "GET",
    });
  }

  // POST create new location
  async createLocation(payload) {
    return this.fetchWithErrorHandling(`${this.endpoint}`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  // PUT update location
  async updateLocation(id, payload) {
    return this.fetchWithErrorHandling(`${this.endpoint}/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  }

  // DELETE location
  async deleteLocation(id) {
    return this.fetchWithErrorHandling(`${this.endpoint}/${id}`, {
      method: "DELETE",
    });
  }

  // ─────────────────────────────────────────────
  // Assignees
  // ─────────────────────────────────────────────
  async getAssignableUsers(search = "") {
    const qs = search ? `?search=${encodeURIComponent(search)}` : "";
    return this.fetchWithErrorHandling(
      `${BASE_URL}/geo-fence/assignable-users${qs}`,
      { method: "GET" }
    );
  }

  async updateAssignees(id, payload) {
    return this.fetchWithErrorHandling(
      `${BASE_URL}/geo-fence/locations/${id}/assignees`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    );
  }

  async bulkAssignGroup(payload) {
    return this.fetchWithErrorHandling(
      `${BASE_URL}/geo-fence/assign-group`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
  }

  // ─────────────────────────────────────────────
  // Route via backend proxy
  // ─────────────────────────────────────────────
  /**
   * Fetch road-snapped route geometry between waypoints.
   *
   * Backend endpoint (POST, params in query string, no body):
   *   POST /api/geocode/route?origin=lat,lng&destination=lat,lng[&waypoints=lat,lng|lat,lng]
   *
   * @param {Array<{latitude:number, longitude:number}>} waypoints
   *        Ordered list of pins. First = origin, last = destination,
   *        middle entries = waypoints.
   * @returns {Promise<{polyline: Array<{lat:number,lng:number}>, raw: object}>}
   */
  async getRoute(waypoints) {
    if (!waypoints || waypoints.length < 2) {
      throw new Error("At least 2 waypoints are required to fetch a route.");
    }

    const fmt = (p) => `${p.latitude},${p.longitude}`;

    const origin = fmt(waypoints[0]);
    const destination = fmt(waypoints[waypoints.length - 1]);
    const middle = waypoints.slice(1, -1);

    const params = new URLSearchParams();
    params.append("origin", origin);
    params.append("destination", destination);
    if (middle.length > 0) {
      params.append("waypoints", middle.map(fmt).join("|"));
    }

    const res = await this.fetchWithErrorHandling(
      `${BASE_URL}/geocode/route?${params.toString()}`,
      { method: "POST" }   // POST, no body — params live in the URL
    );

    const data = res?.data ?? res;
    const encoded = data?.routes?.[0]?.overview_polyline;
    if (!encoded) throw new Error("No route geometry returned by backend.");

    return { polyline: this._decodePolyline(encoded), raw: data };
  }

  _decodePolyline(encoded) {
    const points = [];
    let index = 0, lat = 0, lng = 0;
    while (index < encoded.length) {
      let b, shift = 0, result = 0;
      do { b = encoded.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
      lat += result & 1 ? ~(result >> 1) : result >> 1;
      shift = 0; result = 0;
      do { b = encoded.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
      lng += result & 1 ? ~(result >> 1) : result >> 1;
      points.push({ lat: lat / 1e5, lng: lng / 1e5 });
    }
    return points;
  }
}

export default new GeoFenceApi();