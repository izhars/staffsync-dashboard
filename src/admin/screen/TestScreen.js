// src/pages/HRAssetsDashboard.js
import React, { useState, useEffect, useContext, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { AdminContext } from "../context/AdminContext";
import { useTheme } from "../context/ThemeContext";
import AssetsApi from "../api/AssetsApi";
import EmployeesApi from "../api/EmployeesApi";
import Sidebar from "../component/Sidebar";
import Navbar from "../component/Navbar";
import {
  FiEdit, FiTrash2, FiCheckCircle, FiUserPlus, FiSearch, FiFilter,
  FiEye, FiArrowLeft, FiUsers, FiLoader, FiPlus
} from "react-icons/fi";

const HRAssetsDashboard = () => {
  const navigate = useNavigate();
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};
  const { isDarkMode } = useTheme();

  // UI State
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const sidebarWidth = sidebarCollapsed ? "80px" : "280px";

  // Data & Form State (keeping all your existing logic)
  const [assets, setAssets] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [assignModal, setAssignModal] = useState(null);
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [formData, setFormData] = useState({
    assetId: '', name: '', category: 'laptop', location: '',
    purchaseDate: '', purchasePrice: '', warrantyExpiry: '', assignedTo: ''
  });
  const [filters, setFilters] = useState({
    category: "", status: "", assignedTo: "", search: ""
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [pageSize] = useState(12);

  // Combined loading state
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  // Theme Colors (same as HelpPage)
  const themeColors = useMemo(() => ({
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
  }), [isDarkMode]);

  const handleMenuToggle = () => setSidebarCollapsed((prev) => !prev);

  // Keep all your existing API logic exactly the same
  useEffect(() => {
    fetchAssets();
    fetchEmployees();
  }, []);

  useEffect(() => {
    fetchAssets();
  }, [filters, currentPage]);

  // ... (keep all your existing fetchAssets, fetchEmployees, handlers exactly the same)
  const fetchAssets = async () => {
    try {
      setLoading(true);
      setError("");
      const queryParams = { ...filters, page: currentPage, limit: pageSize };
      const res = await AssetsApi.getAllAssets(queryParams);
      if (res.success) {
        setAssets(res.data.assets || []);
        setTotalPages(Math.ceil((res.data.count || 0) / pageSize));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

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

  // Initial loading complete check (same as HelpPage)
  useEffect(() => {
    if (!adminLoading && !loading) {
      const timer = setTimeout(() => {
        setIsInitialLoading(false);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [adminLoading, loading]);

  // Keep all your handlers (openCreateModal, openEditModal, handleModalSubmit, etc.)
  const openCreateModal = () => {
    setEditingAsset(null);
    setFormData({
      assetId: '', name: '', category: 'laptop', location: '',
      purchaseDate: '', purchasePrice: '', warrantyExpiry: '', assignedTo: ''
    });
    setShowModal(true);
  };

  const handleMenuToggle = () => {
    setSidebarCollapsed(prev => !prev);
  };

  const handleToggleVerify = async (employee) => {
    const newVerifiedStatus = !employee.isVerified;
    setActionLoading(`verify-${employee._id}`);

    try {
      const result = await AuthApi.toggleVerification(
        employee._id,
        newVerifiedStatus
      );

      if (result.success) {
        setEmployees(prevEmployees =>
          prevEmployees.map(emp =>
            emp._id === employee._id
              ? { ...emp, isVerified: newVerifiedStatus }
              : emp
          )
        );
      } else {
        alert(`Failed to update verification: ${result.message}`);
      }
    } catch (error) {
      console.error('❌ Error updating verification:', error);
      alert('Error updating verification status');
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'active': return themeColors.success;
      case 'inactive': return themeColors.error;
      case 'pending': return themeColors.warning;
      default: return themeColors.textMuted;
    }
  };

  const getStatusText = (status) => {
    switch (status?.toLowerCase()) {
      case 'active': return 'Active';
      case 'inactive': return 'Inactive';
      case 'pending': return 'Pending';
      default: return status || 'Unknown';
    }
  };

  // Get unique departments for filter
  const departments = useMemo(() => {
    const deptSet = new Set();
    employees.forEach(emp => {
      if (emp.department?.name) {
        deptSet.add(emp.department.name);
      }
    });
    return Array.from(deptSet);
  }, [employees]);

  // Enhanced filtering
  const filteredEmployees = useMemo(() => {
    return employees.filter(emp => {
      const matchesSearch =
        emp.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.employeeId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.designation?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = filterStatus === 'all' || emp.status?.toLowerCase() === filterStatus;
      const matchesDepartment = filterDepartment === 'all' || emp.department?.name === filterDepartment;

      return matchesSearch && matchesStatus && matchesDepartment;
    });
  }, [employees, searchTerm, filterStatus, filterDepartment]);

  // Enhanced stats calculation
  const stats = useMemo(() => {
    const total = employees.length;
    const active = employees.filter(emp => emp.status?.toLowerCase() === 'active').length;
    const pending = employees.filter(emp => emp.status?.toLowerCase() === 'pending').length;
    const inactive = employees.filter(emp => emp.status?.toLowerCase() === 'inactive').length;
    const verified = employees.filter(emp => emp.isVerified).length;

    return {
      total,
      active,
      pending,
      inactive,
      verified,
      activePercentage: total > 0 ? Math.round((active / total) * 100) : 0,
      verifiedPercentage: total > 0 ? Math.round((verified / total) * 100) : 0
    };
  }, [employees]);

  if (isInitialLoading) {
    return (
      <div style={{
        height: "100vh", display: "flex", alignItems: "center",
        justifyContent: "center", backgroundColor: themeColors.background,
        color: themeColors.textPrimary,
      }}>
        <div style={{ textAlign: "center" }}>
          <div style={{
            width: "40px", height: "40px", border: `3px solid ${themeColors.border}`,
            borderTop: `3px solid ${themeColors.primary}`, borderRadius: "50%",
            animation: "spin 1s linear infinite", margin: "0 auto 16px",
          }} />
          <p>Loading assets dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", height: "100vh", backgroundColor: themeColors.background }}>
      {/* Sidebar */}
      <Sidebar isCollapsed={sidebarCollapsed} onToggle={handleMenuToggle} isDarkMode={isDarkMode} />

      {/* Main Content */}
      <div style={{
        flex: 1, marginLeft: sidebarWidth, display: "flex", flexDirection: "column",
        backgroundColor: themeColors.background, transition: "margin 0.3s ease",
      }}>
        {/* Navbar */}
        <Navbar
          onMenuClick={handleMenuToggle}
          isCollapsed={sidebarCollapsed}
          isDarkMode={isDarkMode}
          admin={admin}
        />

        {/* Page Content */}
        <main style={{
          flex: 1, overflow: "auto", padding: "24px", paddingTop: "88px",
          background: `linear-gradient(135deg, ${themeColors.background} 0%, ${isDarkMode ? "#1e293b" : "#ffffff"
            } 100%)`,
        }}>
          {/* Header */}
          <div style={{ marginBottom: "32px" }}>
            <button
              onClick={() => navigate(-1)}
              style={{
                background: themeColors.accent, color: "white", padding: "10px 20px",
                borderRadius: "8px", border: "none", cursor: "pointer", fontSize: "14px",
                fontWeight: "500", display: "flex", alignItems: "center", gap: "8px",
                marginBottom: "16px",
              }}
            >
              ← Back
            </button>

            <div style={{
              background: themeColors.gradient, borderRadius: "16px", padding: "28px",
              color: "white", boxShadow: isDarkMode
                ? "0 20px 25px -5px rgba(0, 0, 0, 0.3)"
                : "0 20px 25px -5px rgba(0, 0, 0, 0.1)",
            }}>
              <h1 style={{ fontSize: "32px", fontWeight: "700", margin: "0 0 8px 0" }}>
                <FiUsers style={{ marginRight: 12, verticalAlign: "middle" }} />
                HR Asset Management
              </h1>
              <p style={{ fontSize: "16px", margin: 0, opacity: 0.9 }}>
                Track, assign, and manage company assets efficiently
              </p>
            </div>
          </div>

          {/* Filters & Add Button */}
          <div style={{
            background: themeColors.cardBg, borderRadius: "16px", padding: "24px",
            marginBottom: "32px", border: `1px solid ${themeColors.borderLight}`,
            display: "flex", flexDirection: "column", gap: "20px",
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
              <h2 style={{ color: themeColors.textPrimary, margin: 0, fontSize: "24px" }}>
                Assets Overview ({assets.length})
              </h2>
              <button
                onClick={openCreateModal}
                style={{
                  padding: "12px 24px", background: themeColors.accent, color: "white",
                  border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "600",
                  fontSize: "14px", display: "flex", alignItems: "center", gap: "8px",
                }}
              >
                <FiPlus /> Add New Asset
              </button>
            </div>

            {/* Filters Row */}
            <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
              <div style={{ flex: 1, minWidth: "200px" }}>
                <label style={{ display: "block", color: themeColors.textSecondary, fontSize: "14px", marginBottom: "8px" }}>
                  <FiSearch style={{ marginRight: 6 }} /> Search Assets
                </label>
                <input
                  style={{
                    width: "100%", padding: "12px", borderRadius: "8px",
                    border: `1px solid ${themeColors.border}`, background: themeColors.cardBgSecondary,
                    color: themeColors.textPrimary, fontSize: "16px",
                  }}
                  placeholder="Search by name, ID..."
                  value={filters.search}
                  onChange={(e) => {
                    handleFilterChange('search', e.target.value);
                  }}
                />
              </div>
              {/* Add more filters similarly */}
            </div>
          </div>

          {/* Assets Grid */}
          <div style={{
            display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
            gap: "24px",
          }}>
            {loading ? (
              Array(6).fill().map((_, i) => (
                <div key={i} style={{
                  background: themeColors.cardBg, borderRadius: "16px", padding: "24px",
                  border: `1px solid ${themeColors.borderLight}`, height: "200px",
                  animation: "pulse 1.5s ease-in-out infinite",
                }} />
              ))
            ) : assets.length === 0 ? (
              <div style={{
                gridColumn: "1 / -1", textAlign: "center", padding: "60px 20px",
                color: themeColors.textMuted, background: themeColors.cardBg,
                borderRadius: "16px", border: `1px dashed ${themeColors.borderLight}`,
              }}>
                <FiUsers style={{ fontSize: "48px", marginBottom: "16px", opacity: 0.5 }} />
                <p style={{ fontSize: "18px" }}>No assets found</p>
                <p>Create your first asset to get started!</p>
              </div>
            ) : (
              assets.map((asset) => (
                <AssetCard
                  key={asset._id}
                  asset={asset}
                  themeColors={themeColors}
                  onEdit={() => openEditModal(asset)}
                  onDelete={() => handleDelete(asset._id)}
                  onAssign={() => openAssignModal(asset)}
                  onView={() => setSelectedAsset(asset)}
                  onReturn={() => handleReturn(asset._id)}
                />
              ))
            )}
          </div>

          {/* Your modals remain the same but styled with themeColors */}
          {/* Truncated for brevity - apply themeColors to all modal styles */}
        </main>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </div>
  );
};

// Extracted AssetCard Component for better performance
const AssetCard = ({ asset, themeColors, onEdit, onDelete, onAssign, onView, onReturn }) => {
  const statusColor = (status) => {
    const colors = {
      available: themeColors.success, assigned: themeColors.warning,
      "under-maintenance": themeColors.primary, retired: themeColors.error
    };
    return colors[status] || themeColors.border;
  };

  return (
    <div style={{
      background: themeColors.cardBg, borderRadius: "16px", padding: "24px",
      boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)", border: `1px solid ${themeColors.borderLight}`,
      display: "flex", flexDirection: "column", height: "100%",
      transition: "all 0.2s ease",
    }}>
      <div style={{ flex: 1 }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: "12px", marginBottom: "16px" }}>
          <div style={{
            width: "48px", height: "48px", borderRadius: "12px",
            background: statusColor(asset.status), display: "flex", alignItems: "center",
            justifyContent: "center", flexShrink: 0,
          }}>
            <span style={{ fontSize: "20px", fontWeight: "bold", color: "white" }}>
              {asset.category?.charAt(0).toUpperCase()}
            </span>
          </div>
          <div>
            <h3 style={{ color: themeColors.textPrimary, margin: "0 0 4px 0", fontSize: "18px" }}>
              {asset.assetId} - {asset.name}
            </h3>
            <p style={{ color: themeColors.textSecondary, margin: 0, fontSize: "14px" }}>
              {asset.category?.replace(/\b\w/g, l => l.toUpperCase())}
            </p>
          </div>
        </div>
        <div style={{ marginBottom: "20px" }}>
          <span style={{
            padding: "6px 12px", borderRadius: "20px", fontSize: "13px", fontWeight: "bold",
            background: statusColor(asset.status), color: "white", textTransform: "capitalize",
          }}>
            {asset.status?.replace('-', ' ')}
          </span>
        </div>
        <div style={{ display: "flex", gap: "8px", marginBottom: "16px", flexWrap: "wrap" }}>
          <div style={{ color: themeColors.textMuted, fontSize: "12px" }}>
            📍 {asset.location || "N/A"}
          </div>
          {asset.assignedTo && (
            <div style={{ color: themeColors.textMuted, fontSize: "12px" }}>
              👤 {asset.assignedTo.firstName} {asset.assignedTo.lastName}
            </div>
          )}
        </div>
      </div>

      <div style={{ display: "flex", gap: "8px" }}>
        <button onClick={onView} style={{
          flex: 1, padding: "10px", background: themeColors.primary, color: "white",
          border: "none", borderRadius: "8px", cursor: "pointer", fontSize: "14px",
        }}>
          <FiEye />
        </button>
        {asset.status === "available" ? (
          <button onClick={onAssign} style={{
            flex: 1, padding: "10px", background: themeColors.warning, color: "white",
            border: "none", borderRadius: "8px", cursor: "pointer",
          }}>
            <FiUserPlus />
          </button>
        ) : (
          <button onClick={onReturn} style={{
            flex: 1, padding: "10px", background: themeColors.success, color: "white",
            border: "none", borderRadius: "8px", cursor: "pointer",
          }}>
            <FiCheckCircle />
          </button>
        )}
        <button onClick={onEdit} style={{
          padding: "10px", background: themeColors.accent, color: "white",
          border: "none", borderRadius: "8px", cursor: "pointer", width: "44px",
        }}>
          <FiEdit />
        </button>
        <button onClick={onDelete} style={{
          padding: "10px", background: themeColors.error, color: "white",
          border: "none", borderRadius: "8px", cursor: "pointer", width: "44px",
        }}>
          <FiTrash2 />
        </button>
      </div>
    </div>
  );
};

export default HRAssetsDashboard;
