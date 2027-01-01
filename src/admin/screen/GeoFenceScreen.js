// src/screen/GeoFenceScreen.jsx
import React, { useEffect, useState, useContext, useRef, useMemo } from "react";
import GeoFenceApi from "../api/GeoFenceApi";
import { AdminContext } from "../context/AdminContext";
import {
  MapPin, Plus, RefreshCw, Pencil, Trash2, Building2, Warehouse, Store, Factory,
  CircleDot, CheckCircle2, XCircle, AlertCircle, Search, X, Crosshair, Loader2,
  Route, Undo2, Navigation, Users, UserCircle2,
} from "lucide-react";
import {
  GlobalStyles, Card, Badge, IconChip, Spinner,
  PAGE_BG, CARD_BG, COLORS, font, mono, btnGhost, btnPrimary, selectStyle, inputStyle,
} from "../designSystem";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const DEFAULT_CENTER = [28.6139, 77.209];
const OLA_MAPS_API_KEY = "81BdA7HuHsQVRzEShFlU0BZTyAjpmDBaxd4zBmiJ";

// ─────────────────────────────────────────────────────────────
//  SNAP-TO-ROAD HELPERS
// ─────────────────────────────────────────────────────────────

function simplifyPoints(points, tolerance = 0.00005) {
  if (!points || points.length < 3) return points;
  const sqTolerance = tolerance * tolerance;

  const getSqSegDist = (p, a, b) => {
    let x = a.longitude, y = a.latitude;
    let dx = b.longitude - x, dy = b.latitude - y;
    if (dx !== 0 || dy !== 0) {
      const t = ((p.longitude - x) * dx + (p.latitude - y) * dy) / (dx * dx + dy * dy);
      if (t > 1) {
        x = b.longitude;
        y = b.latitude;
      } else if (t > 0) {
        x += dx * t;
        y += dy * t;
      }
    }
    dx = p.longitude - x;
    dy = p.latitude - y;
    return dx * dx + dy * dy;
  };

  const simplifyStep = (pts) => {
    if (pts.length <= 2) return pts;
    const first = pts[0];
    const last = pts[pts.length - 1];
    let maxSqDist = 0;
    let index = 0;
    for (let i = 1; i < pts.length - 1; i++) {
      const sqDist = getSqSegDist(pts[i], first, last);
      if (sqDist > maxSqDist) {
        index = i;
        maxSqDist = sqDist;
      }
    }
    if (maxSqDist > sqTolerance) {
      const left = simplifyStep(pts.slice(0, index + 1));
      const right = simplifyStep(pts.slice(index));
      return left.slice(0, -1).concat(right);
    }
    return [first, last];
  };

  return simplifyStep(points);
}

async function fetchRoadPath(waypoints) {
  if (!waypoints || waypoints.length < 2) return waypoints;

  try {
    const { polyline } = await GeoFenceApi.getRoute(waypoints);
    if (!polyline?.length) throw new Error("Empty route geometry");

    return polyline.map((p) => ({
      latitude: Number(p.lat.toFixed(6)),
      longitude: Number(p.lng.toFixed(6)),
    }));
  } catch (err) {
    console.warn(
      "[GeoFence] Routing via backend failed, using straight line:",
      err?.message || err
    );
    return waypoints.map((p) => ({
      latitude: p.latitude,
      longitude: p.longitude,
    }));
  }
}
// ─────────────────────────────────────────────────────────────

function useDebouncedValue(value, delay = 450) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

const emptyCircleForm = {
  name: "",
  type: "office",
  address: "",
  latitude: "",
  longitude: "",
  radiusMeters: 200,
  allowedDepartments: [],
  allowedEmployees: [],
  remarks: "",
};

const emptyPolylineForm = {
  name: "",
  type: "highway",
  address: "",
  waypoints: [],
  polylinePoints: [],
  corridorWidthMeters: 150,
  allowedDepartments: [],
  allowedEmployees: [],
  remarks: "",
};

const GeoFenceScreen = () => {
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};

  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [selectedId, setSelectedId] = useState(null);

  // Tab: "circle" | "polyline"
  const [shapeTab, setShapeTab] = useState("circle");
  const [pickOnMap, setPickOnMap] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showOptional, setShowOptional] = useState(false);

  const [circleForm, setCircleForm] = useState(emptyCircleForm);
  const [polyForm, setPolyForm] = useState(emptyPolylineForm);

  // Loading flag for road-snap requests
  const [routingLoading, setRoutingLoading] = useState(false);

  // ---------- Assignees (departments + employees) ----------
  const [assignableUsers, setAssignableUsers] = useState({ employees: [], departments: [] });
  const [assignableLoading, setAssignableLoading] = useState(false);
  const [assigneeSearch, setAssigneeSearch] = useState("");
  const [showAssigneePicker, setShowAssigneePicker] = useState(false);

  // ---------- Bulk Group Assign Modal ----------
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkGroup, setBulkGroup] = useState("IHMCL");
  const [bulkMode, setBulkMode] = useState("add");
  const [bulkEmpIds, setBulkEmpIds] = useState([]);
  const [bulkSearch, setBulkSearch] = useState("");
  const [bulkSubmitting, setBulkSubmitting] = useState(false);

  const handleBulkAssignGroup = async () => {
    if (bulkEmpIds.length === 0) {
      setError("Please select at least one employee to bulk assign.");
      return;
    }
    setBulkSubmitting(true);
    setError(null);
    try {
      const res = await GeoFenceApi.bulkAssignGroup({
        employeeIds: bulkEmpIds,
        group: bulkGroup,
        mode: bulkMode,
      });
      setShowBulkModal(false);
      setBulkEmpIds([]);
      setBulkSearch("");
      await fetchLocations();
      alert(res?.message || "Employees assigned to location group successfully.");
    } catch (err) {
      setError(err?.message || "Failed to bulk assign employees.");
    } finally {
      setBulkSubmitting(false);
    }
  };

  const form = shapeTab === "circle" ? circleForm : polyForm;
  const setForm = shapeTab === "circle" ? setCircleForm : setPolyForm;

  // ---------- Map refs ----------
  const mapRef = useRef(null);
  const mapElRef = useRef(null);
  const markersRef = useRef({});
  const tempMarkerRef = useRef(null);
  const tempCircleRef = useRef(null);
  const polylineLayerRef = useRef(null);
  const polyPointMarkersRef = useRef([]);
  const pickOnMapRef = useRef(pickOnMap);
  const shapeTabRef = useRef(shapeTab);

  useEffect(() => { pickOnMapRef.current = pickOnMap; }, [pickOnMap]);
  useEffect(() => { shapeTabRef.current = shapeTab; }, [shapeTab]);

  // ---------- OLA place search ----------
  const [placeQuery, setPlaceQuery] = useState("");
  const [placeResults, setPlaceResults] = useState([]);
  const [placeLoading, setPlaceLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const debouncedQuery = useDebouncedValue(placeQuery, 400);
  const geocodeAbortRef = useRef(null);

  useEffect(() => {
    const q = debouncedQuery.trim();
    if (q.length < 3) {
      setPlaceResults([]);
      setPlaceLoading(false);
      return;
    }
    if (geocodeAbortRef.current) geocodeAbortRef.current.abort();
    const controller = new AbortController();
    geocodeAbortRef.current = controller;
    setPlaceLoading(true);
    fetch(
      `https://api.olamaps.io/places/v1/autocomplete?input=${encodeURIComponent(q)}&api_key=${OLA_MAPS_API_KEY}`,
      { signal: controller.signal, headers: { Accept: "application/json" } }
    )
      .then((r) => {
        if (!r.ok) throw new Error(`OLA ${r.status}`);
        return r.json();
      })
      .then((data) =>
        setPlaceResults(
          data.status === "ok" && Array.isArray(data.predictions) ? data.predictions : []
        )
      )
      .catch((err) => {
        if (err.name !== "AbortError") console.warn(err);
        setPlaceResults([]);
      })
      .finally(() => setPlaceLoading(false));
    return () => controller.abort();
  }, [debouncedQuery]);

  const handlePickPlace = (place) => {
    const lat = place.geometry?.location?.lat;
    const lng = place.geometry?.location?.lng;
    if (!mapRef.current || typeof lat !== "number" || typeof lng !== "number") return;

    mapRef.current.flyTo([lat, lng], 16, { duration: 0.8 });
    setShowResults(false);
    const mainName =
      place.structured_formatting?.main_text || place.description?.split(",")[0] || "";
    const fullAddress = place.description || mainName;
    setPlaceQuery(mainName);

    if (shapeTab === "circle") {
      setCircleForm((prev) => ({
        ...prev,
        name: prev.name?.trim() ? prev.name : mainName,
        address: fullAddress,
        latitude: Number(lat.toFixed(6)),
        longitude: Number(lng.toFixed(6)),
      }));
      setShowForm(true);
    }

    if (tempMarkerRef.current && mapRef.current) mapRef.current.removeLayer(tempMarkerRef.current);
    const targetIcon = L.divIcon({
      className: "",
      html: `<div style="width:22px;height:22px;border-radius:50%;background:rgba(30,64,175,0.15);border:2px solid #1e40af;box-shadow:0 0 0 6px rgba(30,64,175,0.08);animation:pulseTarget 1.6s ease-in-out infinite;"></div>`,
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    });
    tempMarkerRef.current = L.marker([lat, lng], { icon: targetIcon }).addTo(mapRef.current);
  };

  // ---------- API ----------
  const fetchLocations = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await GeoFenceApi.getLocations();
      setLocations(res?.data?.locations || []);
    } catch (err) {
      setError(err.message || "Failed to load locations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (admin) fetchLocations();
  }, [admin]);

  // ---------- Fetch assignable users + departments ----------
  const fetchAssignableUsers = async (search = "") => {
    setAssignableLoading(true);
    try {
      const res = await GeoFenceApi.getAssignableUsers(search);
      const data = res?.data ?? res;
      setAssignableUsers({
        employees: data?.employees || [],
        departments: data?.departments || [],
      });
    } catch (err) {
      console.warn("Failed to load assignable users:", err?.message || err);
      setAssignableUsers({ employees: [], departments: [] });
    } finally {
      setAssignableLoading(false);
    }
  };

  useEffect(() => {
    if (admin) fetchAssignableUsers();
  }, [admin]);

  // ---------- Form change ----------
  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]:
        type === "number" ||
          ["latitude", "longitude", "radiusMeters", "corridorWidthMeters"].includes(name)
          ? value === ""
            ? ""
            : Number(value)
          : value,
    }));
  };

  // ---------- Assignee toggles ----------
  const toggleDepartment = (deptId) => {
    setForm((prev) => {
      const list = prev.allowedDepartments || [];
      return {
        ...prev,
        allowedDepartments: list.includes(deptId)
          ? list.filter((x) => x !== deptId)
          : [...list, deptId],
      };
    });
  };

  const toggleEmployee = (empId) => {
    setForm((prev) => {
      const list = prev.allowedEmployees || [];
      return {
        ...prev,
        allowedEmployees: list.includes(empId)
          ? list.filter((x) => x !== empId)
          : [...list, empId],
      };
    });
  };

  const clearAssignees = () => {
    setForm((prev) => ({ ...prev, allowedDepartments: [], allowedEmployees: [] }));
  };

  // ---------- Clear temp visuals ----------
  const clearTempLayers = () => {
    const map = mapRef.current;
    if (!map) return;
    if (tempMarkerRef.current) {
      map.removeLayer(tempMarkerRef.current);
      tempMarkerRef.current = null;
    }
    if (tempCircleRef.current) {
      map.removeLayer(tempCircleRef.current);
      tempCircleRef.current = null;
    }
    if (polylineLayerRef.current) {
      if (polylineLayerRef.current._child) map.removeLayer(polylineLayerRef.current._child);
      map.removeLayer(polylineLayerRef.current);
      polylineLayerRef.current = null;
    }
    polyPointMarkersRef.current.forEach((m) => map.removeLayer(m));
    polyPointMarkersRef.current = [];
  };

  const resetForm = () => {
    setCircleForm(emptyCircleForm);
    setPolyForm(emptyPolylineForm);
    setEditingId(null);
    setAssigneeSearch("");
    setShowAssigneePicker(false);
    setShowOptional(false);
    setShowForm(false);
    clearTempLayers();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setSaving(true);
    try {
      let payload;
      if (shapeTab === "circle") {
        payload = {
          ...circleForm,
          shape: "circle",
          allowedDepartments: circleForm.allowedDepartments || [],
          allowedEmployees: circleForm.allowedEmployees || [],
        };
      } else {
        if (polyForm.waypoints.length < 2) {
          setError("Please add at least 2 waypoints on the map to define the route.");
          setSaving(false);
          return;
        }
        payload = {
          ...polyForm,
          shape: "polyline",
          polylinePoints: polyForm.polylinePoints,
          waypoints: polyForm.waypoints,
          allowedDepartments: polyForm.allowedDepartments || [],
          allowedEmployees: polyForm.allowedEmployees || [],
        };
      }

      if (editingId) {
        await GeoFenceApi.updateLocation(editingId, payload);
        setSuccessMsg("Location updated successfully");
      } else {
        const res = await GeoFenceApi.createLocation(payload);
        setSuccessMsg(res?.data?.message || "Location added successfully");
      }
      resetForm();
      await fetchLocations();
    } catch (err) {
      setError(err.message || "Failed to save location");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (loc) => {
    setEditingId(loc._id);
    setSelectedId(loc._id);
    setShowForm(true);
    clearTempLayers();

    // Normalize assignee IDs (may be populated objects or raw ids)
    const normalizeIds = (arr) =>
      Array.isArray(arr)
        ? arr
          .map((x) => (typeof x === "string" ? x : x?._id))
          .filter(Boolean)
        : [];

    const deptIds = normalizeIds(loc.allowedDepartments);
    const empIds = normalizeIds(loc.allowedEmployees);

    if (loc.shape === "polyline") {
      setShapeTab("polyline");

      const storedWaypoints =
        loc.waypoints && loc.waypoints.length >= 2
          ? loc.waypoints
          : loc.polylinePoints && loc.polylinePoints.length >= 2
            ? [loc.polylinePoints[0], loc.polylinePoints[loc.polylinePoints.length - 1]]
            : [];

      setPolyForm({
        name: loc.name || "",
        type: loc.type || "highway",
        address: loc.address || "",
        waypoints: storedWaypoints.map((p) => ({
          latitude: p.latitude,
          longitude: p.longitude,
          label: p.label,
        })),
        polylinePoints: (loc.polylinePoints || []).map((p) => ({
          latitude: p.latitude,
          longitude: p.longitude,
          label: p.label,
        })),
        corridorWidthMeters: loc.corridorWidthMeters ?? 150,
        allowedDepartments: deptIds,
        allowedEmployees: empIds,
        remarks: loc.remarks || "",
      });

      if (mapRef.current && loc.polylinePoints?.length) {
        mapRef.current.fitBounds(
          loc.polylinePoints.map((p) => [p.latitude, p.longitude]),
          { padding: [60, 60] }
        );
      }
    } else {
      setShapeTab("circle");
      setCircleForm({
        name: loc.name || "",
        type: loc.type || "office",
        address: loc.address || "",
        latitude: loc.latitude ?? "",
        longitude: loc.longitude ?? "",
        radiusMeters: loc.radiusMeters ?? 200,
        allowedDepartments: deptIds,
        allowedEmployees: empIds,
        remarks: loc.remarks || "",
      });
      if (mapRef.current && typeof loc.latitude === "number") {
        mapRef.current.flyTo([loc.latitude, loc.longitude], 16, { duration: 0.6 });
      }
    }

    // Auto-expand the assignee picker if the location already has assignees
    setShowAssigneePicker(deptIds.length > 0 || empIds.length > 0);

    document.getElementById("listPanel")?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this location?")) return;
    setError("");
    setSuccessMsg("");
    try {
      await GeoFenceApi.deleteLocation(id);
      setSuccessMsg("Location deleted successfully");
      await fetchLocations();
      if (selectedId === id) setSelectedId(null);
    } catch (err) {
      setError(err.message || "Failed to delete location");
    }
  };

  useEffect(() => {
    if (!successMsg) return;
    const t = setTimeout(() => setSuccessMsg(""), 3500);
    return () => clearTimeout(t);
  }, [successMsg]);

  // ---------- Init map once ----------
  useEffect(() => {
    if (!mapElRef.current || mapRef.current) return;
    const map = L.map(mapElRef.current, { zoomControl: true }).setView(DEFAULT_CENTER, 12);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
      maxZoom: 19,
    }).addTo(map);

    map.on("click", (e) => {
      if (!pickOnMapRef.current) return;
      const { lat, lng } = e.latlng;

      if (shapeTabRef.current === "circle") {
        setCircleForm((prev) => ({
          ...prev,
          latitude: Number(lat.toFixed(5)),
          longitude: Number(lng.toFixed(5)),
        }));
      } else {
        const newPoint = {
          latitude: Number(lat.toFixed(5)),
          longitude: Number(lng.toFixed(5)),
        };

        setPolyForm((prev) => {
          const waypoints = [...prev.waypoints, newPoint];

          if (waypoints.length < 2) {
            return { ...prev, waypoints, polylinePoints: waypoints };
          }

          setRoutingLoading(true);
          fetchRoadPath(waypoints)
            .then((roadPts) => {
              const simplified = simplifyPoints(roadPts, 0.00005);
              setPolyForm((curr) => ({
                ...curr,
                waypoints,
                polylinePoints: simplified,
              }));
            })
            .finally(() => setRoutingLoading(false));

          return { ...prev, waypoints, polylinePoints: waypoints };
        });
      }
    });

    mapRef.current = map;
  }, []);

  // ---------- Render saved locations (both shapes) ----------
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    Object.values(markersRef.current).forEach(({ layers }) => {
      layers.forEach((l) => map.removeLayer(l));
    });
    markersRef.current = {};

    const bounds = [];

    locations.forEach((loc) => {
      if (editingId && loc._id === editingId) return;
      const color = loc.isActive ? "#1e40af" : "#ef4444";
      const layers = [];

      if (loc.shape === "polyline" && loc.polylinePoints?.length >= 2) {
        const latlngs = loc.polylinePoints.map((p) => [p.latitude, p.longitude]);
        latlngs.forEach((ll) => bounds.push(ll));

        const corridor = L.polyline(latlngs, {
          color,
          weight: 14,
          opacity: 0.15,
          lineCap: "round",
        }).addTo(map);

        const line = L.polyline(latlngs, {
          color,
          weight: 4,
          opacity: 0.95,
          dashArray: "6 6",
        }).addTo(map);

        const startMarker = L.circleMarker(latlngs[0], {
          radius: 7,
          color: "#fff",
          weight: 2,
          fillColor: color,
          fillOpacity: 1,
        }).addTo(map);
        const endMarker = L.circleMarker(latlngs[latlngs.length - 1], {
          radius: 7,
          color: "#fff",
          weight: 2,
          fillColor: color,
          fillOpacity: 1,
        }).addTo(map);

        const escHtml = (v) =>
          String(v ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
        const assigneeCount = Array.isArray(loc.assignedTo) ? loc.assignedTo.length : 0;
        const statusLabel = loc.isActive === false ? "Inactive" : "Active";
        const statusColor = loc.isActive === false ? "#ef4444" : "#10b981";
        const popup = `<div style="font-family:Inter,sans-serif;min-width:190px;max-width:260px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px">
            <span style="font-weight:600;font-size:13px;color:#111827">${escHtml(loc.name || "—")}</span>
            <span style="font-size:10px;font-weight:600;color:${statusColor}">${statusLabel}</span>
          </div>
          ${loc.address ? `<div style="font-size:11.5px;color:#4b5563;margin-bottom:4px;white-space:normal">${escHtml(loc.address)}</div>` : ""}
          <div style="font-size:11px;color:#6b7280">Route • ${loc.polylinePoints.length} pts • Corridor ${loc.corridorWidthMeters || 0} m</div>
          <div style="font-size:11px;color:#6b7280;margin-top:2px">Assigned: ${assigneeCount} ${assigneeCount === 1 ? "employee" : "employees"}</div>
        </div>`;
        const tipOpts = { sticky: true, direction: "top", offset: [0, -8], opacity: 0.96 };
        line.bindPopup(popup);
        line.bindTooltip(popup, tipOpts);
        corridor.bindTooltip(popup, tipOpts);
        startMarker.bindTooltip(popup, tipOpts);
        endMarker.bindTooltip(popup, tipOpts);
        line.on("click", () => setSelectedId(loc._id));

        layers.push(corridor, line, startMarker, endMarker);
        markersRef.current[loc._id] = { layers, kind: "polyline", latlngs };
      } else if (typeof loc.latitude === "number" && typeof loc.longitude === "number") {
        const latlng = [loc.latitude, loc.longitude];
        bounds.push(latlng);

        const escHtml = (v) =>
          String(v ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
        const assigneeCount = Array.isArray(loc.assignedTo) ? loc.assignedTo.length : 0;
        const statusLabel = loc.isActive === false ? "Inactive" : "Active";
        const statusColor = loc.isActive === false ? "#ef4444" : "#10b981";
        const detailsHtml = `<div style="font-family:Inter,sans-serif;min-width:190px;max-width:260px">
             <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px">
               <span style="font-weight:600;font-size:13px;color:#111827">${escHtml(loc.name || "—")}</span>
               <span style="font-size:10px;font-weight:600;color:${statusColor}">${statusLabel}</span>
             </div>
             ${loc.address ? `<div style="font-size:11.5px;color:#4b5563;margin-bottom:4px;white-space:normal">${escHtml(loc.address)}</div>` : ""}
             <div style="font-size:11px;color:#6b7280">Radius: ${loc.radiusMeters || 0} m • ${loc.latitude.toFixed(4)}, ${loc.longitude.toFixed(4)}</div>
             <div style="font-size:11px;color:#6b7280;margin-top:2px">Assigned: ${assigneeCount} ${assigneeCount === 1 ? "employee" : "employees"}</div>
           </div>`;
        const tipOpts = { sticky: true, direction: "top", offset: [0, -8], opacity: 0.96 };

        const marker = L.circleMarker(latlng, {
          radius: 8,
          color: "#fff",
          weight: 2,
          fillColor: color,
          fillOpacity: 1,
        }).addTo(map);
        marker.bindPopup(detailsHtml);
        marker.bindTooltip(detailsHtml, tipOpts);
        marker.on("click", () => setSelectedId(loc._id));

        let circle = null;
        if (loc.radiusMeters > 0) {
          circle = L.circle(latlng, {
            radius: loc.radiusMeters,
            color,
            weight: 1,
            fillColor: color,
            fillOpacity: 0.08,
          }).addTo(map);
          circle.bindTooltip(detailsHtml, tipOpts);
          circle.on("click", () => setSelectedId(loc._id));
        }
        layers.push(marker);
        if (circle) layers.push(circle);
        markersRef.current[loc._id] = { layers, kind: "circle", latlng };
      }
    });

    if (bounds.length && !selectedId) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
    }
 }, [locations, editingId]);

  // ---------- Live preview ----------
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tempMarkerRef.current) {
      map.removeLayer(tempMarkerRef.current);
      tempMarkerRef.current = null;
    }
    if (tempCircleRef.current) {
      map.removeLayer(tempCircleRef.current);
      tempCircleRef.current = null;
    }
    if (polylineLayerRef.current) {
      if (polylineLayerRef.current._child) map.removeLayer(polylineLayerRef.current._child);
      map.removeLayer(polylineLayerRef.current);
      polylineLayerRef.current = null;
    }
    polyPointMarkersRef.current.forEach((m) => map.removeLayer(m));
    polyPointMarkersRef.current = [];

    if (shapeTab === "circle") {
      const { latitude, longitude, radiusMeters } = circleForm;
      if (typeof latitude === "number" && typeof longitude === "number") {
        tempMarkerRef.current = L.marker([latitude, longitude]).addTo(map);
        if (radiusMeters > 0) {
          tempCircleRef.current = L.circle([latitude, longitude], {
            radius: Number(radiusMeters),
            color: COLORS.blue.text,
            weight: 1,
            fillColor: COLORS.blue.text,
            fillOpacity: 0.12,
            dashArray: "4 4",
          }).addTo(map);
        }
      }
    } else {
      const roadPts = polyForm.polylinePoints || [];
      const userPts = polyForm.waypoints || [];

      if (roadPts.length >= 2) {
        const latlngs = roadPts.map((p) => [p.latitude, p.longitude]);

        const corridorWeight = Math.max(
          10,
          Math.min(40, (polyForm.corridorWidthMeters || 150) / 8)
        );
        polylineLayerRef.current = L.polyline(latlngs, {
          color: COLORS.blue.text,
          weight: corridorWeight,
          opacity: 0.15,
          lineCap: "round",
        }).addTo(map);

        const centerLine = L.polyline(latlngs, {
          color: COLORS.blue.text,
          weight: 3,
          dashArray: "6 6",
          opacity: 0.95,
        }).addTo(map);
        polylineLayerRef.current._child = centerLine;
      }

      userPts.forEach((p, idx) => {
        const isFirst = idx === 0;
        const isLast = idx === userPts.length - 1;
        const m = L.circleMarker([p.latitude, p.longitude], {
          radius: isFirst || isLast ? 8 : 6,
          color: "#fff",
          weight: 2,
          fillColor: isFirst ? "#16a34a" : isLast ? "#dc2626" : COLORS.blue.text,
          fillOpacity: 1,
        }).addTo(map);

        const tipText = isFirst ? "Start" : isLast ? "End" : `Point ${idx + 1}`;
        m.bindTooltip(tipText, { direction: "top", offset: [0, -6] });

        polyPointMarkersRef.current.push(m);
      });
    }
  }, [
    shapeTab,
    circleForm.latitude,
    circleForm.longitude,
    circleForm.radiusMeters,
    polyForm.polylinePoints,
    polyForm.waypoints,
    polyForm.corridorWidthMeters,
    editingId,
  ]);

  useEffect(() => {
    return () => {
      const map = mapRef.current;
      if (map && polylineLayerRef.current?._child) {
        map.removeLayer(polylineLayerRef.current._child);
      }
    };
  }, [polyForm.polylinePoints, shapeTab]);

  // ---------- Highlight selected ----------
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedId) return;
    const entry = markersRef.current[selectedId];
    if (!entry) return;
    if (entry.kind === "circle" && entry.latlng) {
      map.flyTo(entry.latlng, Math.max(map.getZoom(), 15), { duration: 0.6 });
    } else if (entry.kind === "polyline" && entry.latlngs?.length) {
      map.fitBounds(entry.latlngs, { padding: [80, 80] });
    }
  }, [selectedId]);

  // ---------- Filter ----------
  const filteredLocations = useMemo(() => {
    return locations.filter((loc) => {
      const matchesSearch =
        !searchTerm ||
        loc.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        loc.address?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesType = typeFilter === "all" || loc.type === typeFilter;
      return matchesSearch && matchesType;
    });
  }, [locations, searchTerm, typeFilter]);

  const activeCount = locations.filter((l) => l.isActive).length;
  const inactiveCount = locations.filter((l) => !l.isActive).length;

  const getTypeIcon = (type) => {
    switch (type) {
      case "office":
        return <Building2 size={13} />;
      case "warehouse":
        return <Warehouse size={13} />;
      case "branch":
        return <Store size={13} />;
      case "site":
        return <Factory size={13} />;
      case "highway":
        return <Route size={13} />;
      default:
        return <MapPin size={13} />;
    }
  };

  const field = { display: "flex", flexDirection: "column", gap: 6 };
  const label = { fontSize: 11, color: "#9ca3af", fontWeight: 600 };

  const searchWrapRef = useRef(null);
  useEffect(() => {
    const onClick = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setShowResults(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  // ---------- Polyline point controls ----------
  const removeLastPoint = () => {
    setPolyForm((prev) => {
      const waypoints = prev.waypoints.slice(0, -1);

      if (waypoints.length < 2) {
        return { ...prev, waypoints, polylinePoints: waypoints };
      }

      setRoutingLoading(true);
      fetchRoadPath(waypoints)
        .then((roadPts) => {
          setPolyForm((curr) => ({
            ...curr,
            waypoints,
            polylinePoints: simplifyPoints(roadPts, 0.00005),
          }));
        })
        .finally(() => setRoutingLoading(false));

      return { ...prev, waypoints };
    });
  };

  const clearPoints = () => {
    setPolyForm((prev) => ({ ...prev, waypoints: [], polylinePoints: [] }));
  };

  // ---------- Assignee helpers for display ----------
  const getDeptName = (id) =>
    assignableUsers.departments.find((d) => d._id === id)?.name || "…";
  const getEmpName = (id) => {
    const emp = assignableUsers.employees.find((e) => e._id === id);
    if (!emp) return "…";
    return `${emp.firstName || ""} ${emp.lastName || ""}`.trim() || emp.email || "…";
  };

  const selectedDeptCount = form.allowedDepartments?.length || 0;
  const selectedEmpCount = form.allowedEmployees?.length || 0;

  const filteredEmployees = useMemo(() => {
    const q = assigneeSearch.trim().toLowerCase();
    if (!q) return assignableUsers.employees;
    return assignableUsers.employees.filter((e) => {
      const name = `${e.firstName || ""} ${e.lastName || ""}`.toLowerCase();
      const id = (e.employeeId || "").toLowerCase();
      const email = (e.email || "").toLowerCase();
      return name.includes(q) || id.includes(q) || email.includes(q);
    });
  }, [assignableUsers.employees, assigneeSearch]);

  if (adminLoading) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: "100vh",
          background: PAGE_BG,
        }}
      >
        <GlobalStyles />
        <Spinner size={28} />
      </div>
    );
  }
  if (!admin) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: "100vh",
          background: PAGE_BG,
        }}
      >
        <GlobalStyles />
        <p style={{ color: "#6b7280", fontSize: 13.5 }}>
          You are not authorized to access this page.
        </p>
      </div>
    );
  }

  return (
    <div
      className="ds-root"
      style={{ minHeight: "100vh", background: PAGE_BG, fontFamily: font }}
    >
      <GlobalStyles />
      <style>{`
        @keyframes pulseTarget {
          0%   { transform: scale(1);   opacity: 1; }
          70%  { transform: scale(1.6); opacity: 0; }
          100% { transform: scale(1.6); opacity: 0; }
        }
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>

      {/* ── Sticky wrapper — full-width, PAGE_BG so scrolled content is hidden ── */}
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 1000,
          background: PAGE_BG,
          padding: "12px 12px 0",
        }}
      >
        {/* ── Inner rounded card ──────────────────────────────────────────── */}
        <div
          style={{
            background: CARD_BG,
            border: "0.5px solid #f3f4f6",
            borderRadius: 14,
            boxShadow: "0 1px 3px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)",
          }}
        >
          <div
            style={{
              padding: "12px 18px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16,
              flexWrap: "wrap",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <IconChip tone="blue" size={28}>
                <MapPin size={15} color={COLORS.blue.text} />
              </IconChip>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: "#1a1d29" }}>
                  Geo-fence locations
                </div>
                <div style={{ fontSize: 12, color: "#9ca3af" }}>
                  {shapeTab === "circle"
                    ? "Search a place on the map, then click to set the exact point"
                    : "Click on the map — routes will automatically follow roads"}
                </div>
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <button
                type="button"
                className="ds-btn-ghost"
                style={btnGhost}
                onClick={() => setShowBulkModal(true)}
              >
                <Users size={14} /> Bulk Assign Group
              </button>
              {!showForm && (
                <button
                  type="button"
                  className="ds-btn-primary"
                  style={btnPrimary}
                  onClick={() => {
                    setCircleForm(emptyCircleForm);
                    setPolyForm(emptyPolylineForm);
                    setEditingId(null);
                    setShowOptional(false);
                    setShowForm(true);
                  }}
                >
                  <Plus size={14} /> Add Location
                </button>
              )}
              <button
                className="ds-btn-ghost"
                style={btnGhost}
                onClick={fetchLocations}
                disabled={loading}
              >
                {loading ? <Spinner size={13} /> : <RefreshCw size={13} />}{" "}
                {loading ? "Refreshing" : "Refresh"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Two-panel body with padded gutters ───────────────────────────── */}
      <div
        style={{
          display: "flex",
          gap: 12,
          padding: "12px 12px 12px",
          minHeight: "calc(100vh - 74px)",
        }}
      >
        {/* LEFT PANEL */}
        <div
          id="listPanel"
          style={{
            flex: "1 1 44%",
            minWidth: 340,
            overflowY: "auto",
            maxHeight: "calc(100vh - 86px)",
          }}
        >
          {/* Compact Stats Strip */}
          <div
            style={{
              display: "flex",
              gap: 10,
              flexWrap: "wrap",
              marginBottom: 14,
            }}
          >
            <div style={{ flex: 1, minWidth: 100, padding: "10px 14px", background: CARD_BG, borderRadius: 10, border: "0.5px solid #e5e7eb", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: 12, color: "#6b7280", fontWeight: 500 }}>Total</span>
              <span style={{ fontSize: 16, fontWeight: 700, color: "#1a1d29", fontFamily: mono }}>{locations.length}</span>
            </div>
            <div style={{ flex: 1, minWidth: 100, padding: "10px 14px", background: CARD_BG, borderRadius: 10, border: "0.5px solid #e5e7eb", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: 12, color: COLORS.green.text, fontWeight: 500 }}>Active</span>
              <span style={{ fontSize: 16, fontWeight: 700, color: COLORS.green.text, fontFamily: mono }}>{activeCount}</span>
            </div>
            <div style={{ flex: 1, minWidth: 100, padding: "10px 14px", background: CARD_BG, borderRadius: 10, border: "0.5px solid #e5e7eb", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: 12, color: COLORS.amber.text, fontWeight: 500 }}>Inactive</span>
              <span style={{ fontSize: 16, fontWeight: 700, color: COLORS.amber.text, fontFamily: mono }}>{inactiveCount}</span>
            </div>
          </div>

          {error && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 9,
                padding: "10px 14px",
                borderRadius: 8,
                marginBottom: 16,
                fontSize: 13,
                background: COLORS.red.bg,
                color: COLORS.red.text,
                border: `0.5px solid ${COLORS.red.border}`,
              }}
            >
              <AlertCircle size={15} /> {error}
            </div>
          )}
          {successMsg && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 9,
                padding: "10px 14px",
                borderRadius: 8,
                marginBottom: 16,
                fontSize: 13,
                background: COLORS.green.bg,
                color: COLORS.green.text,
                border: `0.5px solid ${COLORS.green.border}`,
              }}
            >
              <CheckCircle2 size={15} /> {successMsg}
            </div>
          )}

          {/* Form Card (shown only when adding or editing) */}
          {showForm && (
          <Card style={{ padding: 18, marginBottom: 18 }}>
            {/* Shape tabs */}
            <div
              style={{
                display: "flex",
                gap: 6,
                padding: 4,
                background: "#f3f4f6",
                borderRadius: 10,
                marginBottom: 18,
                maxWidth: 340,
              }}
            >
              {[
                { key: "circle", label: "Circle", icon: <CircleDot size={13} /> },
                { key: "polyline", label: "Polyline (Route)", icon: <Route size={13} /> },
              ].map((t) => {
                const active = shapeTab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => {
                      setShapeTab(t.key);
                      clearTempLayers();
                    }}
                    style={{
                      flex: 1,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                      padding: "7px 12px",
                      borderRadius: 8,
                      border: "none",
                      cursor: "pointer",
                      fontSize: 12,
                      fontWeight: 600,
                      background: active ? "#fff" : "transparent",
                      color: active ? COLORS.blue.text : "#6b7280",
                      boxShadow: active ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                      transition: "all 0.15s ease",
                    }}
                  >
                    {t.icon} {t.label}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSubmit}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 16,
                  gap: 12,
                  flexWrap: "wrap",
                }}
              >
                <h3
                  style={{
                    fontSize: 14.5,
                    fontWeight: 700,
                    margin: 0,
                    color: "#1a1d29",
                    display: "flex",
                    alignItems: "center",
                    gap: 7,
                  }}
                >
                  {editingId ? (
                    <>
                      <Pencil size={15} /> Edit {shapeTab} location
                    </>
                  ) : (
                    <>
                      <Plus size={15} /> Add {shapeTab} location
                    </>
                  )}
                </h3>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => setPickOnMap((v) => !v)}
                    className="ds-btn-ghost"
                    style={{
                      ...btnGhost,
                      height: 28,
                      fontSize: 11.5,
                      padding: "0 10px",
                      background: pickOnMap ? COLORS.blue.bg : "transparent",
                      color: pickOnMap ? COLORS.blue.text : "#6b7280",
                      borderColor: pickOnMap ? COLORS.blue.border : "#e5e7eb",
                    }}
                  >
                    <Crosshair size={12} /> {pickOnMap ? "Picking on map" : "Pick on map"}
                  </button>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="ds-btn-ghost"
                    style={{ ...btnGhost, height: 28, fontSize: 11.5, padding: "0 10px" }}
                  >
                    <X size={12} /> Cancel
                  </button>
                </div>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                  gap: 14,
                  marginBottom: 18,
                }}
              >
                <div style={field}>
                  <label style={label}>Name *</label>
                  <input
                    className="ds-input"
                    style={inputStyle}
                    name="name"
                    placeholder="e.g. Spaze Palazzo"
                    value={form.name}
                    onChange={handleChange}
                    required
                  />
                </div>

                {shapeTab === "circle" ? (
                  <div style={field}>
                    <label style={label}>Type *</label>
                    <select
                      className="ds-select"
                      style={{ ...inputStyle, cursor: "pointer" }}
                      name="type"
                      value={circleForm.type}
                      onChange={handleChange}
                      required
                    >
                      <option value="office">Office</option>
                      <option value="site">Site</option>
                      <option value="warehouse">Warehouse</option>
                      <option value="branch">Branch</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                ) : (
                  <div style={field}>
                    <label style={label}>Type *</label>
                    <select
                      className="ds-select"
                      style={{ ...inputStyle, cursor: "pointer" }}
                      name="type"
                      value={polyForm.type}
                      onChange={handleChange}
                      required
                    >
                      <option value="highway">Highway</option>
                      <option value="site">Site Route</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                )}

                <div style={{ ...field, gridColumn: "1 / -1" }}>
                  <label style={label}>Address</label>
                  <input
                    className="ds-input"
                    style={inputStyle}
                    name="address"
                    placeholder="Full address"
                    value={form.address}
                    onChange={handleChange}
                  />
                </div>

                {shapeTab === "circle" ? (
                  <>
                    <div style={field}>
                      <label style={label}>Latitude *</label>
                      <input
                        className="ds-input"
                        style={inputStyle}
                        name="latitude"
                        type="number"
                        step="0.00001"
                        placeholder="28.39947"
                        value={circleForm.latitude}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div style={field}>
                      <label style={label}>Longitude *</label>
                      <input
                        className="ds-input"
                        style={inputStyle}
                        name="longitude"
                        type="number"
                        step="0.00001"
                        placeholder="77.03861"
                        value={circleForm.longitude}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div style={field}>
                      <label style={label}>Radius (meters)</label>
                      <input
                        className="ds-input"
                        style={inputStyle}
                        name="radiusMeters"
                        type="number"
                        placeholder="200"
                        value={circleForm.radiusMeters}
                        onChange={handleChange}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div style={field}>
                      <label style={label}>Corridor width (meters) *</label>
                      <input
                        className="ds-input"
                        style={inputStyle}
                        name="corridorWidthMeters"
                        type="number"
                        placeholder="150"
                        value={polyForm.corridorWidthMeters}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div style={{ ...field, gridColumn: "span 1" }}>
                      <label style={label}>
                        Waypoints ({polyForm.waypoints.length})
                      </label>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          onClick={removeLastPoint}
                          disabled={!polyForm.waypoints.length}
                          style={{ ...btnGhost, height: 34, flex: 1, fontSize: 11.5 }}
                        >
                          <Undo2 size={12} /> Undo last
                        </button>
                        <button
                          type="button"
                          onClick={clearPoints}
                          disabled={!polyForm.waypoints.length}
                          style={{
                            ...btnGhost,
                            height: 34,
                            flex: 1,
                            fontSize: 11.5,
                            color: COLORS.red.text,
                            borderColor: COLORS.red.border,
                          }}
                        >
                          <Trash2 size={12} /> Clear all
                        </button>
                      </div>
                    </div>
                    {polyForm.waypoints.length > 0 && (
                      <div style={{ ...field, gridColumn: "1 / -1" }}>
                        <label style={label}>Waypoints preview</label>
                        <div
                          style={{
                            maxHeight: 110,
                            overflowY: "auto",
                            padding: 10,
                            background: "#f9fafb",
                            borderRadius: 8,
                            border: "0.5px solid #f3f4f6",
                            fontFamily: mono,
                            fontSize: 11,
                            color: "#6b7280",
                          }}
                        >
                          {polyForm.waypoints.map((p, i) => (
                            <div
                              key={i}
                              style={{ display: "flex", gap: 8, alignItems: "center", padding: "3px 0" }}
                            >
                              <span style={{ minWidth: 22, color: COLORS.blue.text, fontWeight: 600 }}>
                                #{i + 1}
                              </span>
                              <Navigation size={10} />
                              <span>
                                {p.latitude.toFixed(5)}, {p.longitude.toFixed(5)}
                              </span>
                            </div>
                          ))}
                        </div>
                        <div style={{ fontSize: 10.5, color: "#9ca3af", marginTop: 4 }}>
                          {polyForm.polylinePoints.length} road points generated
                          {routingLoading ? " • following roads…" : ""}
                        </div>
                      </div>
                    )}
                  </>
                )}

                <div style={field}>
                  <label style={label}>Remarks</label>
                  <input
                    className="ds-input"
                    style={inputStyle}
                    name="remarks"
                    placeholder="Optional notes"
                    value={form.remarks}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* ─────────── ASSIGNEES ─────────── */}
              <div
                style={{
                  marginBottom: 18,
                  padding: 14,
                  borderRadius: 12,
                  border: `0.5px solid ${selectedDeptCount + selectedEmpCount > 0
                      ? COLORS.blue.border
                      : "#e5e7eb"
                    }`,
                  background:
                    selectedDeptCount + selectedEmpCount > 0
                      ? "rgba(30,64,175,0.03)"
                      : "#fafafa",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <Users size={14} color={COLORS.blue.text} />
                    <span style={{ fontSize: 13, fontWeight: 700, color: "#1a1d29" }}>
                      Assignees
                    </span>
                    <Badge tone="blue">
                      {selectedDeptCount} dept · {selectedEmpCount} emp
                    </Badge>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    {(selectedDeptCount > 0 || selectedEmpCount > 0) && (
                      <button
                        type="button"
                        onClick={clearAssignees}
                        className="ds-btn-ghost"
                        style={{ ...btnGhost, height: 28, fontSize: 11.5, padding: "0 10px" }}
                      >
                        <X size={12} /> Clear
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowAssigneePicker((v) => !v)}
                      className="ds-btn-ghost"
                      style={{
                        ...btnGhost,
                        height: 28,
                        fontSize: 11.5,
                        padding: "0 10px",
                        background: showAssigneePicker ? COLORS.blue.bg : "transparent",
                        color: showAssigneePicker ? COLORS.blue.text : "#6b7280",
                        borderColor: showAssigneePicker ? COLORS.blue.border : "#e5e7eb",
                      }}
                    >
                      {showAssigneePicker ? "Hide" : "Choose"}
                    </button>
                  </div>
                </div>

                <div style={{ fontSize: 11.5, color: "#9ca3af", marginTop: 6 }}>
                  Leave empty to allow all employees. Otherwise, only the selected
                  departments/employees can use this geo-fence.
                </div>

                {/* Selected chips (always visible) */}
                {(selectedDeptCount > 0 || selectedEmpCount > 0) && (
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 6,
                      marginTop: 10,
                    }}
                  >
                    {(form.allowedDepartments || []).map((id) => (
                      <span
                        key={`d-${id}`}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 5,
                          padding: "3px 8px",
                          borderRadius: 20,
                          background: COLORS.blue.bg,
                          color: COLORS.blue.text,
                          border: `0.5px solid ${COLORS.blue.border}`,
                          fontSize: 11,
                          fontWeight: 500,
                        }}
                      >
                        <Building2 size={10} /> {getDeptName(id)}
                        <button
                          type="button"
                          onClick={() => toggleDepartment(id)}
                          style={{
                            background: "transparent",
                            border: "none",
                            cursor: "pointer",
                            color: "inherit",
                            display: "flex",
                            padding: 0,
                          }}
                        >
                          <X size={10} />
                        </button>
                      </span>
                    ))}
                    {(form.allowedEmployees || []).map((id) => (
                      <span
                        key={`e-${id}`}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 5,
                          padding: "3px 8px",
                          borderRadius: 20,
                          background: COLORS.green.bg,
                          color: COLORS.green.text,
                          border: `0.5px solid ${COLORS.green.border}`,
                          fontSize: 11,
                          fontWeight: 500,
                        }}
                      >
                        <UserCircle2 size={10} /> {getEmpName(id)}
                        <button
                          type="button"
                          onClick={() => toggleEmployee(id)}
                          style={{
                            background: "transparent",
                            border: "none",
                            cursor: "pointer",
                            color: "inherit",
                            display: "flex",
                            padding: 0,
                          }}
                        >
                          <X size={10} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {/* Expanded picker */}
                {showAssigneePicker && (
                  <div style={{ marginTop: 14 }}>
                    {assignableLoading ? (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          fontSize: 12,
                          color: "#9ca3af",
                          padding: 10,
                        }}
                      >
                        <Loader2 size={14} className="spin" /> Loading employees &
                        departments…
                      </div>
                    ) : (
                      <>
                        {/* Departments */}
                        <div style={{ marginBottom: 14 }}>
                          <div
                            style={{
                              fontSize: 11,
                              color: "#6b7280",
                              fontWeight: 700,
                              marginBottom: 6,
                              display: "flex",
                              alignItems: "center",
                              gap: 6,
                            }}
                          >
                            <Building2 size={11} /> Departments
                          </div>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                            {assignableUsers.departments.length === 0 ? (
                              <span style={{ fontSize: 11.5, color: "#9ca3af" }}>
                                No departments available
                              </span>
                            ) : (
                              assignableUsers.departments.map((d) => {
                                const active = form.allowedDepartments?.includes(d._id);
                                return (
                                  <button
                                    key={d._id}
                                    type="button"
                                    onClick={() => toggleDepartment(d._id)}
                                    style={{
                                      padding: "5px 10px",
                                      borderRadius: 20,
                                      fontSize: 11.5,
                                      fontWeight: 500,
                                      cursor: "pointer",
                                      border: `0.5px solid ${active ? COLORS.blue.border : "#e5e7eb"
                                        }`,
                                      background: active ? COLORS.blue.bg : "#fff",
                                      color: active ? COLORS.blue.text : "#6b7280",
                                      transition: "all 0.12s ease",
                                    }}
                                  >
                                    {active ? "✓ " : ""}
                                    {d.name}
                                  </button>
                                );
                              })
                            )}
                          </div>
                        </div>

                        {/* Employees */}
                        <div>
                          <div
                            style={{
                              fontSize: 11,
                              color: "#6b7280",
                              fontWeight: 700,
                              marginBottom: 6,
                              display: "flex",
                              alignItems: "center",
                              gap: 6,
                            }}
                          >
                            <UserCircle2 size={11} /> Employees
                          </div>
                          <input
                            className="ds-input"
                            style={{ ...inputStyle, marginBottom: 8 }}
                            placeholder="Filter by name / employee ID / email…"
                            value={assigneeSearch}
                            onChange={(e) => setAssigneeSearch(e.target.value)}
                          />
                          <div
                            style={{
                              maxHeight: 200,
                              overflowY: "auto",
                              border: "0.5px solid #f3f4f6",
                              borderRadius: 8,
                              background: "#fff",
                            }}
                          >
                            {filteredEmployees.length === 0 ? (
                              <div
                                style={{
                                  padding: 14,
                                  fontSize: 11.5,
                                  color: "#9ca3af",
                                  textAlign: "center",
                                }}
                              >
                                No employees match
                              </div>
                            ) : (
                              filteredEmployees.map((e) => {
                                const active = form.allowedEmployees?.includes(e._id);
                                return (
                                  <label
                                    key={e._id}
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: 10,
                                      padding: "8px 12px",
                                      cursor: "pointer",
                                      background: active
                                        ? "rgba(30,64,175,0.05)"
                                        : "transparent",
                                      borderBottom: "0.5px solid #f3f4f6",
                                      fontSize: 12,
                                    }}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={active}
                                      onChange={() => toggleEmployee(e._id)}
                                    />
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                      <div
                                        style={{
                                          fontWeight: 600,
                                          color: "#1a1d29",
                                          overflow: "hidden",
                                          textOverflow: "ellipsis",
                                          whiteSpace: "nowrap",
                                        }}
                                      >
                                        {`${e.firstName || ""} ${e.lastName || ""}`.trim() ||
                                          e.email ||
                                          "Unnamed"}
                                      </div>
                                      <div
                                        style={{
                                          fontSize: 11,
                                          color: "#9ca3af",
                                          fontFamily: mono,
                                          overflow: "hidden",
                                          textOverflow: "ellipsis",
                                          whiteSpace: "nowrap",
                                        }}
                                      >
                                        {[e.employeeId, e.department?.name, e.email]
                                          .filter(Boolean)
                                          .join(" · ")}
                                      </div>
                                    </div>
                                  </label>
                                );
                              })
                            )}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 6 }}>
                <button
                  type="submit"
                  className="ds-btn-primary"
                  style={{ ...btnPrimary, flex: 1 }}
                  disabled={saving || routingLoading}
                >
                  {saving ? (
                    <>
                      <Spinner size={13} color="rgba(255,255,255,0.35)" accent="#fff" /> Saving
                    </>
                  ) : editingId ? (
                    <>
                      <CheckCircle2 size={14} /> Update location
                    </>
                  ) : (
                    <>
                      <Plus size={14} /> Save location
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="ds-btn-ghost"
                  style={btnGhost}
                >
                  Cancel
                </button>
              </div>
            </form>
          </Card>
          )}

          {/* Locations list (hidden while adding/editing for a clean, focused layout) */}
          {!showForm && (
          <Card style={{ padding: 20 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              <h3
                style={{
                  fontSize: 14.5,
                  fontWeight: 700,
                  margin: 0,
                  color: "#1a1d29",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <CircleDot size={15} /> All locations
                <Badge tone="blue">{filteredLocations.length}</Badge>
              </h3>
            </div>

            <div
              style={{
                display: "flex",
                gap: 10,
                flexWrap: "wrap",
                alignItems: "center",
                marginBottom: 18,
              }}
            >
              <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
                <Search
                  size={15}
                  style={{
                    position: "absolute",
                    left: 12,
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "#9ca3af",
                    pointerEvents: "none",
                  }}
                />
                <input
                  className="ds-input"
                  style={{ ...inputStyle, padding: "0 34px 0 36px" }}
                  placeholder="Search by name or address"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm("")}
                    style={{
                      position: "absolute",
                      right: 10,
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "transparent",
                      border: "none",
                      cursor: "pointer",
                      color: "#9ca3af",
                      display: "flex",
                      padding: 4,
                    }}
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
              <select
                className="ds-select"
                style={selectStyle}
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="all">All types</option>
                <option value="office">Office</option>
                <option value="site">Site</option>
                <option value="warehouse">Warehouse</option>
                <option value="branch">Branch</option>
                <option value="highway">Highway</option>
                <option value="other">Other</option>
              </select>
            </div>

            {loading ? (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
                  gap: 16,
                }}
              >
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    style={{ border: "0.5px solid #f3f4f6", borderRadius: 12, padding: 18 }}
                  >
                    <div
                      style={{
                        width: "60%",
                        height: 15,
                        background: "#f3f4f6",
                        borderRadius: 6,
                        marginBottom: 10,
                      }}
                    />
                    <div
                      style={{ width: "90%", height: 12, background: "#f3f4f6", borderRadius: 6 }}
                    />
                  </div>
                ))}
              </div>
            ) : filteredLocations.length === 0 ? (
              <div style={{ textAlign: "center", padding: "48px 24px" }}>
                <MapPin size={40} color="#d1d5db" />
                <p
                  style={{
                    margin: "12px 0 0",
                    fontWeight: 600,
                    fontSize: 13.5,
                    color: "#374151",
                  }}
                >
                  {locations.length === 0 ? "No locations yet" : "No matches"}
                </p>
                <p style={{ margin: "5px 0 0", fontSize: 12.5, color: "#9ca3af" }}>
                  {locations.length === 0
                    ? "Add your first office or site location above."
                    : "Try adjusting your search or filter."}
                </p>
              </div>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
                  gap: 16,
                }}
              >
                {filteredLocations.map((loc) => {
                  const isSelected = selectedId === loc._id;
                  const isPoly = loc.shape === "polyline";
                  const deptCount = Array.isArray(loc.allowedDepartments)
                    ? loc.allowedDepartments.length
                    : 0;
                  const empCount = Array.isArray(loc.allowedEmployees)
                    ? loc.allowedEmployees.length
                    : 0;
                  return (
                    <div
                      key={loc._id}
                      onClick={() => setSelectedId(loc._id)}
                      className="ds-metric"
                      style={{
                        background: isSelected ? "#f8faff" : CARD_BG,
                        border: isSelected
                          ? `1px solid ${COLORS.blue.border}`
                          : "0.5px solid #f3f4f6",
                        borderRadius: 12,
                        padding: 16,
                        display: "flex",
                        flexDirection: "column",
                        gap: 11,
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          gap: 10,
                        }}
                      >
                        <div>
                          <h4
                            style={{
                              fontSize: 14,
                              fontWeight: 700,
                              margin: 0,
                              color: "#1a1d29",
                              display: "flex",
                              alignItems: "center",
                              gap: 6,
                            }}
                          >
                            {isPoly ? (
                              <Route size={13} color={COLORS.blue.text} />
                            ) : (
                              <CircleDot size={13} color={COLORS.blue.text} />
                            )}
                            {loc.name}
                          </h4>
                          {loc.remarks && (
                            <div style={{ fontSize: 11.5, color: "#9ca3af", marginTop: 3 }}>
                              {loc.remarks}
                            </div>
                          )}
                        </div>
                        <Badge tone="blue">
                          {getTypeIcon(loc.type)} {loc.type}
                        </Badge>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 7,
                          fontSize: 12,
                          color: "#6b7280",
                        }}
                      >
                        <MapPin size={12} color="#9ca3af" style={{ flexShrink: 0 }} />
                        <span
                          style={{
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {loc.address || "—"}
                        </span>
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                        {isPoly ? (
                          <>
                            <div
                              style={{
                                padding: "7px 9px",
                                borderRadius: 7,
                                background: "#f9fafb",
                                border: "0.5px solid #f3f4f6",
                                fontSize: 11,
                                color: "#6b7280",
                                display: "flex",
                                alignItems: "center",
                                gap: 5,
                                fontFamily: mono,
                              }}
                            >
                              <Navigation size={10} /> {loc.polylinePoints?.length || 0} pts
                            </div>
                            <div
                              style={{
                                padding: "7px 9px",
                                borderRadius: 7,
                                background: "#f9fafb",
                                border: "0.5px solid #f3f4f6",
                                fontSize: 11,
                                color: "#6b7280",
                                display: "flex",
                                alignItems: "center",
                                gap: 5,
                                fontFamily: mono,
                              }}
                            >
                              <Route size={10} /> ±{loc.corridorWidthMeters} m
                            </div>
                          </>
                        ) : (
                          <>
                            <div
                              style={{
                                padding: "7px 9px",
                                borderRadius: 7,
                                background: "#f9fafb",
                                border: "0.5px solid #f3f4f6",
                                fontSize: 11,
                                color: "#6b7280",
                                display: "flex",
                                alignItems: "center",
                                gap: 5,
                                fontFamily: mono,
                              }}
                            >
                              <CircleDot size={10} /> {loc.radiusMeters} m
                            </div>
                            <div
                              style={{
                                padding: "7px 9px",
                                borderRadius: 7,
                                background: "#f9fafb",
                                border: "0.5px solid #f3f4f6",
                                fontSize: 11,
                                color: "#6b7280",
                                display: "flex",
                                alignItems: "center",
                                gap: 5,
                                fontFamily: mono,
                                overflow: "hidden",
                              }}
                            >
                              <MapPin size={10} />
                              {typeof loc.latitude === "number"
                                ? loc.latitude.toFixed(3)
                                : "—"}
                              ,{" "}
                              {typeof loc.longitude === "number"
                                ? loc.longitude.toFixed(3)
                                : "—"}
                            </div>
                          </>
                        )}
                      </div>

                      {/* Assignee summary row */}
                      <div
                        style={{
                          display: "flex",
                          gap: 6,
                          flexWrap: "wrap",
                          fontSize: 11,
                          color: "#6b7280",
                        }}
                      >
                        {deptCount === 0 && empCount === 0 ? (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              padding: "3px 8px",
                              borderRadius: 20,
                              background: "#f9fafb",
                              border: "0.5px solid #f3f4f6",
                            }}
                          >
                            <Users size={10} /> Everyone
                          </span>
                        ) : (
                          <>
                            {deptCount > 0 && (
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 4,
                                  padding: "3px 8px",
                                  borderRadius: 20,
                                  background: COLORS.blue.bg,
                                  color: COLORS.blue.text,
                                  border: `0.5px solid ${COLORS.blue.border}`,
                                }}
                              >
                                <Building2 size={10} /> {deptCount} dept
                              </span>
                            )}
                            {empCount > 0 && (
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 4,
                                  padding: "3px 8px",
                                  borderRadius: 20,
                                  background: COLORS.green.bg,
                                  color: COLORS.green.text,
                                  border: `0.5px solid ${COLORS.green.border}`,
                                }}
                              >
                                <UserCircle2 size={10} /> {empCount} emp
                              </span>
                            )}
                          </>
                        )}
                      </div>

                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <Badge tone={loc.isActive ? "green" : "red"} dot>
                          {loc.isActive ? "Active" : "Inactive"}
                        </Badge>
                        <div
                          style={{ display: "flex", gap: 6 }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => handleEdit(loc)}
                            className="ds-btn-ghost"
                            style={{
                              ...btnGhost,
                              height: 28,
                              padding: "0 10px",
                              color: COLORS.blue.text,
                              borderColor: COLORS.blue.border,
                              background: COLORS.blue.bg,
                            }}
                          >
                            <Pencil size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(loc._id)}
                            className="ds-btn-ghost"
                            style={{
                              ...btnGhost,
                              height: 28,
                              padding: "0 10px",
                              color: COLORS.red.text,
                              borderColor: COLORS.red.border,
                              background: COLORS.red.bg,
                            }}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
          )}
        </div>

        {/* RIGHT PANEL — MAP (floating rounded card) */}
        <div
          style={{
            flex: "1 1 56%",
            position: "sticky",
            top: 86,
            height: "calc(100vh - 98px)",
            borderRadius: 14,
            overflow: "hidden",
            border: "0.5px solid #f3f4f6",
            background: "#e5e7eb",
            boxShadow: "0 1px 3px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)",
          }}
        >
          <div ref={mapElRef} style={{ width: "100%", height: "100%" }} />

          {/* Place search */}
          <div
            ref={searchWrapRef}
            style={{
              position: "absolute",
              top: 16,
              left: 16,
              right: 16,
              zIndex: 1000,
              maxWidth: 420,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                background: "rgba(255,255,255,0.97)",
                backdropFilter: "blur(8px)",
                borderRadius: 12,
                border: "0.5px solid #e5e7eb",
                boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
                padding: "0 12px",
                height: 44,
              }}
            >
              <Search size={15} color="#9ca3af" />
              <input
                value={placeQuery}
                onChange={(e) => {
                  setPlaceQuery(e.target.value);
                  setShowResults(true);
                }}
                onFocus={() => setShowResults(true)}
                placeholder="Search a place (e.g. Connaught Place Delhi)"
                style={{
                  flex: 1,
                  border: "none",
                  outline: "none",
                  background: "transparent",
                  fontSize: 13,
                  color: "#1f2937",
                  height: "100%",
                }}
              />
              {placeLoading ? (
                <Loader2 size={14} className="spin" color="#9ca3af" />
              ) : placeQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setPlaceQuery("");
                    setPlaceResults([]);
                    setShowResults(false);
                  }}
                  style={{
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                    color: "#9ca3af",
                    display: "flex",
                    padding: 4,
                  }}
                >
                  <X size={14} />
                </button>
              ) : null}
            </div>

            {showResults && (placeResults.length > 0 || placeLoading) && (
              <div
                style={{
                  marginTop: 6,
                  background: "#fff",
                  borderRadius: 12,
                  border: "0.5px solid #e5e7eb",
                  boxShadow: "0 8px 24px rgba(0,0,0,0.1)",
                  overflow: "hidden",
                  maxHeight: 320,
                  overflowY: "auto",
                }}
              >
                {placeResults.map((p) => (
                  <button
                    key={p.place_id}
                    type="button"
                    onClick={() => handlePickPlace(p)}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 10,
                      width: "100%",
                      textAlign: "left",
                      padding: "10px 14px",
                      background: "transparent",
                      border: "none",
                      cursor: "pointer",
                      borderBottom: "0.5px solid #f3f4f6",
                      fontSize: 12.5,
                      color: "#1f2937",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "#f9fafb")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                  >
                    <MapPin
                      size={14}
                      color={COLORS.blue.text}
                      style={{ flexShrink: 0, marginTop: 1 }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontWeight: 600,
                          marginBottom: 2,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {p.structured_formatting?.main_text || p.description?.split(",")[0]}
                      </div>
                      <div
                        style={{
                          fontSize: 11.5,
                          color: "#6b7280",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {p.structured_formatting?.secondary_text || p.description}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Routing progress chip */}
          {routingLoading && (
            <div
              style={{
                position: "absolute",
                top: 72,
                left: "50%",
                transform: "translateX(-50%)",
                zIndex: 900,
                background: "rgba(255,255,255,0.97)",
                backdropFilter: "blur(6px)",
                padding: "8px 14px",
                borderRadius: 30,
                fontSize: 12,
                fontWeight: 600,
                color: COLORS.blue.text,
                boxShadow: "0 2px 10px rgba(0,0,0,0.08)",
                border: `0.5px solid ${COLORS.blue.border}`,
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <Loader2 size={13} className="spin" /> Following roads…
            </div>
          )}

          {/* Pick-mode chip */}
          <div
            style={{
              position: "absolute",
              bottom: 16,
              left: 16,
              zIndex: 500,
              background: "rgba(255,255,255,0.95)",
              backdropFilter: "blur(6px)",
              padding: "8px 14px",
              borderRadius: 30,
              fontSize: 12,
              fontWeight: 500,
              color: pickOnMap ? COLORS.blue.text : "#6b7280",
              boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
              border: `0.5px solid ${pickOnMap ? COLORS.blue.border : "#e5e7eb"}`,
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Crosshair size={13} />
            {shapeTab === "circle"
              ? pickOnMap
                ? "Click map to set lat/lng"
                : "Map click disabled"
              : pickOnMap
                ? "Click map to add waypoints (route follows roads)"
                : "Map click disabled"}
          </div>

          {shapeTab === "polyline" && !editingId && polyForm.waypoints.length > 0 && (
            <div
              style={{
                position: "absolute",
                bottom: 16,
                right: 16,
                zIndex: 500,
                background: "rgba(255,255,255,0.95)",
                backdropFilter: "blur(6px)",
                padding: "8px 14px",
                borderRadius: 30,
                fontSize: 12,
                fontWeight: 600,
                color: COLORS.blue.text,
                boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
                border: `0.5px solid ${COLORS.blue.border}`,
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Navigation size={13} /> {polyForm.waypoints.length} waypoint
              {polyForm.waypoints.length > 1 ? "s" : ""}
            </div>
          )}
        </div>
      </div>

      {showBulkModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: 14,
              width: "100%",
              maxWidth: 520,
              padding: 20,
              boxShadow: "0 20px 50px rgba(0,0,0,0.2)",
              display: "flex",
              flexDirection: "column",
              gap: 14,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#0f172a" }}>
                Bulk Assign Employees to Location Group
              </h3>
              <button
                type="button"
                onClick={() => setShowBulkModal(false)}
                style={{ border: "none", background: "transparent", cursor: "pointer", padding: 4 }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                  Location Group
                </label>
                <select
                  value={bulkGroup}
                  onChange={(e) => setBulkGroup(e.target.value)}
                  style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13 }}
                >
                  <option value="IHMCL">All IHMCL Plazas</option>
                  <option value="NON_IHMCL">All Non-IHMCL Sites</option>
                  <option value="OFFICE">Office (Spaze Palazo)</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                  Assignment Mode
                </label>
                <select
                  value={bulkMode}
                  onChange={(e) => setBulkMode(e.target.value)}
                  style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13 }}
                >
                  <option value="add">Add to existing</option>
                  <option value="replace">Replace other groups</option>
                </select>
              </div>
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                Select Employees ({bulkEmpIds.length} selected)
              </label>
              <input
                type="text"
                value={bulkSearch}
                onChange={(e) => setBulkSearch(e.target.value)}
                placeholder="Search by name or employee ID..."
                style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13, marginBottom: 8, boxSizing: "border-box" }}
              />
              <div style={{ maxHeight: 220, overflowY: "auto", border: "1px solid #e2e8f0", borderRadius: 8, padding: 6 }}>
                {(assignableUsers.employees || [])
                  .filter((u) => {
                    const q = bulkSearch.trim().toLowerCase();
                    if (!q) return true;
                    const name = `${u.firstName || ""} ${u.lastName || ""} ${u.name || ""}`.toLowerCase();
                    return name.includes(q) || String(u.employeeId || "").toLowerCase().includes(q);
                  })
                  .slice(0, 80)
                  .map((u) => {
                    const uid = String(u._id);
                    const checked = bulkEmpIds.includes(uid);
                    return (
                      <label
                        key={uid}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          padding: "6px 8px",
                          borderRadius: 6,
                          cursor: "pointer",
                          background: checked ? "#f0fdfa" : "transparent",
                          fontSize: 13,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setBulkEmpIds((prev) =>
                              prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
                            )
                          }
                        />
                        <span style={{ fontWeight: 600 }}>{u.employeeId || "—"}</span>
                        <span style={{ color: "#475569" }}>
                          {u.firstName || u.name || ""} {u.lastName || ""}
                        </span>
                      </label>
                    );
                  })}
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button
                type="button"
                className="ds-btn-ghost"
                style={btnGhost}
                onClick={() => setShowBulkModal(false)}
                disabled={bulkSubmitting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="ds-btn-primary"
                style={btnPrimary}
                onClick={handleBulkAssignGroup}
                disabled={bulkSubmitting || bulkEmpIds.length === 0}
              >
                {bulkSubmitting ? "Assigning..." : `Assign ${bulkEmpIds.length || ""} Employee(s)`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GeoFenceScreen;