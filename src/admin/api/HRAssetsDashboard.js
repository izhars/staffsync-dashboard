import React, { useEffect, useState, useContext, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { AdminContext } from "../context/AdminContext";
import { useTheme } from "../context/ThemeContext";
import Sidebar from "../component/Sidebar";
import Navbar from "../component/Navbar";
import AssetsApi from "../api/AssetsApi";
import EmployeesApi from "../api/EmployeesApi";
import {
  FiEdit,
  FiTrash2,
  FiCheckCircle,
  FiUserPlus,
  FiSearch,
  FiFilter,
  FiEye,
  FiArrowLeft,
  FiArrowRight,
  FiUsers,
  FiLoader,
  FiPlus,
  FiInfo,
  FiAlertCircle,
} from "react-icons/fi";

const categoryOptions = [
  "laptop",
  "desktop",
  "mobile",
  "tablet",
  "accessories",
  "furniture",
  "other",
];

const statusOptions = ["available", "assigned", "under-maintenance", "retired"];

// Debounce hook
const useDebounce = (value, delay) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
};

// Status descriptions
const getStatusDescription = (status) => {
  const descriptions = {
    available: "Asset is available for assignment",
    assigned: "Asset is assigned to an employee",
    "under-maintenance": "Asset is undergoing maintenance",
    retired: "Asset is retired and no longer in use",
  };
  return descriptions[status] || "";
};

const HRAssetsDashboard = () => {
  const navigate = useNavigate();
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};
  const { isDarkMode } = useTheme();

  // Layout state
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const sidebarWidth = sidebarCollapsed ? "80px" : "280px";

  // Data & UX state
  const [assets, setAssets] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Modals
  const [showModal, setShowModal] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [assignModal, setAssignModal] = useState(null);
  const [statusModal, setStatusModal] = useState(null);
  const [selectedEmployee, setSelectedEmployee] = useState("");

  // Forms
  const [formData, setFormData] = useState({
    assetId: "",
    name: "",
    category: "laptop",
    location: "",
    purchaseDate: "",
    purchasePrice: "",
    warrantyExpiry: "",
    assignedTo: "",
  });

  const [statusForm, setStatusForm] = useState({
    status: '',
    remarks: ''
  });

  // Filters & pagination
  const [filters, setFilters] = useState({
    category: "",
    status: "",
    assignedTo: "",
    search: "",
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [pageSize] = useState(12);

  // Initial loading gate
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  // Debounced search
  const debouncedSearch = useDebounce(filters.search, 300);

  // Theme colors
  const themeColors = useMemo(
    () => ({
      background: isDarkMode ? "#0f172a" : "#f8fafc",
      cardBg: isDarkMode ? "#1e293b" : "#ffffff",
      cardBgSecondary: isDarkMode ? "#2d3748" : "#f7fafc",
      textPrimary: isDarkMode ? "#e2e8f0" : "#1a202c",
      textSecondary: isDarkMode ? "#94a3b8" : "#718096",
      textMuted: isDarkMode ? "#64748b" : "#a0aec0",
      border: isDarkMode ? "#374151" : "#e2e8f0",
      borderLight: isDarkMode ? "#4b5563" : "#f1f5f9",
      primary: "#3b82f6",
      accent: isDarkMode ? "#6366f1" : "#4f46e5",
      success: "#10b981",
      warning: "#f59e0b",
      error: "#ef4444",
      gradient: isDarkMode
        ? "linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
        : "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    }),
    [isDarkMode]
  );

  // Status color mapping
  const statusColor = (status) => {
    const colors = {
      available: themeColors.success,
      assigned: themeColors.warning,
      "under-maintenance": themeColors.primary,
      retired: themeColors.error,
    };
    return colors[status] || themeColors.border;
  };

  const handleMenuToggle = () =>
    setSidebarCollapsed((prevCollapsed) => !prevCollapsed);

  // ===================== API CALLS =====================
  const fetchAssets = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const queryParams = {
        ...filters,
        search: debouncedSearch,
        page: currentPage,
        limit: pageSize
      };

      // Remove empty filters
      Object.keys(queryParams).forEach(key => {
        if (!queryParams[key]) delete queryParams[key];
      });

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
  }, [debouncedSearch, filters, currentPage, pageSize]);

  const fetchEmployees = async () => {
    try {
      const res = await EmployeesApi.getAllEmployees();
      if (res.success) {
        setEmployees(res.employees || []);
      }
    } catch (err) {
      console.error("Failed to fetch employees:", err);
    }
  };

  // Initial load
  useEffect(() => {
    fetchAssets();
    fetchEmployees();
  }, []);

  // Refetch on filters/page change
  useEffect(() => {
    fetchAssets();
  }, [debouncedSearch, filters.category, filters.status, currentPage]);

  // Initial loading gate
  useEffect(() => {
    if (!adminLoading && !loading) {
      const timer = setTimeout(() => setIsInitialLoading(false), 300);
      return () => clearTimeout(timer);
    }
  }, [adminLoading, loading]);

  // ===================== HELPER FUNCTIONS =====================
  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };

  // ===================== MODAL HANDLERS =====================
  const openCreateModal = () => {
    setEditingAsset(null);
    setFormData({
      assetId: "",
      name: "",
      category: "laptop",
      location: "",
      purchaseDate: "",
      purchasePrice: "",
      warrantyExpiry: "",
      assignedTo: "",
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
      purchaseDate: asset.purchaseDate
        ? new Date(asset.purchaseDate).toISOString().split("T")[0]
        : "",
      purchasePrice: asset.purchasePrice || "",
      warrantyExpiry: asset.warrantyExpiry
        ? new Date(asset.warrantyExpiry).toISOString().split("T")[0]
        : "",
      assignedTo: asset.assignedTo?._id || "",
    });
    setShowModal(true);
  };

  const openStatusModal = (asset) => {
    setStatusModal(asset);
    setStatusForm({
      status: asset.status || '',
      remarks: asset.remarks || ''
    });
  };

  const closeStatusModal = () => {
    setStatusModal(null);
    setStatusForm({ status: '', remarks: '' });
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingAsset(null);
  };

  const openAssignModal = (asset) => {
    setAssignModal(asset);
    setSelectedEmployee("");
  };

  const closeAssignModal = () => {
    setAssignModal(null);
    setSelectedEmployee("");
  };

  // ===================== FORM SUBMISSION HANDLERS =====================
  const handleModalSubmit = async () => {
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
        if (
          formData.assignedTo &&
          formData.assignedTo !== editingAsset.assignedTo?._id
        ) {
          await AssetsApi.assignAsset(editingAsset._id, formData.assignedTo);
        }
        alert("✅ Asset updated successfully!");
      } else {
        const createRes = await AssetsApi.createAsset(payload);
        if (formData.assignedTo && createRes.data?.asset?._id) {
          await AssetsApi.assignAsset(
            createRes.data.asset._id,
            formData.assignedTo
          );
        }
        alert("✅ Asset created successfully!");
      }

      fetchAssets();
      closeModal();
    } catch (err) {
      alert(`❌ Error: ${err.message || "Something went wrong"}`);
    }
  };

  const handleAssign = async () => {
    if (!assignModal || !selectedEmployee) {
      alert("⚠️ Please select an employee");
      return;
    }

    try {
      await AssetsApi.assignAsset(assignModal._id, selectedEmployee);
      alert("✅ Asset assigned successfully!");
      fetchAssets();
      closeAssignModal();
    } catch (err) {
      alert(`❌ Error: ${err.message || "Failed to assign asset"}`);
    }
  };

  const handleStatusChange = async () => {
    if (!statusModal || !statusForm.status) {
      alert("⚠️ Please select a status");
      return;
    }

    // Check if trying to change assigned asset to non-assigned status
    if (statusModal.status === 'assigned' && statusForm.status !== 'assigned') {
      const confirmReturn = window.confirm(
        "This asset is currently assigned. Changing status will automatically return it. Do you want to continue?"
      );
      if (!confirmReturn) return;
    }

    try {
      await AssetsApi.changeAssetStatus(statusModal._id, {
        status: statusForm.status,
        remarks: statusForm.remarks
      });
      alert(`✅ Asset status updated to '${statusForm.status}'`);
      fetchAssets();
      closeStatusModal();
    } catch (err) {
      alert(`❌ Error: ${err.message || "Failed to update status"}`);
    }
  };

  const handleReturn = async (assetId) => {
    const condition = prompt(
      "Condition (excellent, good, fair, poor):",
      "good"
    );
    const remarks = prompt("Remarks (optional):");
    if (!condition) return;
    try {
      await AssetsApi.returnAsset(assetId, condition, remarks);
      alert("✅ Asset returned successfully!");
      fetchAssets();
    } catch (err) {
      alert(`❌ Error: ${err.message || "Failed to return asset"}`);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this asset?")) return;
    try {
      await AssetsApi.deleteAsset(id);
      alert("✅ Asset deleted successfully!");
      fetchAssets();
    } catch (err) {
      alert(`❌ Error: ${err.message || "Failed to delete asset"}`);
    }
  };

  // ===================== LOADING GATE =====================
  {
    isInitialLoading && (
      <div
        style={{
          position: "fixed",
          inset: 0,
          backgroundColor: "rgba(0,0,0,0.45)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 9999,
        }}
      >
        <div
          style={{
            backgroundColor: themeColors.background,
            padding: "28px 36px",
            borderRadius: "14px",
            textAlign: "center",
            boxShadow: "0 15px 40px rgba(0,0,0,0.35)",
          }}
        >
          <div
            style={{
              width: "40px",
              height: "40px",
              border: `3px solid ${themeColors.border}`,
              borderTop: `3px solid ${themeColors.primary}`,
              borderRadius: "50%",
              animation: "spin 1s linear infinite",
              margin: "0 auto 16px",
            }}
          />
          <p
            style={{
              margin: 0,
              fontWeight: 500,
              color: themeColors.textPrimary,
            }}
          >
            Loading assets dashboard…
          </p>
        </div>
      </div>
    )
  }


  if (error) {
    return (
      <div
        style={{
          height: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: themeColors.background,
          color: themeColors.error,
        }}
      >
        Error: {error}
      </div>
    );
  }

  // ===================== ASSET CARD COMPONENT =====================
  const AssetCard = ({
    asset,
    themeColors,
    statusColor,
    onView,
    onEdit,
    onDelete,
    onAssign,
    onReturn,
    onStatusChange,
  }) => {
    const cardActionBtn = (bg) => ({
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      padding: "8px 4px",
      borderRadius: "8px",
      border: "none",
      background: bg,
      color: "white",
      cursor: "pointer",
      fontSize: "14px",
      transition: "opacity 0.2s, transform 0.2s",
      '&:hover': {
        opacity: 0.9,
        transform: "translateY(-1px)",
      }
    });

    return (
      <div
        style={{
          background: themeColors.cardBg,
          borderRadius: "16px",
          padding: "20px",
          border: `1px solid ${themeColors.borderLight}`,
          boxShadow: "0 4px 10px rgba(15,23,42,0.1)",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          transition: "transform 0.15s ease, box-shadow 0.15s ease",
          animation: "slideIn 0.3s ease-out",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: "10px",
          }}
        >
          <div
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "12px",
              background: statusColor(asset.status),
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              fontWeight: 700,
              fontSize: "18px",
              flexShrink: 0,
            }}
          >
            {asset.category?.charAt(0)?.toUpperCase() || "A"}
          </div>
          <div style={{ flex: 1 }}>
            <div
              style={{
                fontWeight: 600,
                color: themeColors.textPrimary,
                marginBottom: "2px",
              }}
            >
              {asset.assetId} · {asset.name}
            </div>
            <div
              style={{
                fontSize: "13px",
                color: themeColors.textSecondary,
              }}
            >
              {asset.category}
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "8px",
            fontSize: "12px",
            color: themeColors.textMuted,
          }}
        >
          <span>📍 {asset.location || "N/A"}</span>
          {asset.assignedTo && (
            <span>
              · 👤 {asset.assignedTo.firstName} {asset.assignedTo.lastName}
            </span>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span
            style={{
              padding: "4px 10px",
              borderRadius: "999px",
              fontSize: "12px",
              fontWeight: 600,
              background: statusColor(asset.status),
              color: "white",
              textTransform: "capitalize",
              cursor: "pointer",
              transition: "opacity 0.2s",
            }}
            onClick={() => onStatusChange(asset)}
            title="Click to change status"
          >
            {asset.status?.replace("-", " ")}
          </span>
          <span
            style={{
              fontSize: "12px",
              color: themeColors.textMuted,
            }}
          >
            {asset.assignedTo ? `Assigned to ${asset.assignedTo.firstName}` : 'Available'}
          </span>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "8px",
            marginTop: "6px",
          }}
        >
          <button
            onClick={onView}
            title="View Details"
            style={cardActionBtn(themeColors.primary)}
          >
            <FiEye />
            <span style={{ fontSize: "11px", marginTop: "2px" }}>View</span>
          </button>

          <button
            onClick={() => onStatusChange(asset)}
            title="Change Status"
            style={cardActionBtn(themeColors.accent)}
          >
            <FiEdit />
            <span style={{ fontSize: "11px", marginTop: "2px" }}>Status</span>
          </button>

          {asset.status === "available" ? (
            <button
              onClick={onAssign}
              title="Assign Asset"
              style={cardActionBtn(themeColors.warning)}
            >
              <FiUserPlus />
              <span style={{ fontSize: "11px", marginTop: "2px" }}>Assign</span>
            </button>
          ) : (
            <button
              onClick={onReturn}
              title="Return Asset"
              style={cardActionBtn(themeColors.success)}
            >
              <FiCheckCircle />
              <span style={{ fontSize: "11px", marginTop: "2px" }}>Return</span>
            </button>
          )}

          <button
            onClick={onEdit}
            title="Edit Asset"
            style={cardActionBtn(themeColors.primary)}
          >
            <FiEdit />
            <span style={{ fontSize: "11px", marginTop: "2px" }}>Edit</span>
          </button>

          <button
            onClick={onDelete}
            title="Delete Asset"
            style={cardActionBtn(themeColors.error)}
          >
            <FiTrash2 />
            <span style={{ fontSize: "11px", marginTop: "2px" }}>Delete</span>
          </button>
        </div>
      </div>
    );
  };

  // ===================== INPUT STYLE =====================
  const inputStyle = (themeColors) => ({
    width: "100%",
    padding: "10px 12px",
    margin: "6px 0 14px",
    borderRadius: "8px",
    border: `1px solid ${themeColors.border}`,
    fontSize: "14px",
    background: themeColors.cardBgSecondary,
    color: themeColors.textPrimary,
    boxSizing: "border-box",
  });

  // ===================== MAIN RENDER =====================
  return (
    <div
      style={{
        display: "flex",
        height: "100vh",
        backgroundColor: themeColors.background,
      }}
    >
      {/* Sidebar */}
      <Sidebar
        isCollapsed={sidebarCollapsed}
        onToggle={handleMenuToggle}
        isDarkMode={isDarkMode}
      />

      {/* Main Area */}
      <div
        style={{
          flex: 1,
          marginLeft: sidebarWidth,
          display: "flex",
          flexDirection: "column",
          backgroundColor: themeColors.background,
          transition: "margin 0.3s ease",
        }}
      >
        {/* Navbar */}
        <Navbar
          onMenuClick={handleMenuToggle}
          isCollapsed={sidebarCollapsed}
          isDarkMode={isDarkMode}
          admin={admin}
        />

        {/* Content */}
        <main
          style={{
            flex: 1,
            overflow: "auto",
            padding: "24px",
            paddingTop: "88px",
            background: `linear-gradient(135deg, ${themeColors.background} 0%, ${isDarkMode ? "#1e293b" : "#ffffff"
              } 100%)`,
          }}
        >
          {/* Header */}
          <div style={{ marginBottom: "32px" }}>
            <div
              style={{
                background: themeColors.gradient,
                borderRadius: "16px",
                padding: "28px",
                color: "white",
                boxShadow: isDarkMode
                  ? "0 20px 25px -5px rgba(0, 0, 0, 0.3)"
                  : "0 20px 25px -5px rgba(0, 0, 0, 0.1)",
              }}
            >
              <h1
                style={{
                  fontSize: "32px",
                  fontWeight: "700",
                  margin: "0 0 8px 0",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                <FiUsers /> HR Asset Management
              </h1>
              <p style={{ fontSize: "16px", margin: 0, opacity: 0.9 }}>
                Track, assign, and manage company assets efficiently.
              </p>
            </div>
          </div>

          {/* Active Filters Display */}
          {(filters.search || filters.category || filters.status) && (
            <div
              style={{
                background: themeColors.cardBgSecondary,
                borderRadius: "12px",
                padding: "12px 16px",
                marginBottom: "16px",
                border: `1px solid ${themeColors.borderLight}`,
                fontSize: "14px",
                color: themeColors.textPrimary,
                animation: "fadeIn 0.3s ease-out",
              }}
            >
              <div style={{ fontWeight: 600, marginBottom: "4px" }}>Active Filters:</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                {filters.search && (
                  <span
                    style={{
                      background: themeColors.primary + "20",
                      color: themeColors.primary,
                      padding: "4px 10px",
                      borderRadius: "999px",
                      fontSize: "12px",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    Search: "{filters.search}"
                    <button
                      onClick={() => handleFilterChange("search", "")}
                      style={{
                        background: "none",
                        border: "none",
                        color: "inherit",
                        cursor: "pointer",
                        fontSize: "14px",
                        padding: 0,
                        marginLeft: "4px",
                      }}
                    >
                      ×
                    </button>
                  </span>
                )}
                {filters.category && (
                  <span
                    style={{
                      background: themeColors.accent + "20",
                      color: themeColors.accent,
                      padding: "4px 10px",
                      borderRadius: "999px",
                      fontSize: "12px",
                    }}
                  >
                    Category: {filters.category}
                  </span>
                )}
                {filters.status && (
                  <span
                    style={{
                      background: statusColor(filters.status) + "20",
                      color: statusColor(filters.status),
                      padding: "4px 10px",
                      borderRadius: "999px",
                      fontSize: "12px",
                    }}
                  >
                    Status: {filters.status}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Filters + Add */}
          <div
            style={{
              background: themeColors.cardBg,
              borderRadius: "16px",
              padding: "24px",
              marginBottom: "32px",
              border: `1px solid ${themeColors.borderLight}`,
              display: "flex",
              flexDirection: "column",
              gap: "20px",
              animation: "fadeIn 0.3s ease-out",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "16px",
              }}
            >
              <h2
                style={{
                  color: themeColors.textPrimary,
                  margin: 0,
                  fontSize: "22px",
                }}
              >
                All Assets ({assets.length})
              </h2>
              <button
                onClick={openCreateModal}
                style={{
                  padding: "12px 24px",
                  background: themeColors.accent,
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontWeight: "600",
                  fontSize: "14px",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <FiPlus /> Create New Asset
              </button>
            </div>

            <div
              style={{
                display: "flex",
                gap: "16px",
                flexWrap: "wrap",
              }}
            >
              {/* Search */}
              <div style={{ flex: 1, minWidth: "280px", position: "relative" }}>
                <label
                  style={{
                    display: "block",
                    color: themeColors.textSecondary,
                    fontSize: "14px",
                    marginBottom: "8px",
                  }}
                >
                  <FiSearch style={{ marginRight: 6 }} />
                  Search Assets
                </label>
                <div style={{ position: "relative" }}>
                  <FiSearch
                    style={{
                      position: "absolute",
                      left: "12px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      color: themeColors.textMuted,
                      fontSize: "18px",
                    }}
                  />
                  <input
                    value={filters.search}
                    onChange={(e) => handleFilterChange("search", e.target.value)}
                    placeholder="Search by asset name, ID..."
                    style={{
                      width: "100%",
                      padding: "10px 12px 10px 40px",
                      border: `1px solid ${themeColors.border}`,
                      borderRadius: "8px",
                      fontSize: "14px",
                      background: themeColors.cardBgSecondary,
                      color: themeColors.textPrimary,
                    }}
                  />
                  {filters.search && (
                    <button
                      onClick={() => handleFilterChange("search", "")}
                      style={{
                        position: "absolute",
                        right: "12px",
                        top: "50%",
                        transform: "translateY(-50%)",
                        background: "none",
                        border: "none",
                        color: themeColors.textMuted,
                        cursor: "pointer",
                        fontSize: "18px",
                        padding: 0,
                      }}
                    >
                      ×
                    </button>
                  )}
                </div>
                <div style={{
                  fontSize: "12px",
                  color: themeColors.textMuted,
                  marginTop: "4px",
                }}>
                  Search by asset name (e.g., "Dell Latitude") or ID (e.g., "LAP-001")
                </div>
              </div>

              {/* Category */}
              <div style={{ minWidth: "180px" }}>
                <label
                  style={{
                    display: "block",
                    color: themeColors.textSecondary,
                    fontSize: "14px",
                    marginBottom: "8px",
                  }}
                >
                  <FiFilter style={{ marginRight: 6 }} />
                  Category
                </label>
                <select
                  value={filters.category}
                  onChange={(e) =>
                    handleFilterChange("category", e.target.value)
                  }
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    border: `1px solid ${themeColors.border}`,
                    borderRadius: "8px",
                    fontSize: "14px",
                    background: themeColors.cardBgSecondary,
                    color: themeColors.textPrimary,
                  }}
                >
                  <option value="">All Categories</option>
                  {categoryOptions.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status */}
              <div style={{ minWidth: "200px" }}>
                <label
                  style={{
                    display: "block",
                    color: themeColors.textSecondary,
                    fontSize: "14px",
                    marginBottom: "8px",
                    fontWeight: 600,
                  }}
                >
                  Status Filter
                </label>
                <select
                  value={filters.status}
                  onChange={(e) => handleFilterChange("status", e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    border: `1px solid ${themeColors.border}`,
                    borderRadius: "8px",
                    fontSize: "14px",
                    background: themeColors.cardBgSecondary,
                    color: themeColors.textPrimary,
                  }}
                >
                  <option value="">All Status ({assets.length})</option>
                  {statusOptions.map((status) => {
                    const count = assets.filter(a => a.status === status).length;
                    return (
                      <option key={status} value={status}>
                        {status.replace("-", " ").replace(/\b\w/g, (l) => l.toUpperCase())}
                        ({count})
                      </option>
                    );
                  })}
                </select>
                <div
                  style={{
                    display: "flex",
                    gap: "6px",
                    marginTop: "8px",
                    flexWrap: "wrap",
                  }}
                >
                  {statusOptions.map((status) => (
                    <span
                      key={status}
                      onClick={() => handleFilterChange("status", status)}
                      style={{
                        padding: "4px 8px",
                        borderRadius: "6px",
                        fontSize: "11px",
                        background: statusColor(status),
                        color: "white",
                        cursor: "pointer",
                        opacity: filters.status === status ? 1 : 0.7,
                        transition: "opacity 0.2s",
                      }}
                    >
                      {status.charAt(0).toUpperCase()}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Clear Filters */}
            <div style={{ display: "flex", gap: "12px", marginTop: "10px" }}>
              <button
                onClick={() => {
                  setFilters({
                    category: "",
                    status: "",
                    assignedTo: "",
                    search: "",
                  });
                  setCurrentPage(1);
                }}
                style={{
                  padding: "8px 16px",
                  borderRadius: "8px",
                  border: `1px solid ${themeColors.border}`,
                  background: themeColors.cardBgSecondary,
                  color: themeColors.textPrimary,
                  cursor: "pointer",
                  fontSize: "14px",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                Clear All Filters
              </button>
            </div>
          </div>

          {/* Assets Grid */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
              gap: "24px",
            }}
          >
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  style={{
                    background: themeColors.cardBg,
                    borderRadius: "16px",
                    padding: "24px",
                    border: `1px solid ${themeColors.borderLight}`,
                    height: "200px",
                    animation: "pulse 1.5s ease-in-out infinite",
                  }}
                />
              ))
            ) : assets.length === 0 ? (
              <div
                style={{
                  gridColumn: "1 / -1",
                  textAlign: "center",
                  padding: "60px 20px",
                  color: themeColors.textMuted,
                  background: themeColors.cardBg,
                  borderRadius: "16px",
                  border: `1px dashed ${themeColors.borderLight}`,
                }}
              >
                <FiLoader
                  className="spin"
                  style={{ fontSize: "40px", marginBottom: "12px" }}
                />
                <p style={{ fontSize: "18px" }}>No assets found</p>
                <p style={{ fontSize: "14px" }}>Try adjusting filters.</p>
              </div>
            ) : (
              assets.map((asset) => (
                <AssetCard
                  key={asset._id}
                  asset={asset}
                  themeColors={themeColors}
                  statusColor={statusColor}
                  onView={() => setSelectedAsset(asset)}
                  onEdit={() => openEditModal(asset)}
                  onDelete={() => handleDelete(asset._id)}
                  onAssign={() => openAssignModal(asset)}
                  onReturn={() => handleReturn(asset._id)}
                  onStatusChange={() => openStatusModal(asset)}
                />
              ))
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                gap: "12px",
                marginTop: "30px",
                alignItems: "center",
              }}
            >
              <button
                onClick={() =>
                  setCurrentPage((p) => Math.max(1, p - 1))
                }
                disabled={currentPage === 1}
                style={{
                  padding: "8px 16px",
                  borderRadius: "8px",
                  border: `1px solid ${themeColors.border}`,
                  background: themeColors.cardBg,
                  color: themeColors.textPrimary,
                  cursor: currentPage === 1 ? "not-allowed" : "pointer",
                }}
              >
                <FiArrowLeft /> Previous
              </button>
              <span
                style={{
                  fontWeight: 500,
                  color: themeColors.textPrimary,
                }}
              >
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
                style={{
                  padding: "8px 16px",
                  borderRadius: "8px",
                  border: `1px solid ${themeColors.border}`,
                  background: themeColors.cardBg,
                  color: themeColors.textPrimary,
                  cursor:
                    currentPage === totalPages ? "not-allowed" : "pointer",
                }}
              >
                Next <FiArrowRight />
              </button>
            </div>
          )}
        </main>
      </div>

      {/* ===================== MODALS ===================== */}

      {/* Create/Edit Modal */}
      {showModal && (
        <div
          className="modal-overlay"
          onClick={closeModal}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15,23,42,0.7)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 1000,
            padding: "20px",
            backdropFilter: "blur(4px)",
            animation: "fadeIn 0.2s ease-out",
          }}
        >
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: themeColors.cardBg,
              padding: "24px",
              borderRadius: "16px",
              maxWidth: "520px",
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: isDarkMode
                ? "0 20px 60px rgba(0,0,0,0.6)"
                : "0 20px 60px rgba(15,23,42,0.25)",
              border: `1px solid ${themeColors.borderLight}`,
            }}
          >
            <h3
              style={{
                marginTop: 0,
                marginBottom: "20px",
                color: themeColors.textPrimary,
              }}
            >
              {editingAsset ? "Edit Asset" : "Create New Asset"}
            </h3>

            <label
              style={{ color: themeColors.textSecondary, fontSize: "14px" }}
            >
              Asset ID *
            </label>
            <input
              value={formData.assetId}
              onChange={(e) =>
                setFormData({ ...formData, assetId: e.target.value })
              }
              placeholder="LAP-001"
              required
              style={inputStyle(themeColors)}
            />

            <label
              style={{ color: themeColors.textSecondary, fontSize: "14px" }}
            >
              Asset Name *
            </label>
            <input
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              placeholder="Dell Latitude 5420"
              required
              style={inputStyle(themeColors)}
            />

            <label
              style={{ color: themeColors.textSecondary, fontSize: "14px" }}
            >
              Category *
            </label>
            <select
              value={formData.category}
              onChange={(e) =>
                setFormData({ ...formData, category: e.target.value })
              }
              style={inputStyle(themeColors)}
            >
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat.charAt(0).toUpperCase() + cat.slice(1)}
                </option>
              ))}
            </select>

            <label
              style={{ color: themeColors.textSecondary, fontSize: "14px" }}
            >
              Location
            </label>
            <input
              value={formData.location}
              onChange={(e) =>
                setFormData({ ...formData, location: e.target.value })
              }
              placeholder="Floor 2, Room 204"
              style={inputStyle(themeColors)}
            />

            <label
              style={{ color: themeColors.textSecondary, fontSize: "14px" }}
            >
              Purchase Date
            </label>
            <input
              type="date"
              value={formData.purchaseDate}
              onChange={(e) =>
                setFormData({ ...formData, purchaseDate: e.target.value })
              }
              style={inputStyle(themeColors)}
            />

            <label
              style={{ color: themeColors.textSecondary, fontSize: "14px" }}
            >
              Purchase Price
            </label>
            <input
              type="number"
              value={formData.purchasePrice}
              onChange={(e) =>
                setFormData({ ...formData, purchasePrice: e.target.value })
              }
              placeholder="75000"
              step="0.01"
              style={inputStyle(themeColors)}
            />

            <label
              style={{ color: themeColors.textSecondary, fontSize: "14px" }}
            >
              Warranty Expiry
            </label>
            <input
              type="date"
              value={formData.warrantyExpiry}
              onChange={(e) =>
                setFormData({ ...formData, warrantyExpiry: e.target.value })
              }
              style={inputStyle(themeColors)}
            />

            <label
              style={{ color: themeColors.textSecondary, fontSize: "14px" }}
            >
              Assign to Employee (Optional)
            </label>
            <select
              value={formData.assignedTo}
              onChange={(e) =>
                setFormData({ ...formData, assignedTo: e.target.value })
              }
              style={inputStyle(themeColors)}
            >
              <option value="">-- None (Keep Available) --</option>
              {employees.map((emp) => (
                <option key={emp._id} value={emp._id}>
                  {emp.employeeId} -{" "}
                  {emp.fullName ||
                    `${emp.firstName || ""} ${emp.lastName || ""}`}{" "}
                  ({emp.designation})
                </option>
              ))}
            </select>

            <div
              style={{
                display: "flex",
                gap: "12px",
                justifyContent: "flex-end",
                marginTop: "25px",
              }}
            >
              <button
                onClick={handleModalSubmit}
                style={{
                  padding: "10px 20px",
                  background: themeColors.primary,
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  cursor: "pointer",
                  minWidth: "100px",
                  fontWeight: 600,
                }}
              >
                {editingAsset ? "Update" : "Create"}
              </button>
              <button
                onClick={closeModal}
                style={{
                  padding: "10px 20px",
                  background: themeColors.error,
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Modal */}
      {assignModal && (
        <div
          className="modal-overlay"
          onClick={closeAssignModal}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15,23,42,0.7)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 1000,
            padding: "20px",
            backdropFilter: "blur(4px)",
            animation: "fadeIn 0.2s ease-out",
          }}
        >
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: themeColors.cardBg,
              padding: "24px",
              borderRadius: "16px",
              maxWidth: "520px",
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: isDarkMode
                ? "0 20px 60px rgba(0,0,0,0.6)"
                : "0 20px 60px rgba(15,23,42,0.25)",
              border: `1px solid ${themeColors.borderLight}`,
            }}
          >
            <h3
              style={{
                marginTop: 0,
                marginBottom: "20px",
                color: themeColors.textPrimary,
              }}
            >
              Assign Asset to Employee
            </h3>

            <div
              style={{
                padding: "15px",
                background: themeColors.cardBgSecondary,
                borderRadius: "12px",
                marginBottom: "16px",
                borderLeft: `4px solid ${themeColors.primary}`,
                color: themeColors.textPrimary,
              }}
            >
              <div style={{ fontWeight: 600, marginBottom: 4 }}>
                {assignModal.name}
              </div>
              <div style={{ fontSize: "14px", color: themeColors.textSecondary }}>
                Asset ID: {assignModal.assetId}
              </div>
            </div>

            <label
              style={{ color: themeColors.textSecondary, fontSize: "14px" }}
            >
              Select Employee *
            </label>
            <select
              value={selectedEmployee}
              onChange={(e) => setSelectedEmployee(e.target.value)}
              style={inputStyle(themeColors)}
            >
              <option value="">-- Select an employee --</option>
              {employees.map((emp) => (
                <option key={emp._id} value={emp._id}>
                  {emp.employeeId} -{" "}
                  {emp.fullName ||
                    `${emp.firstName || ""} ${emp.lastName || ""}`}{" "}
                  ({emp.designation} | {emp.department?.name || "N/A"})
                </option>
              ))}
            </select>

            {employees.length === 0 && (
              <div
                style={{
                  textAlign: "center",
                  color: themeColors.textMuted,
                  fontSize: "14px",
                  margin: "15px 0",
                }}
              >
                No employees available.
              </div>
            )}

            <div
              style={{
                display: "flex",
                gap: "12px",
                justifyContent: "flex-end",
                marginTop: "25px",
              }}
            >
              <button
                onClick={handleAssign}
                disabled={!selectedEmployee}
                style={{
                  padding: "10px 20px",
                  background: themeColors.primary,
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  cursor: selectedEmployee ? "pointer" : "not-allowed",
                  minWidth: "120px",
                }}
              >
                Assign Asset
              </button>
              <button
                onClick={closeAssignModal}
                style={{
                  padding: "10px 20px",
                  background: themeColors.error,
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Status Change Modal */}
      {statusModal && (
        <div
          className="modal-overlay"
          onClick={closeStatusModal}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15,23,42,0.7)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 1000,
            padding: "20px",
            backdropFilter: "blur(4px)",
            animation: "fadeIn 0.2s ease-out",
          }}
        >
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: themeColors.cardBg,
              padding: "24px",
              borderRadius: "16px",
              maxWidth: "520px",
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: isDarkMode
                ? "0 20px 60px rgba(0,0,0,0.6)"
                : "0 20px 60px rgba(15,23,42,0.25)",
              border: `1px solid ${themeColors.borderLight}`,
            }}
          >
            <h3
              style={{
                marginTop: 0,
                marginBottom: "20px",
                color: themeColors.textPrimary,
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <FiEdit /> Change Asset Status
            </h3>

            {/* Asset Info */}
            <div
              style={{
                padding: "16px",
                background: themeColors.cardBgSecondary,
                borderRadius: "12px",
                marginBottom: "24px",
                borderLeft: `4px solid ${themeColors.primary}`,
              }}
            >
              <div
                style={{
                  fontWeight: 600,
                  fontSize: "16px",
                  color: themeColors.textPrimary,
                  marginBottom: "4px",
                }}
              >
                {statusModal.name}
              </div>
              <div
                style={{
                  fontSize: "14px",
                  color: themeColors.textSecondary,
                  marginBottom: "4px",
                }}
              >
                ID: {statusModal.assetId} | Category: {statusModal.category}
              </div>
              <div
                style={{
                  fontSize: "13px",
                  color: themeColors.textMuted,
                }}
              >
                Current Status:{" "}
                <span
                  style={{
                    padding: "3px 8px",
                    borderRadius: "999px",
                    background: statusColor(statusModal.status),
                    color: "white",
                    marginLeft: "6px",
                    fontSize: "12px",
                    fontWeight: 600,
                  }}
                >
                  {statusModal.status.replace("-", " ")}
                </span>
              </div>
              {statusModal.assignedTo && (
                <div
                  style={{
                    fontSize: "13px",
                    color: themeColors.textMuted,
                    marginTop: "6px",
                  }}
                >
                  Currently assigned to: {statusModal.assignedTo.firstName}{" "}
                  {statusModal.assignedTo.lastName}
                </div>
              )}
            </div>

            {/* Status Selection */}
            <div style={{ marginBottom: "24px" }}>
              <label
                style={{
                  display: "block",
                  color: themeColors.textSecondary,
                  fontSize: "14px",
                  marginBottom: "8px",
                  fontWeight: 600,
                }}
              >
                Select New Status *
              </label>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, 1fr)",
                  gap: "12px",
                }}
              >
                {statusOptions.map((option) => (
                  <div
                    key={option}
                    onClick={() => setStatusForm({ ...statusForm, status: option })}
                    style={{
                      padding: "16px",
                      borderRadius: "12px",
                      border: `2px solid ${statusForm.status === option
                          ? statusColor(option)
                          : themeColors.border
                        }`,
                      background:
                        statusForm.status === option
                          ? `${statusColor(option)}20`
                          : themeColors.cardBgSecondary,
                      cursor: "pointer",
                      transition: "all 0.2s",
                      textAlign: "center",
                    }}
                  >
                    <div
                      style={{
                        fontWeight: 600,
                        color: themeColors.textPrimary,
                        marginBottom: "4px",
                        textTransform: "capitalize",
                      }}
                    >
                      {option.replace("-", " ")}
                    </div>
                    <div
                      style={{
                        fontSize: "12px",
                        color: themeColors.textMuted,
                      }}
                    >
                      {getStatusDescription(option)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Remarks */}
            <div style={{ marginBottom: "24px" }}>
              <label
                style={{
                  display: "block",
                  color: themeColors.textSecondary,
                  fontSize: "14px",
                  marginBottom: "8px",
                }}
              >
                Remarks (Optional)
              </label>
              <textarea
                value={statusForm.remarks}
                onChange={(e) =>
                  setStatusForm({ ...statusForm, remarks: e.target.value })
                }
                placeholder="Add remarks about the status change..."
                rows="3"
                style={{
                  width: "100%",
                  padding: "12px",
                  borderRadius: "8px",
                  border: `1px solid ${themeColors.border}`,
                  fontSize: "14px",
                  background: themeColors.cardBgSecondary,
                  color: themeColors.textPrimary,
                  resize: "vertical",
                }}
              />
            </div>

            {/* Status Rules Info */}
            <div
              style={{
                padding: "12px",
                background: themeColors.warning + "15",
                borderRadius: "8px",
                border: `1px solid ${themeColors.warning}40`,
                marginBottom: "20px",
                fontSize: "12px",
                color: themeColors.textSecondary,
              }}
            >
              <div style={{ fontWeight: 600, color: themeColors.warning, marginBottom: "4px" }}>
                Status Change Rules:
              </div>
              <ul style={{ margin: 0, paddingLeft: "20px" }}>
                <li>Assets cannot be edited when status is "assigned"</li>
                <li>Changing from "assigned" to any other status will automatically return the asset</li>
                <li>"Retired" assets cannot be reassigned</li>
              </ul>
            </div>

            {/* Action Buttons */}
            <div
              style={{
                display: "flex",
                gap: "12px",
                justifyContent: "flex-end",
              }}
            >
              <button
                onClick={handleStatusChange}
                disabled={!statusForm.status || statusForm.status === statusModal.status}
                style={{
                  padding: "10px 24px",
                  background:
                    !statusForm.status || statusForm.status === statusModal.status
                      ? themeColors.border
                      : themeColors.primary,
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  cursor:
                    !statusForm.status || statusForm.status === statusModal.status
                      ? "not-allowed"
                      : "pointer",
                  fontWeight: 600,
                  minWidth: "120px",
                }}
              >
                Update Status
              </button>
              <button
                onClick={closeStatusModal}
                style={{
                  padding: "10px 20px",
                  background: themeColors.cardBgSecondary,
                  color: themeColors.textPrimary,
                  border: `1px solid ${themeColors.border}`,
                  borderRadius: "8px",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {selectedAsset && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedAsset(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15,23,42,0.7)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 1000,
            padding: "20px",
            backdropFilter: "blur(4px)",
            animation: "fadeIn 0.2s ease-out",
          }}
        >
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: themeColors.cardBg,
              padding: "24px",
              borderRadius: "16px",
              maxWidth: "720px",
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: isDarkMode
                ? "0 20px 60px rgba(0,0,0,0.6)"
                : "0 20px 60px rgba(15,23,42,0.25)",
              border: `1px solid ${themeColors.borderLight}`,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px",
              }}
            >
              <h3
                style={{
                  margin: 0,
                  color: themeColors.textPrimary,
                }}
              >
                Asset Details - {selectedAsset.assetId}
              </h3>
              <button
                onClick={() => setSelectedAsset(null)}
                style={{
                  padding: "8px 16px",
                  background: themeColors.cardBgSecondary,
                  color: themeColors.textPrimary,
                  borderRadius: "8px",
                  border: `1px solid ${themeColors.border}`,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <FiArrowLeft /> Close
              </button>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
                gap: "20px",
                marginBottom: "20px",
              }}
            >
              <div>
                <h4
                  style={{
                    marginBottom: "10px",
                    color: themeColors.textPrimary,
                  }}
                >
                  Basic Info
                </h4>
                <p style={{ color: themeColors.textSecondary }}>
                  <strong>Name:</strong> {selectedAsset.name}
                </p>
                <p style={{ color: themeColors.textSecondary }}>
                  <strong>Category:</strong> {selectedAsset.category}
                </p>
                <p style={{ color: themeColors.textSecondary }}>
                  <strong>Location:</strong>{" "}
                  {selectedAsset.location || "N/A"}
                </p>
                <p style={{ color: themeColors.textSecondary }}>
                  <strong>Status:</strong>{" "}
                  <span
                    style={{
                      padding: "4px 10px",
                      borderRadius: "999px",
                      background: statusColor(selectedAsset.status),
                      color: "white",
                      textTransform: "capitalize",
                      marginLeft: "6px",
                      fontSize: "13px",
                    }}
                  >
                    {selectedAsset.status?.replace("-", " ")}
                  </span>
                </p>
              </div>

              <div>
                <h4
                  style={{
                    marginBottom: "10px",
                    color: themeColors.textPrimary,
                  }}
                >
                  Assignment Info
                </h4>
                <p style={{ color: themeColors.textSecondary }}>
                  <strong>Assigned To:</strong>{" "}
                  {selectedAsset.assignedTo
                    ? `${selectedAsset.assignedTo.firstName} ${selectedAsset.assignedTo.lastName}`
                    : "Available"}
                </p>
                <p style={{ color: themeColors.textSecondary }}>
                  <strong>Assigned Date:</strong>{" "}
                  {selectedAsset.assignedDate
                    ? new Date(
                      selectedAsset.assignedDate
                    ).toLocaleDateString("en-IN")
                    : "N/A"}
                </p>
                {selectedAsset.condition && (
                  <p style={{ color: themeColors.textSecondary }}>
                    <strong>Condition:</strong> {selectedAsset.condition}
                  </p>
                )}
              </div>
            </div>

            {selectedAsset.purchaseDate && (
              <div
                style={{
                  marginTop: "10px",
                  paddingTop: "16px",
                  borderTop: `1px solid ${themeColors.borderLight}`,
                }}
              >
                <h4
                  style={{
                    marginBottom: "10px",
                    color: themeColors.textPrimary,
                  }}
                >
                  Purchase Info
                </h4>
                <p style={{ color: themeColors.textSecondary }}>
                  <strong>Purchase Date:</strong>{" "}
                  {new Date(
                    selectedAsset.purchaseDate
                  ).toLocaleDateString("en-IN")}
                </p>
                {selectedAsset.purchasePrice && (
                  <p style={{ color: themeColors.textSecondary }}>
                    <strong>Purchase Price:</strong> ₹
                    {selectedAsset.purchasePrice}
                  </p>
                )}
                {selectedAsset.warrantyExpiry && (
                  <p style={{ color: themeColors.textSecondary }}>
                    <strong>Warranty Expiry:</strong>{" "}
                    {new Date(
                      selectedAsset.warrantyExpiry
                    ).toLocaleDateString("en-IN")}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Global animations */}
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulse {
          0%,100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideIn {
          from { transform: translateX(-20px); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        .spin {
          animation: spin 1s linear infinite;
        }
      `}</style>
    </div>
  );
};

export default HRAssetsDashboard;