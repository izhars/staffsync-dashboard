// src/pages/HRAssetsDashboard.js
import React, { useEffect, useState, useContext, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { AdminContext } from "../context/AdminContext";
import AssetsApi from "../api/AssetsApi";
import EmployeesApi from "../api/EmployeesApi";
import {
  GlobalStyles, Card, Badge, IconChip, Spinner,
  PAGE_BG, CARD_BG, PRIMARY, COLORS, font, mono,
  btnGhost, btnPrimary, inputStyle, selectStyle,
} from "../designSystem";

// ─── Inline SVG Icons ────────────────────────────────────────────────────────
const Icon = ({ d, size = 16, color = "currentColor", style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    style={{ flexShrink: 0, ...style }}>
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);

const Icons = {
  box: ["M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z", "M3.27 6.96L12 12.01l8.73-5.05", "M12 22.08V12"],
  plus: ["M12 5v14", "M5 12h14"],
  edit: ["M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7", "M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"],
  trash: ["M3 6h18", "M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6", "M10 11v6M14 11v6"],
  eye: ["M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z", "M12 15a3 3 0 100-6 3 3 0 000 6z"],
  userPlus: ["M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2", "M9 11a4 4 0 100-8 4 4 0 000 8z", "M19 8v6M22 11h-6"],
  checkCircle: ["M22 11.08V12a10 10 0 11-5.93-9.14", "M22 4L12 14.01l-3-3"],
  search: "M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z",
  refresh: ["M23 4v6h-6", "M1 20v-6h6", "M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"],
  warning: ["M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z", "M12 9v4", "M12 17h.01"],
  inbox: ["M22 12h-6l-2 3h-4l-2-3H2", "M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z"],
  calendar: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
  users: ["M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2", "M9 11a4 4 0 100-8 4 4 0 000 8z", "M23 21v-2a4 4 0 00-3-3.87", "M16 3.13a4 4 0 010 7.75"],
  location: ["M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z", "M12 13a3 3 0 100-6 3 3 0 000 6z"],
  tag: ["M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z", "M7 7h.01"],
  info: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 16v-4", "M12 8h.01"],
  arrowLeft: ["M19 12H5", "M12 19l-7-7 7-7"],
  arrowRight: ["M5 12h14", "M12 5l7 7-7 7"],
  laptop: ["M20 16V7a2 2 0 00-2-2H6a2 2 0 00-2 2v9M2 20h20M6 16h12"],
  monitor: ["M20 3H4a2 2 0 00-2 2v11a2 2 0 002 2h16a2 2 0 002-2V5a2 2 0 00-2-2z", "M8 21h8", "M12 17v4"],
};

// ─── Constants ──────────────────────────────────────────────────────────────
const CATEGORY_OPTIONS = ["laptop", "desktop", "mobile", "tablet", "accessories", "furniture", "other"];
const STATUS_OPTIONS = ["available", "assigned", "under-maintenance", "retired"];

const STATUS_TONE = {
  available: "green",
  assigned: "amber",
  "under-maintenance": "blue",
  retired: "red",
};

const STATUS_LABEL = {
  available: "Available",
  assigned: "Assigned",
  "under-maintenance": "Under Maintenance",
  retired: "Retired",
};

const STATUS_DESCRIPTION = {
  available: "Asset is available for assignment",
  assigned: "Asset is assigned to an employee",
  "under-maintenance": "Asset is undergoing maintenance",
  retired: "Asset is retired and no longer in use",
};

// ─── Helpers ────────────────────────────────────────────────────────────────
const fmtDate = (d) => {
  if (!d) return '—';
  try {
    return new Date(d).toLocaleDateString('en-IN', {
      year: 'numeric', month: 'short', day: 'numeric',
    });
  } catch { return '—'; }
};

const fmtCurrency = (n) => {
  if (!n) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(n);
};

const statusTone = (s) => STATUS_TONE[s] || 'slate';
const statusLabel = (s) => STATUS_LABEL[s] || s;
const statusDescription = (s) => STATUS_DESCRIPTION[s] || '';

// ─── Debounce Hook ──────────────────────────────────────────────────────────
const useDebounce = (value, delay) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
};

// ─── Main Component ─────────────────────────────────────────────────────────
const HRAssetsDashboard = () => {
  const navigate = useNavigate();
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};

  const [assets, setAssets] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [assignModal, setAssignModal] = useState(null);
  const [statusModal, setStatusModal] = useState(null);
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    assetId: "", name: "", category: "laptop", location: "",
    purchaseDate: "", purchasePrice: "", warrantyExpiry: "", assignedTo: "",
  });
  const [statusForm, setStatusForm] = useState({ status: '', remarks: '' });

  const [filters, setFilters] = useState({ category: "", status: "", search: "" });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const pageSize = 12;

  const debouncedSearch = useDebounce(filters.search, 300);

  // ─── Fetch ────────────────────────────────────────────────────────────────
  const fetchAssets = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const queryParams = {
        ...filters,
        search: debouncedSearch,
        page: currentPage,
        limit: pageSize,
      };
      Object.keys(queryParams).forEach(k => { if (!queryParams[k]) delete queryParams[k]; });

      const res = await AssetsApi.getAllAssets(queryParams);
      if (res.success) {
        setAssets(res.data?.assets || res.assets || []);
        setTotalPages(Math.ceil((res.data?.total || res.count || 0) / pageSize));
      }
    } catch (err) {
      setError(err.message || "Failed to load assets");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, filters.category, filters.status, currentPage]);

  const fetchEmployees = async () => {
    try {
      const res = await EmployeesApi.getAllEmployees();
      if (res.success) setEmployees(res.employees || []);
    } catch (err) {
      console.error("Failed to fetch employees:", err);
    }
  };

  useEffect(() => { fetchAssets(); }, [fetchAssets]);
  useEffect(() => { fetchEmployees(); }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAssets();
    setTimeout(() => setRefreshing(false), 800);
  };

  const showSuccess = (msg) => { setSuccess(msg); setTimeout(() => setSuccess(null), 3000); };

  // ─── Filter handlers ──────────────────────────────────────────────────────
  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setFilters({ category: "", status: "", search: "" });
    setCurrentPage(1);
  };

  const hasActiveFilters = filters.search || filters.category || filters.status;

  // ─── Modal handlers ───────────────────────────────────────────────────────
  const openCreateModal = () => {
    setEditingAsset(null);
    setFormData({
      assetId: "", name: "", category: "laptop", location: "",
      purchaseDate: "", purchasePrice: "", warrantyExpiry: "", assignedTo: "",
    });
    setShowModal(true);
  };

  const openEditModal = (asset) => {
    setEditingAsset(asset);
    setFormData({
      assetId: asset.assetId || "",
      name: asset.name || "",
      category: asset.category || "laptop",
      location: asset.location || "",
      purchaseDate: asset.purchaseDate ? new Date(asset.purchaseDate).toISOString().split("T")[0] : "",
      purchasePrice: asset.purchasePrice || "",
      warrantyExpiry: asset.warrantyExpiry ? new Date(asset.warrantyExpiry).toISOString().split("T")[0] : "",
      assignedTo: asset.assignedTo?._id || "",
    });
    setShowModal(true);
  };

  const openStatusModal = (asset) => {
    setStatusModal(asset);
    setStatusForm({ status: asset.status || '', remarks: asset.remarks || '' });
  };

  const openAssignModal = (asset) => {
    setAssignModal(asset);
    setSelectedEmployee("");
  };

  const closeModal = () => { setShowModal(false); setEditingAsset(null); };
  const closeStatusModal = () => { setStatusModal(null); setStatusForm({ status: '', remarks: '' }); };
  const closeAssignModal = () => { setAssignModal(null); setSelectedEmployee(""); };

  // ─── Submit handlers ──────────────────────────────────────────────────────
  const handleModalSubmit = async () => {
    setSubmitting(true);
    try {
      const payload = {
        assetId: formData.assetId,
        name: formData.name,
        category: formData.category,
        location: formData.location || "",
        purchaseDate: formData.purchaseDate || undefined,
        purchasePrice: formData.purchasePrice || undefined,
        warrantyExpiry: formData.warrantyExpiry || undefined,
      };

      if (editingAsset) {
        await AssetsApi.updateAsset(editingAsset._id, payload);
        if (formData.assignedTo && formData.assignedTo !== editingAsset.assignedTo?._id) {
          await AssetsApi.assignAsset(editingAsset._id, formData.assignedTo);
        }
        showSuccess("Asset updated successfully");
      } else {
        const createRes = await AssetsApi.createAsset(payload);
        if (formData.assignedTo && createRes.data?.asset?._id) {
          await AssetsApi.assignAsset(createRes.data.asset._id, formData.assignedTo);
        }
        showSuccess("Asset created successfully");
      }
      fetchAssets();
      closeModal();
    } catch (err) {
      setError(`Error: ${err.message || "Something went wrong"}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssign = async () => {
    if (!assignModal || !selectedEmployee) {
      setError("Please select an employee");
      return;
    }
    setSubmitting(true);
    try {
      await AssetsApi.assignAsset(assignModal._id, selectedEmployee);
      showSuccess("Asset assigned successfully");
      fetchAssets();
      closeAssignModal();
    } catch (err) {
      setError(`Error: ${err.message || "Failed to assign asset"}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async () => {
    if (!statusModal || !statusForm.status) {
      setError("Please select a status");
      return;
    }
    if (statusModal.status === 'assigned' && statusForm.status !== 'assigned') {
      const ok = window.confirm("This asset is currently assigned. Changing status will automatically return it. Continue?");
      if (!ok) return;
    }
    setSubmitting(true);
    try {
      await AssetsApi.changeAssetStatus(statusModal._id, {
        status: statusForm.status,
        remarks: statusForm.remarks,
      });
      showSuccess(`Status updated to '${statusForm.status}'`);
      fetchAssets();
      closeStatusModal();
    } catch (err) {
      setError(`Error: ${err.message || "Failed to update status"}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReturn = async (assetId) => {
    const condition = prompt("Condition (excellent, good, fair, poor):", "good");
    const remarks = prompt("Remarks (optional):");
    if (!condition) return;
    try {
      await AssetsApi.returnAsset(assetId, condition, remarks);
      showSuccess("Asset returned successfully");
      fetchAssets();
    } catch (err) {
      setError(`Error: ${err.message || "Failed to return asset"}`);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this asset?")) return;
    try {
      await AssetsApi.deleteAsset(id);
      setAssets(prev => prev.filter(a => a._id !== id));
      showSuccess("Asset deleted successfully");
    } catch (err) {
      setError(`Error: ${err.message || "Failed to delete asset"}`);
    }
  };

  // ─── Derived ──────────────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const byStatus = { available: 0, assigned: 0, "under-maintenance": 0, retired: 0 };
    assets.forEach(a => { if (byStatus[a.status] !== undefined) byStatus[a.status]++; });
    return { total: assets.length, ...byStatus };
  }, [assets]);

  // ─── Guards ───────────────────────────────────────────────────────────────
  if (adminLoading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: PAGE_BG }}>
        <GlobalStyles />
        <Spinner size={30} />
      </div>
    );
  }

  if (!admin || !admin.role) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: PAGE_BG }}>
        <GlobalStyles />
        <div style={{ background: CARD_BG, padding: 40, borderRadius: 12, textAlign: "center", border: "0.5px solid #f3f4f6", maxWidth: 340 }}>
          <IconChip tone="red" size={44}>
            <Icon d={Icons.warning} size={22} color={COLORS.red.text} />
          </IconChip>
          <h2 style={{ margin: "16px 0 6px 0", fontSize: 18, fontWeight: 700, color: "#1a1d29" }}>Access denied</h2>
          <p style={{ color: "#6b7280", fontSize: 13, margin: 0 }}>You are not authorized to access this page.</p>
        </div>
      </div>
    );
  }

  // ─── Render ───────────────────────────────────────────────────────────────
  const metrics = [
    { label: 'Total assets', value: stats.total, icon: Icons.box, tone: 'blue', trend: 'All', sub: 'All records' },
    { label: 'Available', value: stats.available, icon: Icons.checkCircle, tone: 'green', trend: 'Free', sub: 'Ready to assign' },
    { label: 'Assigned', value: stats.assigned, icon: Icons.users, tone: 'amber', trend: 'In use', sub: 'In use' },
    { label: 'Under maintenance', value: stats["under-maintenance"], icon: Icons.warning, tone: 'blue', trend: 'Service', sub: 'Being repaired' },
  ];

  return (
    <div className="ds-root" style={{ minHeight: "100vh", background: PAGE_BG, fontFamily: font }}>
      <GlobalStyles />

      {/* ── Sticky wrapper — full-width, PAGE_BG so scrolled content is hidden ── */}
      <div
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 10,
          background: PAGE_BG,
          padding: '12px 12px 0',
        }}
      >
        {/* Inner rounded card */}
        <div
          style={{
            background: CARD_BG,
            border: '0.5px solid #f3f4f6',
            borderRadius: 14,
            boxShadow: '0 1px 3px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)',
          }}
        >
          <div style={{ padding: '12px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <IconChip tone="blue" size={28}>
                <Icon d={Icons.box} size={14} color={COLORS.blue.text} />
              </IconChip>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#1a1d29' }}>HR asset management</div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>Track, assign, and manage company assets</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <Badge tone="blue" dot>{stats.total} assets</Badge>
              <button
                className="ds-btn-ghost"
                style={{ ...btnGhost, height: 32, padding: '0 12px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={handleRefresh}
                disabled={refreshing || loading}
              >
                {refreshing ? <Spinner size={12} /> : <Icon d={Icons.refresh} size={12} />}
                {refreshing ? "Refreshing…" : "Refresh"}
              </button>
              <button
                className="ds-btn-primary"
                style={{ ...btnPrimary, height: 32, padding: '0 14px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={openCreateModal}
              >
                <Icon d={Icons.plus} size={12} color="#fff" /> Create asset
              </button>
            </div>
          </div>
        </div>
      </div>

      <main style={{ padding: '20px 12px 48px' }}>

        {/* ── Notifications ─────────────────────────────────────────────── */}
        {error && (
          <Card style={{ padding: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, borderColor: COLORS.red.border, background: COLORS.red.bg }}>
            <Icon d={Icons.warning} size={16} color={COLORS.red.text} />
            <span style={{ color: COLORS.red.text, fontSize: 12.5, flex: 1 }}>{error}</span>
            <button onClick={() => setError(null)} style={{ background: 'none', border: 'none', color: COLORS.red.text, cursor: 'pointer', fontSize: 16 }}>×</button>
          </Card>
        )}
        {success && (
          <Card style={{ padding: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, borderColor: COLORS.green.border, background: COLORS.green.bg }}>
            <Icon d={Icons.checkCircle} size={16} color={COLORS.green.text} />
            <span style={{ color: COLORS.green.text, fontSize: 12.5, flex: 1 }}>{success}</span>
            <button onClick={() => setSuccess(null)} style={{ background: 'none', border: 'none', color: COLORS.green.text, cursor: 'pointer', fontSize: 16 }}>×</button>
          </Card>
        )}

        {/* ── Stats Cards ───────────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
          {metrics.map((m, idx) => (
            <Card key={idx} delay={idx * 25} style={{ padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <IconChip tone={m.tone} size={34}>
                  <Icon d={m.icon} size={16} color={COLORS[m.tone]?.text || PRIMARY} />
                </IconChip>
                {m.trend && <Badge tone={m.tone}>{m.trend}</Badge>}
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#1a1d29', fontFamily: mono, lineHeight: 1, marginBottom: 4 }}>
                {m.value}
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 2 }}>{m.label}</div>
              <div style={{ fontSize: 11, color: '#9ca3af' }}>{m.sub}</div>
            </Card>
          ))}
        </div>

        {/* ── Filters ───────────────────────────────────────────────────── */}
        <Card style={{ padding: 18, marginBottom: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, alignItems: 'end' }}>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                Search assets
              </label>
              <div style={{ position: 'relative' }}>
                <Icon d={Icons.search} size={14} color="#9ca3af" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  style={{ ...inputStyle, paddingLeft: 34 }}
                  placeholder="Search name or ID…"
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                Category
              </label>
              <select
                style={{ ...inputStyle, cursor: 'pointer' }}
                value={filters.category}
                onChange={(e) => handleFilterChange('category', e.target.value)}
              >
                <option value="">All categories</option>
                {CATEGORY_OPTIONS.map(c => (
                  <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                Status
              </label>
              <select
                style={{ ...inputStyle, cursor: 'pointer' }}
                value={filters.status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
              >
                <option value="">All statuses</option>
                {STATUS_OPTIONS.map(s => (
                  <option key={s} value={s}>{statusLabel(s)}</option>
                ))}
              </select>
            </div>
          </div>

          {hasActiveFilters && (
            <div style={{ marginTop: 14 }}>
              <button className="ds-btn-ghost" style={btnGhost} onClick={clearFilters}>
                Clear all filters
              </button>
            </div>
          )}
        </Card>

        {/* ── Grid ──────────────────────────────────────────────────────── */}
        {loading ? (
          <Card style={{ padding: 60, textAlign: 'center' }}>
            <Spinner size={30} />
            <p style={{ color: '#6b7280', fontSize: 13, marginTop: 12 }}>Loading assets…</p>
          </Card>
        ) : assets.length === 0 ? (
          <Card style={{ textAlign: 'center', padding: '56px 20px' }}>
            <div style={{ display: 'inline-flex', marginBottom: 14 }}>
              <IconChip tone="slate" size={48}>
                <Icon d={Icons.inbox} size={22} color="#9ca3af" />
              </IconChip>
            </div>
            <h3 style={{ color: '#1a1d29', marginBottom: 8, fontSize: 16, fontWeight: 600 }}>
              No assets found
            </h3>
            <p style={{ color: '#9ca3af', fontSize: 13, maxWidth: 400, margin: '0 auto 18px' }}>
              {hasActiveFilters ? 'Try adjusting your filters.' : 'Create your first asset to get started.'}
            </p>
            {hasActiveFilters ? (
              <button className="ds-btn-primary" style={btnPrimary} onClick={clearFilters}>Clear filters</button>
            ) : (
              <button className="ds-btn-primary" style={{ ...btnPrimary, display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={openCreateModal}>
                <Icon d={Icons.plus} size={12} color="#fff" /> Create first asset
              </button>
            )}
          </Card>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
            {assets.map((asset) => (
              <AssetCard
                key={asset._id}
                asset={asset}
                onView={() => setSelectedAsset(asset)}
                onEdit={() => openEditModal(asset)}
                onDelete={() => handleDelete(asset._id)}
                onAssign={() => openAssignModal(asset)}
                onReturn={() => handleReturn(asset._id)}
                onStatusChange={() => openStatusModal(asset)}
              />
            ))}
          </div>
        )}

        {/* ── Pagination ────────────────────────────────────────────────── */}
        {totalPages > 1 && (
          <Card style={{ padding: 14, marginTop: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ fontSize: 12, color: '#9ca3af' }}>
              Page {currentPage} of {totalPages} · {stats.total} records
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                className="ds-btn-ghost"
                style={{ ...btnGhost, height: 30, padding: '0 12px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                <Icon d={Icons.arrowLeft} size={11} /> Prev
              </button>
              <button
                className="ds-btn-ghost"
                style={{ ...btnGhost, height: 30, padding: '0 12px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
              >
                Next <Icon d={Icons.arrowRight} size={11} />
              </button>
            </div>
          </Card>
        )}
      </main>

      {/* ── Create / Edit Modal ───────────────────────────────────────────── */}
      {showModal && (
        <DialogShell onClose={closeModal} maxWidth={520}>
          <DialogHeader title={editingAsset ? "Edit asset" : "Create new asset"} onClose={closeModal} />
          <div style={{ padding: 24, maxHeight: '65vh', overflowY: 'auto' }}>
            <AssetFormFields
              formData={formData}
              setFormData={setFormData}
              employees={employees}
              disabled={submitting}
            />
          </div>
          <DialogFooter>
            <button className="ds-btn-ghost" style={btnGhost} onClick={closeModal} disabled={submitting}>Cancel</button>
            <button className="ds-btn-primary" style={{ ...btnPrimary, display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={handleModalSubmit} disabled={submitting}>
              {submitting ? <Spinner size={12} color="#fff" accent="#fff" /> : <Icon d={editingAsset ? Icons.checkCircle : Icons.plus} size={12} color="#fff" />}
              {submitting ? 'Saving…' : (editingAsset ? 'Update asset' : 'Create asset')}
            </button>
          </DialogFooter>
        </DialogShell>
      )}

      {/* ── Assign Modal ──────────────────────────────────────────────────── */}
      {assignModal && (
        <DialogShell onClose={closeAssignModal} maxWidth={520}>
          <DialogHeader title="Assign asset to employee" onClose={closeAssignModal} />
          <div style={{ padding: 24 }}>
            <div style={{
              padding: 14, background: '#f9fafb', borderRadius: 10,
              border: '0.5px solid #f3f4f6', borderLeft: `3px solid ${PRIMARY}`,
              marginBottom: 18,
            }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#1a1d29', marginBottom: 4 }}>
                {assignModal.name}
              </div>
              <div style={{ fontSize: 12, color: '#9ca3af', fontFamily: mono }}>
                ID: {assignModal.assetId}
              </div>
            </div>

            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
              Select employee *
            </label>
            <select
              value={selectedEmployee}
              onChange={(e) => setSelectedEmployee(e.target.value)}
              style={{ ...inputStyle, cursor: 'pointer' }}
            >
              <option value="">Select an employee…</option>
              {employees.map(emp => (
                <option key={emp._id} value={emp._id}>
                  {emp.employeeId} - {emp.fullName || `${emp.firstName || ''} ${emp.lastName || ''}`} ({emp.designation})
                </option>
              ))}
            </select>

            {employees.length === 0 && (
              <div style={{ fontSize: 12.5, color: '#9ca3af', marginTop: 10, textAlign: 'center' }}>
                No employees available.
              </div>
            )}
          </div>
          <DialogFooter>
            <button className="ds-btn-ghost" style={btnGhost} onClick={closeAssignModal} disabled={submitting}>Cancel</button>
            <button className="ds-btn-primary" style={{ ...btnPrimary, display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={handleAssign} disabled={!selectedEmployee || submitting}>
              {submitting ? <Spinner size={12} color="#fff" accent="#fff" /> : <Icon d={Icons.userPlus} size={12} color="#fff" />}
              {submitting ? 'Assigning…' : 'Assign asset'}
            </button>
          </DialogFooter>
        </DialogShell>
      )}

      {/* ── Status Modal ──────────────────────────────────────────────────── */}
      {statusModal && (
        <DialogShell onClose={closeStatusModal} maxWidth={560}>
          <DialogHeader title="Change asset status" onClose={closeStatusModal} />
          <div style={{ padding: 24, maxHeight: '65vh', overflowY: 'auto' }}>
            <div style={{
              padding: 14, background: '#f9fafb', borderRadius: 10,
              border: '0.5px solid #f3f4f6', borderLeft: `3px solid ${PRIMARY}`,
              marginBottom: 18,
            }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#1a1d29', marginBottom: 4 }}>
                {statusModal.name}
              </div>
              <div style={{ fontSize: 12, color: '#9ca3af', fontFamily: mono }}>
                ID: {statusModal.assetId} · {statusModal.category}
              </div>
              <div style={{ marginTop: 8 }}>
                <Badge tone={statusTone(statusModal.status)} dot>
                  Current: {statusLabel(statusModal.status)}
                </Badge>
              </div>
            </div>

            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 10 }}>
              Select new status *
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, marginBottom: 18 }}>
              {STATUS_OPTIONS.map((option) => {
                const tone = statusTone(option);
                const c = COLORS[tone];
                const active = statusForm.status === option;
                return (
                  <div
                    key={option}
                    onClick={() => setStatusForm({ ...statusForm, status: option })}
                    style={{
                      padding: 14, borderRadius: 10, cursor: 'pointer',
                      border: `1px solid ${active ? c.border : '#f3f4f6'}`,
                      background: active ? c.bg : '#f9fafb',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ fontSize: 13, fontWeight: 700, color: active ? c.text : '#1a1d29', marginBottom: 4 }}>
                      {statusLabel(option)}
                    </div>
                    <div style={{ fontSize: 11.5, color: active ? c.text : '#9ca3af', opacity: 0.85 }}>
                      {statusDescription(option)}
                    </div>
                  </div>
                );
              })}
            </div>

            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
              Remarks (optional)
            </label>
            <textarea
              rows={3}
              value={statusForm.remarks}
              onChange={(e) => setStatusForm({ ...statusForm, remarks: e.target.value })}
              placeholder="Add remarks about the status change…"
              style={{ ...inputStyle, height: 'auto', padding: 12, resize: 'vertical', fontFamily: font }}
            />

            <div style={{
              marginTop: 14, padding: 12, borderRadius: 8,
              background: COLORS.amber.bg, border: `0.5px solid ${COLORS.amber.border}`,
              fontSize: 12, color: COLORS.amber.text,
            }}>
              <div style={{ fontWeight: 600, marginBottom: 4 }}>Status change rules</div>
              <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.6 }}>
                <li>Assets cannot be edited when status is "assigned"</li>
                <li>Changing from "assigned" will automatically return the asset</li>
                <li>"Retired" assets cannot be reassigned</li>
              </ul>
            </div>
          </div>
          <DialogFooter>
            <button className="ds-btn-ghost" style={btnGhost} onClick={closeStatusModal} disabled={submitting}>Cancel</button>
            <button
              className="ds-btn-primary"
              style={{ ...btnPrimary, display: 'inline-flex', alignItems: 'center', gap: 6 }}
              onClick={handleStatusChange}
              disabled={!statusForm.status || statusForm.status === statusModal.status || submitting}
            >
              {submitting ? <Spinner size={12} color="#fff" accent="#fff" /> : <Icon d={Icons.edit} size={12} color="#fff" />}
              {submitting ? 'Updating…' : 'Update status'}
            </button>
          </DialogFooter>
        </DialogShell>
      )}

      {/* ── Details Modal ─────────────────────────────────────────────────── */}
      {selectedAsset && (
        <DialogShell onClose={() => setSelectedAsset(null)} maxWidth={720}>
          <DialogHeader title={`Asset details · ${selectedAsset.assetId}`} onClose={() => setSelectedAsset(null)} />
          <div style={{ padding: 24, maxHeight: '70vh', overflowY: 'auto' }}>
            <DetailSection title="Basic information">
              <DetailItem label="Name" value={selectedAsset.name} />
              <DetailItem label="Category" value={selectedAsset.category} />
              <DetailItem label="Location" value={selectedAsset.location || '—'} />
              <DetailItem label="Status" value={
                <Badge tone={statusTone(selectedAsset.status)} dot>
                  {statusLabel(selectedAsset.status)}
                </Badge>
              } />
            </DetailSection>

            <DetailSection title="Assignment information">
              <DetailItem label="Assigned to" value={
                selectedAsset.assignedTo
                  ? `${selectedAsset.assignedTo.firstName} ${selectedAsset.assignedTo.lastName}`
                  : 'Available'
              } />
              <DetailItem label="Assigned date" value={fmtDate(selectedAsset.assignedDate)} />
              {selectedAsset.condition && (
                <DetailItem label="Condition" value={selectedAsset.condition} />
              )}
            </DetailSection>

            {selectedAsset.purchaseDate && (
              <DetailSection title="Purchase information">
                <DetailItem label="Purchase date" value={fmtDate(selectedAsset.purchaseDate)} />
                {selectedAsset.purchasePrice && (
                  <DetailItem label="Purchase price" value={fmtCurrency(selectedAsset.purchasePrice)} />
                )}
                {selectedAsset.warrantyExpiry && (
                  <DetailItem label="Warranty expiry" value={fmtDate(selectedAsset.warrantyExpiry)} />
                )}
              </DetailSection>
            )}
          </div>
          <DialogFooter>
            <button className="ds-btn-primary" style={btnPrimary} onClick={() => setSelectedAsset(null)}>Close</button>
          </DialogFooter>
        </DialogShell>
      )}
    </div>
  );
};

// ─── Asset Card ─────────────────────────────────────────────────────────────
const AssetCard = ({ asset, onView, onEdit, onDelete, onAssign, onReturn, onStatusChange }) => {
  const tone = statusTone(asset.status);
  const c = COLORS[tone];

  return (
    <Card
      style={{
        padding: 20, position: 'relative', overflow: 'hidden',
        display: 'flex', flexDirection: 'column', gap: 14,
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-2px)';
        e.currentTarget.style.boxShadow = '0 8px 24px rgba(15,23,42,0.08)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = 'none';
      }}
    >
      <div style={{
        position: 'absolute', top: 0, bottom: 0, left: 0,
        width: 3, background: c.text,
      }} />

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
        <IconChip tone={tone} size={44}>
          <span style={{ fontSize: 16, fontWeight: 700, color: c.text }}>
            {asset.category?.charAt(0)?.toUpperCase() || "A"}
          </span>
        </IconChip>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontSize: 13.5, fontWeight: 700, color: '#1a1d29',
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>
            {asset.name}
          </div>
          <div style={{ fontSize: 11, color: '#9ca3af', fontFamily: mono, marginTop: 2 }}>
            {asset.assetId}
          </div>
          <div style={{ marginTop: 6 }}>
            <Badge tone={tone} dot>{statusLabel(asset.status)}</Badge>
          </div>
        </div>
      </div>

      {/* Meta */}
      <div style={{
        display: 'flex', flexDirection: 'column', gap: 6,
        padding: 12, background: '#f9fafb', borderRadius: 10,
        border: '0.5px solid #f3f4f6',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#6b7280' }}>
          <Icon d={Icons.tag} size={11} color="#9ca3af" />
          <span style={{ textTransform: 'capitalize' }}>{asset.category}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#6b7280' }}>
          <Icon d={Icons.location} size={11} color="#9ca3af" />
          <span>{asset.location || 'No location'}</span>
        </div>
        {asset.assignedTo && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#6b7280' }}>
            <Icon d={Icons.users} size={11} color="#9ca3af" />
            <span>{asset.assignedTo.firstName} {asset.assignedTo.lastName}</span>
          </div>
        )}
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 'auto' }}>
        <button
          onClick={onView}
          style={{ ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5, color: COLORS.blue.text, background: COLORS.blue.bg, borderColor: COLORS.blue.border, display: 'inline-flex', alignItems: 'center', gap: 5 }}
        >
          <Icon d={Icons.eye} size={11} color={COLORS.blue.text} /> View
        </button>
        <button
          onClick={onStatusChange}
          style={{ ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5, color: COLORS.purple.text, background: COLORS.purple.bg, borderColor: COLORS.purple.border, display: 'inline-flex', alignItems: 'center', gap: 5 }}
        >
          <Icon d={Icons.edit} size={11} color={COLORS.purple.text} /> Status
        </button>
        {asset.status === "available" ? (
          <button
            onClick={onAssign}
            style={{ ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5, color: COLORS.amber.text, background: COLORS.amber.bg, borderColor: COLORS.amber.border, display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <Icon d={Icons.userPlus} size={11} color={COLORS.amber.text} /> Assign
          </button>
        ) : (
          <button
            onClick={onReturn}
            style={{ ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5, color: COLORS.green.text, background: COLORS.green.bg, borderColor: COLORS.green.border, display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <Icon d={Icons.checkCircle} size={11} color={COLORS.green.text} /> Return
          </button>
        )}
        <button
          onClick={onEdit}
          style={{ ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5, color: '#6b7280', background: '#f3f4f6', borderColor: '#e5e7eb', display: 'inline-flex', alignItems: 'center', gap: 5 }}
        >
          <Icon d={Icons.edit} size={11} color="#6b7280" /> Edit
        </button>
        <button
          onClick={onDelete}
          style={{ ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5, color: COLORS.red.text, background: COLORS.red.bg, borderColor: COLORS.red.border, display: 'inline-flex', alignItems: 'center', gap: 5 }}
        >
          <Icon d={Icons.trash} size={11} color={COLORS.red.text} /> Delete
        </button>
      </div>
    </Card>
  );
};

// ─── Asset Form Fields ──────────────────────────────────────────────────────
const AssetFormFields = ({ formData, setFormData, employees, disabled }) => (
  <>
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 }}>
      <div>
        <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
          Asset ID *
        </label>
        <input
          type="text"
          value={formData.assetId}
          onChange={(e) => setFormData({ ...formData, assetId: e.target.value })}
          placeholder="LAP-001"
          disabled={disabled}
          style={{ ...inputStyle, fontFamily: mono }}
        />
      </div>
      <div>
        <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
          Asset name *
        </label>
        <input
          type="text"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="Dell Latitude 5420"
          disabled={disabled}
          style={inputStyle}
        />
      </div>
    </div>

    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 }}>
      <div>
        <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
          Category *
        </label>
        <select
          value={formData.category}
          onChange={(e) => setFormData({ ...formData, category: e.target.value })}
          disabled={disabled}
          style={{ ...inputStyle, cursor: 'pointer' }}
        >
          {CATEGORY_OPTIONS.map(c => (
            <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
          ))}
        </select>
      </div>
      <div>
        <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
          Location
        </label>
        <input
          type="text"
          value={formData.location}
          onChange={(e) => setFormData({ ...formData, location: e.target.value })}
          placeholder="Floor 2, Room 204"
          disabled={disabled}
          style={inputStyle}
        />
      </div>
    </div>

    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14, marginBottom: 16 }}>
      <div>
        <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
          Purchase date
        </label>
        <input
          type="date"
          value={formData.purchaseDate}
          onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })}
          disabled={disabled}
          style={inputStyle}
        />
      </div>
      <div>
        <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
          Price (₹)
        </label>
        <input
          type="number"
          value={formData.purchasePrice}
          onChange={(e) => setFormData({ ...formData, purchasePrice: e.target.value })}
          placeholder="75000"
          step="0.01"
          disabled={disabled}
          style={{ ...inputStyle, fontFamily: mono }}
        />
      </div>
      <div>
        <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
          Warranty expiry
        </label>
        <input
          type="date"
          value={formData.warrantyExpiry}
          onChange={(e) => setFormData({ ...formData, warrantyExpiry: e.target.value })}
          disabled={disabled}
          style={inputStyle}
        />
      </div>
    </div>

    <div>
      <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
        Assign to employee (optional)
      </label>
      <select
        value={formData.assignedTo}
        onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
        disabled={disabled}
        style={{ ...inputStyle, cursor: 'pointer' }}
      >
        <option value="">None (keep available)</option>
        {employees.map(emp => (
          <option key={emp._id} value={emp._id}>
            {emp.employeeId} - {emp.fullName || `${emp.firstName || ''} ${emp.lastName || ''}`} ({emp.designation})
          </option>
        ))}
      </select>
    </div>
  </>
);

// ─── Detail Section Helpers ─────────────────────────────────────────────────
const DetailSection = ({ title, children }) => (
  <div style={{ marginBottom: 20 }}>
    <div style={{
      fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
      letterSpacing: '0.08em', color: '#9ca3af', marginBottom: 10,
    }}>{title}</div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
      {children}
    </div>
  </div>
);

const DetailItem = ({ label, value }) => (
  <div style={{ background: '#f9fafb', padding: 12, borderRadius: 8, border: '0.5px solid #f3f4f6' }}>
    <div style={{ fontSize: 10.5, fontWeight: 600, color: '#9ca3af', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
      {label}
    </div>
    <div style={{ fontSize: 13, color: '#1a1d29', fontWeight: 500 }}>
      {value || '—'}
    </div>
  </div>
);

// ─── Dialog Shell Components ────────────────────────────────────────────────
const DialogShell = ({ children, onClose, maxWidth = 560 }) => (
  <div onClick={onClose} style={{
    position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.4)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    zIndex: 1000, padding: 20,
  }}>
    <div onClick={(e) => e.stopPropagation()} style={{
      background: CARD_BG, borderRadius: 12, maxWidth, width: '100%',
      maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column',
      border: '0.5px solid #f3f4f6', boxShadow: '0 20px 40px rgba(15,23,42,0.16)',
      animation: 'fadeUp 0.2s ease',
    }}>
      {children}
    </div>
  </div>
);

const DialogHeader = ({ title, onClose }) => (
  <div style={{ padding: '18px 24px', borderBottom: '0.5px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
    <div style={{ fontSize: 16, fontWeight: 700, color: '#1a1d29' }}>{title}</div>
    <button onClick={onClose} style={{
      background: '#f3f4f6', border: 'none', color: '#374151', cursor: 'pointer',
      fontSize: 18, width: 32, height: 32, borderRadius: 8,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>×</button>
  </div>
);

const DialogFooter = ({ children }) => (
  <div style={{ padding: '14px 24px', borderTop: '0.5px solid #f3f4f6', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
    {children}
  </div>
);

export default HRAssetsDashboard;