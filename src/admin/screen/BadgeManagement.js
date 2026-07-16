import React, { useEffect, useState, useContext } from "react";
import BadgeApi from "../api/BadgeApi";
import Sidebar from "../component/Sidebar";
import Navbar from "../component/Navbar";
import { AdminContext } from '../context/AdminContext';
import { useTheme } from '../context/ThemeContext';

const BadgeManagement = () => {
    const [badges, setBadges] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [createLoading, setCreateLoading] = useState(false);
    const [deleteLoading, setDeleteLoading] = useState(null);

    // Form state
    const [formData, setFormData] = useState({
        name: "",
        description: "",
        image: null
    });

    const { isDarkMode } = useTheme();
    const { admin, loading: adminLoading } = useContext(AdminContext) || {};

    // Debug logs
    useEffect(() => {
        console.log("Badges state updated:", badges);
    }, [badges]);

    useEffect(() => {
        console.log("Admin context:", { admin, adminLoading });
    }, [admin, adminLoading]);

    const fetchBadges = async () => {
        setLoading(true);
        setError("");

        try {
            console.log("Fetching badges...");
            const res = await BadgeApi.getBadges();
            console.log("Fetch badges response:", res);
            
            if (res.success) {
                // Backend returns: { success: true, count: X, data: [...] }
                setBadges(res.data.data || []);
            } else {
                console.error("API Error: Failed to load badges.", res.message);
                setError(res.message || "Failed to load badges");
            }
        } catch (err) {
            console.error("Catch Error: Something went wrong during the fetch operation.", err);
            setError(err.message || "Something went wrong while fetching badges");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchBadges();
    }, []);

    const handleMenuToggle = () => {
        setSidebarCollapsed(prev => !prev);
    };

    const handleCreateBadge = async (e) => {
        e.preventDefault();
        setCreateLoading(true);
        setError("");

        try {
            const formDataToSend = new FormData();
            formDataToSend.append('name', formData.name);
            formDataToSend.append('description', formData.description);
            if (formData.image) {
                formDataToSend.append('image', formData.image);
            }

            console.log("Creating badge with data:", {
                name: formData.name,
                description: formData.description,
                hasImage: !!formData.image
            });

            const res = await BadgeApi.createBadge(formDataToSend);
            console.log("Create badge response:", res);
            
            if (res.success) {
                setShowCreateModal(false);
                setFormData({ name: "", description: "", image: null });
                fetchBadges(); // Refresh the list
            } else {
                setError(res.message || "Failed to create badge");
            }
        } catch (err) {
            console.error("Create badge error:", err);
            setError(err.message || "Something went wrong while creating badge");
        } finally {
            setCreateLoading(false);
        }
    };

    const handleDeleteBadge = async (badgeId) => {
        if (!window.confirm("Are you sure you want to delete this badge?")) {
            return;
        }

        setDeleteLoading(badgeId);
        setError("");

        try {
            const res = await BadgeApi.deleteBadge(badgeId);
            console.log("Delete badge response:", res);
            
            if (res.success) {
                fetchBadges(); // Refresh the list
            } else {
                setError(res.message || "Failed to delete badge");
            }
        } catch (err) {
            console.error("Delete badge error:", err);
            setError(err.message || "Something went wrong while deleting badge");
        } finally {
            setDeleteLoading(null);
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            // Validate file type
            const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
            if (!validTypes.includes(file.type)) {
                setError("Please upload a valid image file (JPEG, PNG, GIF, WebP)");
                return;
            }

            // Validate file size (max 5MB)
            if (file.size > 5 * 1024 * 1024) {
                setError("Image size should be less than 5MB");
                return;
            }

            setFormData(prev => ({ ...prev, image: file }));
            setError("");
        }
    };

    const sidebarWidth = sidebarCollapsed ? "80px" : "280px";

    return (
        <div style={{
            display: "flex",
            height: "100vh",
            backgroundColor: isDarkMode ? '#0f172a' : '#f8f9fa'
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
                backgroundColor: isDarkMode ? '#0f172a' : '#f8f9fa',
                transition: 'margin-left 0.3s ease'
            }}>
                <Navbar
                    onMenuClick={handleMenuToggle}
                    isCollapsed={sidebarCollapsed}
                    isDarkMode={isDarkMode}
                    admin={admin}
                />

                <div style={{
                    flex: 1,
                    padding: "20px",
                    paddingTop: "80px",
                    overflow: "auto"
                }}>
                    <div style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "20px"
                    }}>
                        <h1 style={{
                            margin: 0,
                            color: isDarkMode ? '#e2e8f0' : '#1e293b',
                            fontSize: "24px",
                            fontWeight: "600"
                        }}>
                            Badge Management
                        </h1>
                        <div style={{ display: "flex", gap: "10px" }}>
                            <button
                                onClick={fetchBadges}
                                disabled={loading}
                                style={{
                                    padding: "8px 16px",
                                    backgroundColor: "transparent",
                                    color: isDarkMode ? '#e2e8f0' : '#1e293b',
                                    border: `1px solid ${isDarkMode ? '#475569' : '#cbd5e1'}`,
                                    borderRadius: "6px",
                                    cursor: loading ? "not-allowed" : "pointer",
                                    fontWeight: "500",
                                    fontSize: "14px",
                                    transition: "all 0.2s ease",
                                    ":hover": {
                                        backgroundColor: isDarkMode ? '#334155' : '#f1f5f9'
                                    }
                                }}
                            >
                                {loading ? "Loading..." : "Refresh"}
                            </button>
                            <button
                                onClick={() => setShowCreateModal(true)}
                                style={{
                                    padding: "8px 16px",
                                    backgroundColor: "#10b981",
                                    color: "white",
                                    border: "none",
                                    borderRadius: "6px",
                                    cursor: "pointer",
                                    fontWeight: "500",
                                    fontSize: "14px",
                                    transition: "all 0.2s ease",
                                    ":hover": {
                                        backgroundColor: "#059669"
                                    }
                                }}
                            >
                                Create Badge
                            </button>
                        </div>
                    </div>

                    {error && (
                        <div style={{
                            color: "#ef4444",
                            padding: "10px 15px",
                            marginBottom: "20px",
                            backgroundColor: isDarkMode ? "#1f1917" : "#fef2f2",
                            borderRadius: "6px",
                            border: `1px solid ${isDarkMode ? "#7f1d1d" : "#fecaca"}`
                        }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                <svg style={{ width: "16px", height: "16px", flexShrink: 0 }} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <span>{error}</span>
                            </div>
                        </div>
                    )}

                    <div style={{
                        backgroundColor: isDarkMode ? '#1e293b' : 'white',
                        padding: "20px",
                        borderRadius: "8px",
                        boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
                        border: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`
                    }}>
                        {loading && badges.length === 0 ? (
                            <div style={{ 
                                textAlign: "center", 
                                padding: "40px",
                                color: isDarkMode ? '#94a3b8' : '#64748b'
                            }}>
                                <div style={{ marginBottom: "10px" }}>
                                    <svg style={{ width: "40px", height: "40px", animation: "spin 1s linear infinite" }} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                    </svg>
                                </div>
                                Loading badges...
                            </div>
                        ) : badges.length === 0 ? (
                            <div style={{ 
                                textAlign: "center", 
                                padding: "40px",
                                color: isDarkMode ? '#94a3b8' : '#64748b'
                            }}>
                                <svg style={{ width: "48px", height: "48px", marginBottom: "16px", opacity: 0.5 }} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                                </svg>
                                <p style={{ margin: "0 0 16px 0", fontSize: "16px" }}>No badges found</p>
                                <p style={{ margin: 0, fontSize: "14px", opacity: 0.7 }}>Create your first badge to get started!</p>
                            </div>
                        ) : (
                            <div style={{
                                display: "grid",
                                gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
                                gap: "20px"
                            }}>
                                {badges.map((badge) => (
                                    <div
                                        key={badge._id}
                                        style={{
                                            backgroundColor: isDarkMode ? '#334155' : '#f8fafc',
                                            borderRadius: "8px",
                                            padding: "20px",
                                            border: `1px solid ${isDarkMode ? '#475569' : '#e2e8f0'}`,
                                            position: "relative",
                                            transition: "all 0.2s ease",
                                            ":hover": {
                                                transform: "translateY(-2px)",
                                                boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                                                borderColor: isDarkMode ? '#64748b' : '#cbd5e1'
                                            }
                                        }}
                                    >
                                        <div style={{ textAlign: "center", marginBottom: "15px" }}>
                                            <img
                                                src={badge.imageUrl}
                                                alt={badge.name}
                                                style={{
                                                    width: "80px",
                                                    height: "80px",
                                                    objectFit: "contain",
                                                    borderRadius: "8px",
                                                    backgroundColor: isDarkMode ? '#475569' : '#e2e8f0'
                                                }}
                                                onError={(e) => {
                                                    e.target.onerror = null;
                                                    e.target.src = "https://via.placeholder.com/80x80?text=No+Image";
                                                }}
                                            />
                                        </div>
                                        <h3 style={{
                                            margin: "0 0 8px 0",
                                            color: isDarkMode ? '#e2e8f0' : '#1e293b',
                                            textAlign: "center",
                                            fontSize: "18px",
                                            fontWeight: "600"
                                        }}>
                                            {badge.name}
                                        </h3>
                                        <p style={{
                                            margin: "0 0 15px 0",
                                            color: isDarkMode ? '#94a3b8' : '#64748b',
                                            textAlign: "center",
                                            fontSize: "14px",
                                            lineHeight: "1.5",
                                            minHeight: "42px"
                                        }}>
                                            {badge.description || "No description provided"}
                                        </p>
                                        <div style={{ display: "flex", gap: "10px" }}>
                                            <button
                                                onClick={() => handleDeleteBadge(badge._id)}
                                                disabled={deleteLoading === badge._id}
                                                style={{
                                                    flex: 1,
                                                    padding: "8px",
                                                    backgroundColor: "#ef4444",
                                                    color: "white",
                                                    border: "none",
                                                    borderRadius: "6px",
                                                    cursor: deleteLoading === badge._id ? "not-allowed" : "pointer",
                                                    fontWeight: "500",
                                                    fontSize: "14px",
                                                    transition: "all 0.2s ease",
                                                    opacity: deleteLoading === badge._id ? 0.7 : 1,
                                                    ":hover": deleteLoading !== badge._id ? {
                                                        backgroundColor: "#dc2626"
                                                    } : {}
                                                }}
                                            >
                                                {deleteLoading === badge._id ? (
                                                    <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}>
                                                        <svg style={{ width: "16px", height: "16px", animation: "spin 1s linear infinite" }} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                                        </svg>
                                                        Deleting...
                                                    </span>
                                                ) : "Delete Badge"}
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Create Badge Modal */}
            {showCreateModal && (
                <div style={{
                    position: "fixed",
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: "rgba(0, 0, 0, 0.5)",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    zIndex: 1000
                }} onClick={(e) => {
                    if (e.target === e.currentTarget) setShowCreateModal(false);
                }}>
                    <div style={{
                        backgroundColor: isDarkMode ? '#1e293b' : 'white',
                        padding: "30px",
                        borderRadius: "12px",
                        width: "90%",
                        maxWidth: "500px",
                        boxShadow: "0 10px 25px rgba(0, 0, 0, 0.2)",
                        border: `1px solid ${isDarkMode ? '#334155' : '#e2e8f0'}`,
                        maxHeight: "90vh",
                        overflowY: "auto"
                    }}>
                        <div style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: "20px"
                        }}>
                            <h2 style={{
                                margin: 0,
                                color: isDarkMode ? '#e2e8f0' : '#1e293b',
                                fontSize: "20px",
                                fontWeight: "600"
                            }}>
                                Create New Badge
                            </h2>
                            <button
                                onClick={() => setShowCreateModal(false)}
                                style={{
                                    background: "none",
                                    border: "none",
                                    cursor: "pointer",
                                    color: isDarkMode ? '#94a3b8' : '#64748b',
                                    padding: "5px",
                                    borderRadius: "4px",
                                    ":hover": {
                                        backgroundColor: isDarkMode ? '#334155' : '#f1f5f9'
                                    }
                                }}
                            >
                                <svg style={{ width: "20px", height: "20px" }} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <form onSubmit={handleCreateBadge}>
                            <div style={{ marginBottom: "15px" }}>
                                <label style={{
                                    display: "block",
                                    marginBottom: "5px",
                                    color: isDarkMode ? '#e2e8f0' : '#1e293b',
                                    fontWeight: "500",
                                    fontSize: "14px"
                                }}>
                                    Badge Name *
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={formData.name}
                                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                                    style={{
                                        width: "100%",
                                        padding: "10px 12px",
                                        border: `1px solid ${isDarkMode ? '#475569' : '#cbd5e1'}`,
                                        borderRadius: "6px",
                                        backgroundColor: isDarkMode ? '#334155' : 'white',
                                        color: isDarkMode ? '#e2e8f0' : '#1e293b',
                                        boxSizing: "border-box",
                                        fontSize: "14px",
                                        transition: "border-color 0.2s ease",
                                        ":focus": {
                                            outline: "none",
                                            borderColor: "#10b981",
                                            boxShadow: "0 0 0 2px rgba(16, 185, 129, 0.2)"
                                        }
                                    }}
                                    placeholder="Enter badge name"
                                />
                            </div>

                            <div style={{ marginBottom: "15px" }}>
                                <label style={{
                                    display: "block",
                                    marginBottom: "5px",
                                    color: isDarkMode ? '#e2e8f0' : '#1e293b',
                                    fontWeight: "500",
                                    fontSize: "14px"
                                }}>
                                    Description
                                </label>
                                <textarea
                                    value={formData.description}
                                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                                    rows="3"
                                    style={{
                                        width: "100%",
                                        padding: "10px 12px",
                                        border: `1px solid ${isDarkMode ? '#475569' : '#cbd5e1'}`,
                                        borderRadius: "6px",
                                        backgroundColor: isDarkMode ? '#334155' : 'white',
                                        color: isDarkMode ? '#e2e8f0' : '#1e293b',
                                        boxSizing: "border-box",
                                        fontSize: "14px",
                                        resize: "vertical",
                                        transition: "border-color 0.2s ease",
                                        ":focus": {
                                            outline: "none",
                                            borderColor: "#10b981",
                                            boxShadow: "0 0 0 2px rgba(16, 185, 129, 0.2)"
                                        }
                                    }}
                                    placeholder="Enter badge description (optional)"
                                />
                            </div>

                            <div style={{ marginBottom: "20px" }}>
                                <label style={{
                                    display: "block",
                                    marginBottom: "5px",
                                    color: isDarkMode ? '#e2e8f0' : '#1e293b',
                                    fontWeight: "500",
                                    fontSize: "14px"
                                }}>
                                    Badge Image *
                                </label>
                                <div style={{
                                    border: `2px dashed ${isDarkMode ? '#475569' : '#cbd5e1'}`,
                                    borderRadius: "6px",
                                    padding: "20px",
                                    textAlign: "center",
                                    backgroundColor: isDarkMode ? 'rgba(71, 85, 105, 0.2)' : '#f8fafc',
                                    transition: "border-color 0.2s ease",
                                    cursor: "pointer",
                                    ":hover": {
                                        borderColor: isDarkMode ? '#64748b' : '#94a3b8'
                                    }
                                }}>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        required
                                        onChange={handleFileChange}
                                        style={{
                                            display: "none"
                                        }}
                                        id="badge-image-upload"
                                    />
                                    <label
                                        htmlFor="badge-image-upload"
                                        style={{
                                            cursor: "pointer",
                                            display: "flex",
                                            flexDirection: "column",
                                            alignItems: "center",
                                            gap: "10px"
                                        }}
                                    >
                                        <svg style={{ width: "40px", height: "40px", color: isDarkMode ? '#94a3b8' : '#64748b' }} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                        </svg>
                                        <div>
                                            <div style={{
                                                color: isDarkMode ? '#e2e8f0' : '#1e293b',
                                                fontWeight: "500",
                                                marginBottom: "4px"
                                            }}>
                                                {formData.image ? formData.image.name : "Click to upload image"}
                                            </div>
                                            <div style={{
                                                fontSize: "12px",
                                                color: isDarkMode ? '#94a3b8' : '#64748b'
                                            }}>
                                                Supported formats: JPEG, PNG, GIF, WebP (Max: 5MB)
                                            </div>
                                        </div>
                                    </label>
                                </div>
                            </div>

                            {formData.image && (
                                <div style={{ marginBottom: "20px", textAlign: "center" }}>
                                    <p style={{
                                        margin: "0 0 8px 0",
                                        color: isDarkMode ? '#e2e8f0' : '#1e293b',
                                        fontSize: "14px",
                                        fontWeight: "500"
                                    }}>
                                        Image Preview:
                                    </p>
                                    <img
                                        src={URL.createObjectURL(formData.image)}
                                        alt="Preview"
                                        style={{
                                            maxWidth: "120px",
                                            maxHeight: "120px",
                                            borderRadius: "8px",
                                            border: `1px solid ${isDarkMode ? '#475569' : '#cbd5e1'}`,
                                            objectFit: "contain",
                                            backgroundColor: isDarkMode ? '#475569' : '#e2e8f0'
                                        }}
                                    />
                                </div>
                            )}

                            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "24px" }}>
                                <button
                                    type="button"
                                    onClick={() => setShowCreateModal(false)}
                                    disabled={createLoading}
                                    style={{
                                        padding: "10px 20px",
                                        backgroundColor: "transparent",
                                        color: isDarkMode ? '#e2e8f0' : '#1e293b',
                                        border: `1px solid ${isDarkMode ? '#475569' : '#cbd5e1'}`,
                                        borderRadius: "6px",
                                        cursor: createLoading ? "not-allowed" : "pointer",
                                        fontWeight: "500",
                                        fontSize: "14px",
                                        transition: "all 0.2s ease",
                                        opacity: createLoading ? 0.7 : 1,
                                        ":hover": createLoading ? {} : {
                                            backgroundColor: isDarkMode ? '#334155' : '#f1f5f9'
                                        }
                                    }}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={createLoading}
                                    style={{
                                        padding: "10px 20px",
                                        backgroundColor: createLoading ? "#059669" : "#10b981",
                                        color: "white",
                                        border: "none",
                                        borderRadius: "6px",
                                        cursor: createLoading ? "not-allowed" : "pointer",
                                        fontWeight: "500",
                                        fontSize: "14px",
                                        transition: "all 0.2s ease",
                                        ":hover": createLoading ? {} : {
                                            backgroundColor: "#059669"
                                        }
                                    }}
                                >
                                    {createLoading ? (
                                        <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}>
                                            <svg style={{ width: "16px", height: "16px", animation: "spin 1s linear infinite" }} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                            </svg>
                                            Creating...
                                        </span>
                                    ) : "Create Badge"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <style jsx="true">{`
                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
                
                /* Hide scrollbar for Chrome, Safari and Opera */
                ::-webkit-scrollbar {
                    width: 6px;
                    height: 6px;
                }
                
                ::-webkit-scrollbar-track {
                    background: ${isDarkMode ? '#1e293b' : '#f1f5f9'};
                    border-radius: 3px;
                }
                
                ::-webkit-scrollbar-thumb {
                    background: ${isDarkMode ? '#475569' : '#cbd5e1'};
                    border-radius: 3px;
                }
                
                ::-webkit-scrollbar-thumb:hover {
                    background: ${isDarkMode ? '#64748b' : '#94a3b8'};
                }
                
                input, textarea, button {
                    font-family: inherit;
                }
            `}</style>
        </div>
    );
};

export default BadgeManagement;