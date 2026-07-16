import React, { useEffect, useState, useContext, useCallback } from "react";
import { AdminContext } from '../context/AdminContext';
import Sidebar from '../component/Sidebar';
import Navbar from '../component/Navbar';
import TokensApi from "../api/TokensApi";
import { useTheme } from '../context/ThemeContext';
import {
  RefreshCw,
  Copy,
  Check,
  AlertCircle,
  Filter,
  Search,
  ChevronRight,
  Clock,
  User,
  Mail,
  Shield,
  Calendar,
  Briefcase,
  Key,
  Trash2,
  Eye
} from 'lucide-react';

const TokensDashboard = () => {
  const [tokens, setTokens] = useState([]);
  const [filteredTokens, setFilteredTokens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState("all");
  const [copiedTokenId, setCopiedTokenId] = useState(null);
  const [sortBy, setSortBy] = useState("newest");
  const [showToken, setShowToken] = useState({});

  // Sidebar collapse state
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Theme and Admin context
  const { isDarkMode } = useTheme();
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};

  const fetchTokens = useCallback(async () => {
    console.log("Fetching tokens...");
    try {
      const result = await TokensApi.getAllTokens();
      console.log("API result:", result);

      if (result.success) {
        console.log("Tokens fetched successfully:", result.data);
        setTokens(result.data);
        setFilteredTokens(result.data);
      } else {
        console.warn("Failed to fetch tokens:", result.message);
        setError(result.message);
      }
    } catch (err) {
      console.error("Error while fetching tokens:", err);
      setError(err.message || "Unknown error");
    } finally {
      setLoading(false);
      setRefreshing(false);
      console.log("Loading finished");
    }
  }, []);

  useEffect(() => {
    fetchTokens();
  }, [fetchTokens]);

  useEffect(() => {
    let result = [...tokens];

    // Apply search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(token =>
        token.user.fullName.toLowerCase().includes(term) ||
        token.user.email.toLowerCase().includes(term) ||
        token.token.toLowerCase().includes(term) ||
        token.role.toLowerCase().includes(term) || // Use token.role from top level
        token.user.role.toLowerCase().includes(term)
      );
    }

    // Apply role filter - check both token.role and token.user.role
    if (filterRole !== "all") {
      result = result.filter(token =>
        token.role === filterRole ||
        token.user.role === filterRole
      );
    }

    // Apply sorting
    result.sort((a, b) => {
      switch (sortBy) {
        case "newest":
          return new Date(b.createdAt || b.issuedAt) - new Date(a.createdAt || a.issuedAt);
        case "oldest":
          return new Date(a.createdAt || a.issuedAt) - new Date(b.createdAt || b.issuedAt);
        case "expiringSoon":
          return new Date(a.expiresAt) - new Date(b.expiresAt);
        default:
          return 0;
      }
    });

    setFilteredTokens(result);
  }, [tokens, searchTerm, filterRole, sortBy]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError(null);
    await fetchTokens();
  };

  const handleCopyToken = async (token, tokenId) => {
    try {
      await navigator.clipboard.writeText(token);
      setCopiedTokenId(tokenId);
      setTimeout(() => setCopiedTokenId(null), 2000);
    } catch (err) {
      console.error("Failed to copy token:", err);
    }
  };

  const handleToggleTokenVisibility = (tokenId) => {
    setShowToken(prev => ({
      ...prev,
      [tokenId]: !prev[tokenId]
    }));
  };

  const handleDeleteToken = async (tokenId) => {
    if (!tokenId) return;

    if (window.confirm("Are you sure you want to revoke this token? This action cannot be undone.")) {
      try {
        // ✅ Call the API to delete token
        const result = await TokensApi.deleteToken(tokenId);

        if (result.success) {
          // ✅ Update the UI after successful deletion
          const updatedTokens = tokens.filter(token => token._id !== tokenId);
          setTokens(updatedTokens);
          alert("Token deleted successfully");
        } else {
          console.error("Delete API failed:", result.message);
          alert(result.message || "Failed to delete token");
        }
      } catch (err) {
        console.error("Failed to delete token:", err);
        alert("Failed to delete token");
      }
    }
  };


  const handleMenuToggle = () => {
    setSidebarCollapsed(prev => !prev);
  };

  const getRoleColor = (role) => {
    const colors = {
      admin: isDarkMode ? "#3b82f6" : "#2563eb",
      user: isDarkMode ? "#10b981" : "#16a34a",
      employee: isDarkMode ? "#10b981" : "#16a34a",
      hr: isDarkMode ? "#8b5cf6" : "#7c3aed",
      manager: isDarkMode ? "#f59e0b" : "#d97706",
      moderator: isDarkMode ? "#f59e0b" : "#d97706",
      superadmin: isDarkMode ? "#ef4444" : "#dc2626",
    };
    return colors[role.toLowerCase()] || (isDarkMode ? "#64748b" : "#94a3b8");
  };

  const getRoleIcon = (role) => {
    const icons = {
      admin: <Shield size={14} />,
      employee: <User size={14} />,
      hr: <Briefcase size={14} />,
      manager: <Briefcase size={14} />,
      user: <User size={14} />,
    };
    return icons[role.toLowerCase()] || <User size={14} />;
  };

  const getExpiryStatus = (expiresAt) => {
    const now = new Date();
    const expiryDate = new Date(expiresAt);
    const diffDays = Math.ceil((expiryDate - now) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return { status: "expired", color: "#ef4444", label: "Expired" };
    if (diffDays <= 7) return { status: "expiring", color: "#f59e0b", label: "Expiring Soon" };
    return { status: "valid", color: "#10b981", label: "Valid" };
  };

  // Get unique roles from tokens
  const getUniqueRoles = () => {
    const rolesSet = new Set();
    tokens.forEach(token => {
      rolesSet.add(token.role); // Use token.role from top level
      rolesSet.add(token.user.role); // Also include user.role for completeness
    });
    return Array.from(rolesSet).sort();
  };

  // Theme colors
  const themeColors = {
    background: isDarkMode ? "#0f172a" : "#f8fafc",
    cardBg: isDarkMode ? "#1e293b" : "#ffffff",
    cardHoverBg: isDarkMode ? "#334155" : "#f1f5f9",
    textPrimary: isDarkMode ? "#f1f5f9" : "#0f172a",
    textSecondary: isDarkMode ? "#94a3b8" : "#64748b",
    border: isDarkMode ? "#334155" : "#e2e8f0",
    accent: isDarkMode ? "#3b82f6" : "#2563eb",
    success: isDarkMode ? "#10b981" : "#16a34a",
    warning: isDarkMode ? "#f59e0b" : "#d97706",
    danger: isDarkMode ? "#ef4444" : "#dc2626",
    mutedBg: isDarkMode ? "#334155" : "#f1f5f9",
    inputBg: isDarkMode ? "#1e293b" : "#ffffff",
  };

  const sidebarWidth = sidebarCollapsed ? "80px" : "280px";

  // Calculate statistics
  const stats = {
    total: tokens.length,
    valid: tokens.filter(t => getExpiryStatus(t.expiresAt).status === "valid").length,
    expiring: tokens.filter(t => getExpiryStatus(t.expiresAt).status === "expiring").length,
    expired: tokens.filter(t => getExpiryStatus(t.expiresAt).status === "expired").length,
    byRole: tokens.reduce((acc, token) => {
      const role = token.role || token.user.role;
      acc[role] = (acc[role] || 0) + 1;
      return acc;
    }, {})
  };

  // Loading states
  if (adminLoading) {
    return (
      <div style={{
        padding: '50px',
        textAlign: 'center',
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: themeColors.background
      }}>
        <div style={{ fontSize: '18px', color: themeColors.textSecondary }}>
          Loading admin data...
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div style={{
        padding: '50px',
        textAlign: 'center',
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: themeColors.background,
        gap: '16px'
      }}>
        <RefreshCw
          size={32}
          color={themeColors.accent}
          className="spin-animation"
        />
        <div style={{ fontSize: '18px', color: themeColors.textSecondary }}>
          Loading tokens...
        </div>
      </div>
    );
  }

  return (
    <div style={{
      display: "flex",
      height: "100vh",
      backgroundColor: themeColors.background,
      overflow: "hidden"
    }}>
      <Sidebar
        isCollapsed={sidebarCollapsed}
        onToggle={handleMenuToggle}
        isDarkMode={isDarkMode}
      />

      <div style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        marginLeft: sidebarWidth,
        backgroundColor: themeColors.background,
        transition: 'margin-left 0.3s ease',
        overflow: "hidden"
      }}>
        <Navbar
          onMenuClick={handleMenuToggle}
          isCollapsed={sidebarCollapsed}
          isDarkMode={isDarkMode}
          admin={admin}
        />

        <main style={{
          flex: 1,
          overflow: 'auto',
          padding: '24px',
          paddingTop: '94px',
          transition: 'all 0.3s ease'
        }}>
          {/* Page Header with Stats and Actions */}
          <div style={{
            background: themeColors.cardBg,
            padding: '24px',
            borderRadius: '12px',
            border: `1px solid ${themeColors.border}`,
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
            marginBottom: '24px'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '20px',
              flexWrap: 'wrap',
              gap: '16px'
            }}>
              <div>
                <h1 style={{
                  fontSize: '28px',
                  fontWeight: '700',
                  color: themeColors.textPrimary,
                  margin: '0 0 8px 0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px'
                }}>
                  <Key size={28} />
                  Tokens Dashboard
                </h1>
                <p style={{
                  color: themeColors.textSecondary,
                  margin: 0,
                  fontSize: '14px'
                }}>
                  Manage authentication tokens and access control
                </p>
              </div>

              <div style={{
                display: 'flex',
                gap: '12px',
                alignItems: 'center'
              }}>
                <button
                  onClick={handleRefresh}
                  disabled={refreshing}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '10px 16px',
                    backgroundColor: themeColors.accent,
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: '600',
                    fontSize: '14px',
                    transition: 'all 0.2s ease',
                    opacity: refreshing ? 0.7 : 1
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
                  onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
                >
                  <RefreshCw
                    size={18}
                    className={refreshing ? "spin-animation" : ""}
                  />
                  {refreshing ? 'Refreshing...' : 'Refresh'}
                </button>
              </div>
            </div>

            {/* Stats Cards */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '16px',
              marginBottom: '20px'
            }}>
              <div style={{
                background: themeColors.mutedBg,
                padding: '16px',
                borderRadius: '8px',
                borderLeft: `4px solid ${themeColors.accent}`
              }}>
                <div style={{
                  fontSize: '12px',
                  color: themeColors.textSecondary,
                  marginBottom: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}>
                  <Shield size={14} />
                  Total Tokens
                </div>
                <div style={{
                  fontSize: '24px',
                  fontWeight: '700',
                  color: themeColors.textPrimary
                }}>
                  {stats.total}
                </div>
              </div>

              <div style={{
                background: themeColors.mutedBg,
                padding: '16px',
                borderRadius: '8px',
                borderLeft: `4px solid ${themeColors.success}`
              }}>
                <div style={{
                  fontSize: '12px',
                  color: themeColors.textSecondary,
                  marginBottom: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}>
                  <Check size={14} />
                  Valid Tokens
                </div>
                <div style={{
                  fontSize: '24px',
                  fontWeight: '700',
                  color: themeColors.textPrimary
                }}>
                  {stats.valid}
                </div>
              </div>

              <div style={{
                background: themeColors.mutedBg,
                padding: '16px',
                borderRadius: '8px',
                borderLeft: `4px solid ${themeColors.warning}`
              }}>
                <div style={{
                  fontSize: '12px',
                  color: themeColors.textSecondary,
                  marginBottom: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}>
                  <Clock size={14} />
                  Expiring Soon
                </div>
                <div style={{
                  fontSize: '24px',
                  fontWeight: '700',
                  color: themeColors.textPrimary
                }}>
                  {stats.expiring}
                </div>
              </div>

              <div style={{
                background: themeColors.mutedBg,
                padding: '16px',
                borderRadius: '8px',
                borderLeft: `4px solid ${themeColors.danger}`
              }}>
                <div style={{
                  fontSize: '12px',
                  color: themeColors.textSecondary,
                  marginBottom: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}>
                  <AlertCircle size={14} />
                  Expired Tokens
                </div>
                <div style={{
                  fontSize: '24px',
                  fontWeight: '700',
                  color: themeColors.textPrimary
                }}>
                  {stats.expired}
                </div>
              </div>
            </div>

            {/* Filters and Search */}
            <div style={{
              display: 'flex',
              gap: '16px',
              flexWrap: 'wrap',
              alignItems: 'center'
            }}>
              <div style={{
                flex: 1,
                minWidth: '250px',
                position: 'relative'
              }}>
                <Search
                  size={18}
                  color={themeColors.textSecondary}
                  style={{
                    position: 'absolute',
                    left: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)'
                  }}
                />
                <input
                  type="text"
                  placeholder="Search by name, email, token, or role..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 12px 12px 40px',
                    backgroundColor: themeColors.inputBg,
                    border: `1px solid ${themeColors.border}`,
                    borderRadius: '8px',
                    color: themeColors.textPrimary,
                    fontSize: '14px',
                    outline: 'none',
                    transition: 'border-color 0.2s ease'
                  }}
                  onFocus={(e) => e.target.style.borderColor = themeColors.accent}
                  onBlur={(e) => e.target.style.borderColor = themeColors.border}
                />
              </div>

              <div style={{
                display: 'flex',
                gap: '8px',
                alignItems: 'center'
              }}>
                <Filter size={18} color={themeColors.textSecondary} />
                <select
                  value={filterRole}
                  onChange={(e) => setFilterRole(e.target.value)}
                  style={{
                    padding: '10px 12px',
                    backgroundColor: themeColors.inputBg,
                    border: `1px solid ${themeColors.border}`,
                    borderRadius: '8px',
                    color: themeColors.textPrimary,
                    fontSize: '14px',
                    outline: 'none',
                    cursor: 'pointer',
                    minWidth: '150px'
                  }}
                >
                  <option value="all">All Roles</option>
                  {getUniqueRoles().map(role => (
                    <option key={role} value={role}>
                      {role.charAt(0).toUpperCase() + role.slice(1)} ({stats.byRole[role] || 0})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{
                display: 'flex',
                gap: '8px',
                alignItems: 'center'
              }}>
                <Calendar size={18} color={themeColors.textSecondary} />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  style={{
                    padding: '10px 12px',
                    backgroundColor: themeColors.inputBg,
                    border: `1px solid ${themeColors.border}`,
                    borderRadius: '8px',
                    color: themeColors.textPrimary,
                    fontSize: '14px',
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="expiringSoon">Expiring Soon</option>
                </select>
              </div>
            </div>
          </div>

          {/* Error Display */}
          {error && (
            <div style={{
              background: '#fee2e2',
              border: '1px solid #fecaca',
              color: '#dc2626',
              padding: '16px',
              borderRadius: '8px',
              marginBottom: '24px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px'
            }}>
              <AlertCircle size={20} />
              <div>
                <strong>Error loading tokens:</strong> {error}
                <button
                  onClick={handleRefresh}
                  style={{
                    marginLeft: '12px',
                    padding: '4px 12px',
                    background: 'transparent',
                    border: '1px solid #dc2626',
                    borderRadius: '4px',
                    color: '#dc2626',
                    cursor: 'pointer',
                    fontSize: '12px'
                  }}
                >
                  Retry
                </button>
              </div>
            </div>
          )}

          {/* Tokens Grid */}
          {filteredTokens.length === 0 ? (
            <div style={{
              background: themeColors.cardBg,
              padding: '60px',
              borderRadius: '12px',
              border: `1px dashed ${themeColors.border}`,
              textAlign: 'center',
              color: themeColors.textSecondary
            }}>
              <Key size={64} style={{ marginBottom: '16px', opacity: 0.5 }} />
              <p style={{ fontSize: '18px', marginBottom: '8px' }}>No tokens found</p>
              <p style={{ fontSize: '14px', opacity: 0.7 }}>
                {searchTerm || filterRole !== "all"
                  ? "Try adjusting your search or filters"
                  : "No authentication tokens available"}
              </p>
              {(searchTerm || filterRole !== "all") && (
                <button
                  onClick={() => {
                    setSearchTerm("");
                    setFilterRole("all");
                  }}
                  style={{
                    marginTop: '16px',
                    padding: '8px 16px',
                    backgroundColor: themeColors.accent,
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '14px'
                  }}
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "16px",
                flexWrap: 'wrap',
                gap: '12px'
              }}>
                <div style={{
                  fontSize: "14px",
                  color: themeColors.textSecondary
                }}>
                  Showing <strong>{filteredTokens.length}</strong> of {tokens.length} tokens
                  {filterRole !== "all" && ` (Filtered by: ${filterRole})`}
                </div>
                <div style={{
                  fontSize: "12px",
                  color: themeColors.textSecondary,
                  display: "flex",
                  alignItems: "center",
                  gap: "12px"
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <div style={{
                      width: "8px",
                      height: "8px",
                      borderRadius: "50%",
                      backgroundColor: "#10b981"
                    }} />
                    Valid
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <div style={{
                      width: "8px",
                      height: "8px",
                      borderRadius: "50%",
                      backgroundColor: "#f59e0b"
                    }} />
                    Expiring Soon
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <div style={{
                      width: "8px",
                      height: "8px",
                      borderRadius: "50%",
                      backgroundColor: "#ef4444"
                    }} />
                    Expired
                  </div>
                </div>
              </div>

              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(350px, 1fr))",
                gap: "20px"
              }}>
                {filteredTokens.map((tokenItem) => {
                  const expiryStatus = getExpiryStatus(tokenItem.expiresAt);
                  const role = tokenItem.role || tokenItem.user.role;
                  const roleColor = getRoleColor(role);

                  return (
                    <div
                      key={tokenItem._id}
                      style={{
                        background: themeColors.cardBg,
                        borderRadius: "12px",
                        border: `1px solid ${themeColors.border}`,
                        boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
                        padding: "20px",
                        display: "flex",
                        flexDirection: "column",
                        transition: "all 0.3s ease",
                        position: "relative",
                        overflow: "hidden"
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = "translateY(-4px)";
                        e.currentTarget.style.boxShadow = "0 8px 24px rgba(0,0,0,0.12)";
                        e.currentTarget.style.borderColor = themeColors.accent;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = "translateY(0)";
                        e.currentTarget.style.boxShadow = "0 2px 8px rgba(0,0,0,0.04)";
                        e.currentTarget.style.borderColor = themeColors.border;
                      }}
                    >
                      {/* Status indicator */}
                      <div style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        right: 0,
                        height: "3px",
                        backgroundColor: expiryStatus.color
                      }} />

                      <div style={{ marginBottom: "16px" }}>
                        <div style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: "16px"
                        }}>
                          <span style={{
                            fontWeight: "600",
                            color: "white",
                            backgroundColor: roleColor,
                            padding: "6px 12px",
                            borderRadius: "20px",
                            fontSize: "12px",
                            display: "flex",
                            alignItems: "center",
                            gap: "6px"
                          }}>
                            {getRoleIcon(role)}
                            {role.toUpperCase()}
                          </span>

                          <div style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px"
                          }}>
                            <div style={{
                              padding: "4px 8px",
                              backgroundColor: expiryStatus.color + '20',
                              borderRadius: "4px",
                              fontSize: "11px",
                              color: expiryStatus.color,
                              fontWeight: "600",
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}>
                              <Clock size={10} />
                              {expiryStatus.label}
                            </div>
                          </div>
                        </div>

                        <div style={{ marginBottom: "16px" }}>
                          <h3 style={{
                            margin: "0 0 4px 0",
                            fontSize: "18px",
                            fontWeight: "600",
                            color: themeColors.textPrimary,
                            display: "flex",
                            alignItems: "center",
                            gap: "8px"
                          }}>
                            <User size={16} />
                            {tokenItem.user.fullName}
                          </h3>

                          <p style={{
                            fontSize: "14px",
                            color: themeColors.textSecondary,
                            margin: "0 0 12px 0",
                            display: "flex",
                            alignItems: "center",
                            gap: "6px"
                          }}>
                            <Mail size={14} />
                            {tokenItem.user.email}
                          </p>

                          <div style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: '8px',
                            fontSize: '12px'
                          }}>
                            <div style={{
                              color: themeColors.textSecondary,
                              backgroundColor: themeColors.mutedBg,
                              padding: "6px 8px",
                              borderRadius: "4px",
                              display: "flex",
                              alignItems: "center",
                              gap: "4px"
                            }}>
                              <Calendar size={10} />
                              Issued: {new Date(tokenItem.issuedAt).toLocaleDateString()}
                            </div>
                            <div style={{
                              color: themeColors.textSecondary,
                              backgroundColor: themeColors.mutedBg,
                              padding: "6px 8px",
                              borderRadius: "4px",
                              display: "flex",
                              alignItems: "center",
                              gap: "4px"
                            }}>
                              <Calendar size={10} />
                              Expires: {new Date(tokenItem.expiresAt).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div>
                        <div style={{
                          position: "relative",
                          marginBottom: "16px"
                        }}>
                          <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: '8px'
                          }}>
                            <label style={{
                              fontSize: '12px',
                              color: themeColors.textSecondary,
                              fontWeight: '500'
                            }}>
                              Authentication Token
                            </label>
                            <button
                              onClick={() => handleToggleTokenVisibility(tokenItem._id)}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: themeColors.accent,
                                cursor: 'pointer',
                                fontSize: '12px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '4px 8px'
                              }}
                            >
                              <Eye size={12} />
                              {showToken[tokenItem._id] ? 'Hide' : 'Show'}
                            </button>
                          </div>

                          <code style={{
                            display: "block",
                            wordBreak: "break-all",
                            backgroundColor: themeColors.mutedBg,
                            padding: "12px 40px 12px 12px",
                            borderRadius: "8px",
                            fontSize: "11px",
                            color: themeColors.textPrimary,
                            border: `1px solid ${themeColors.border}`,
                            maxHeight: "80px",
                            overflowY: "auto",
                            fontFamily: "monospace",
                            filter: showToken[tokenItem._id] ? 'none' : 'blur(4px)',
                            transition: 'filter 0.3s ease'
                          }}>
                            {tokenItem.token}
                          </code>

                          <button
                            onClick={() => handleCopyToken(tokenItem.token, tokenItem._id)}
                            style={{
                              position: "absolute",
                              right: "8px",
                              top: "calc(50% + 12px)",
                              transform: "translateY(-50%)",
                              background: copiedTokenId === tokenItem._id ? themeColors.success : themeColors.accent,
                              color: "white",
                              border: "none",
                              borderRadius: "6px",
                              padding: "6px",
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              transition: "all 0.2s ease",
                              zIndex: 2
                            }}
                            title="Copy token"
                          >
                            {copiedTokenId === tokenItem._id ? (
                              <Check size={16} />
                            ) : (
                              <Copy size={16} />
                            )}
                          </button>
                        </div>

                        <div style={{
                          display: "flex",
                          gap: "12px"
                        }}>
                          <button
                            onClick={() => handleDeleteToken(tokenItem._id)}
                            style={{
                              flex: 1,
                              padding: "10px",
                              borderRadius: "8px",
                              border: `1px solid ${themeColors.danger}`,
                              backgroundColor: "transparent",
                              color: themeColors.danger,
                              cursor: "pointer",
                              fontWeight: "500",
                              fontSize: "14px",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: "8px",
                              transition: "all 0.2s ease"
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor = themeColors.danger + '10';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor = "transparent";
                            }}
                          >
                            <Trash2 size={16} />
                            Revoke
                          </button>

                          <button
                            onClick={() => handleCopyToken(tokenItem.token, tokenItem._id)}
                            style={{
                              flex: 2,
                              padding: "10px",
                              borderRadius: "8px",
                              border: "none",
                              backgroundColor: copiedTokenId === tokenItem._id ? themeColors.success : themeColors.accent,
                              color: "white",
                              cursor: "pointer",
                              fontWeight: "500",
                              fontSize: "14px",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: "8px",
                              transition: "all 0.2s ease"
                            }}
                          >
                            {copiedTokenId === tokenItem._id ? (
                              <>
                                <Check size={16} />
                                Copied!
                              </>
                            ) : (
                              <>
                                <Copy size={16} />
                                Copy Token
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </main>

        <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
          
          ::-webkit-scrollbar {
            width: 8px;
            height: 8px;
          }
          
          ::-webkit-scrollbar-track {
            background: ${isDarkMode ? '#1e293b' : '#f1f5f9'};
            border-radius: 4px;
          }
          
          ::-webkit-scrollbar-thumb {
            background: ${isDarkMode ? '#475569' : '#cbd5e1'};
            border-radius: 4px;
          }
          
          ::-webkit-scrollbar-thumb:hover {
            background: ${isDarkMode ? '#64748b' : '#94a3b8'};
          }
          
          input:focus, select:focus {
            border-color: ${themeColors.accent} !important;
            box-shadow: 0 0 0 3px ${isDarkMode ? 'rgba(59, 130, 246, 0.2)' : 'rgba(37, 99, 235, 0.1)'} !important;
          }
          
          .spin-animation {
            animation: spin 1s linear infinite;
          }
        `}</style>
      </div>
    </div>
  );
};

export default TokensDashboard;