// src/components/UserInfoPanel.jsx
import React, { useState, useEffect } from 'react';
import EmployeesApi from '../api/EmployeesApi';

const UserInfoPanel = ({ employeeId, fullName, onClose, isDarkMode }) => {
    const [userInfo, setUserInfo] = useState(null);
    const [loading, setLoading] = useState(true);

    const themeColors = {
        background: isDarkMode ? "#0f172a" : "#f8f9fa",
        cardBg: isDarkMode ? "#1e293b" : "white",
        textPrimary: isDarkMode ? "#e2e8f0" : "#1e293b",
        textSecondary: isDarkMode ? "#94a3b8" : "#64748b",
        border: isDarkMode ? "#334155" : "#e2e8f0",
    };

    useEffect(() => {
        const fetchUserInfo = async () => {
            try {
                const result = await EmployeesApi.getEmployeeById(employeeId);
                const data = result?.data?.data || result?.data;
                setUserInfo(data);
            } catch (error) {
                console.error('Error fetching user info:', error);
            } finally {
                setLoading(false);
            }
        };

        if (employeeId) {
            fetchUserInfo();
        }
    }, [employeeId]);

    const formatDate = (dateString) => {
        if (!dateString) return 'Not available';
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric'
            });
        } catch {
            return 'Invalid date';
        }
    };

    const getInitials = (name) => {
        if (!name) return 'U';
        return name.split(' ')
            .map(part => part.charAt(0))
            .join('')
            .toUpperCase()
            .substring(0, 2);
    };

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px'
        }}>
            <div style={{
                width: '100%',
                maxWidth: '500px',
                maxHeight: '80vh',
                backgroundColor: themeColors.cardBg,
                borderRadius: '12px',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column'
            }}>
                {/* Header */}
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '20px',
                    borderBottom: `1px solid ${themeColors.border}`
                }}>
                    <h2 style={{
                        margin: 0,
                        color: themeColors.textPrimary,
                        fontSize: '20px'
                    }}>
                        User Information
                    </h2>
                    <button
                        onClick={onClose}
                        style={{
                            padding: '8px',
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            color: themeColors.textSecondary,
                            fontSize: '20px'
                        }}
                    >
                        ×
                    </button>
                </div>

                {/* Content */}
                <div style={{
                    flex: 1,
                    overflowY: 'auto',
                    padding: '20px'
                }}>
                    {loading ? (
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            height: '200px'
                        }}>
                            <div style={{
                                width: '40px',
                                height: '40px',
                                border: `3px solid ${themeColors.border}`,
                                borderTopColor: themeColors.primary,
                                borderRadius: '50%',
                                animation: 'spin 1s linear infinite'
                            }} />
                        </div>
                    ) : (
                        <>
                            {/* Profile Header */}
                            <div style={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                padding: '20px',
                                marginBottom: '20px'
                            }}>
                                <div style={{
                                    width: '80px',
                                    height: '80px',
                                    borderRadius: '50%',
                                    background: 'linear-gradient(135deg, #3b82f6, #9333ea)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: 'white',
                                    fontWeight: '700',
                                    fontSize: '24px',
                                    marginBottom: '16px'
                                }}>
                                    {getInitials(fullName)}
                                </div>
                                <h3 style={{
                                    margin: '0 0 4px',
                                    color: themeColors.textPrimary,
                                    fontSize: '18px'
                                }}>
                                    {fullName}
                                </h3>
                                <div style={{
                                    padding: '4px 12px',
                                    backgroundColor: themeColors.primary + '20',
                                    color: themeColors.primary,
                                    borderRadius: '20px',
                                    fontSize: '12px',
                                    fontWeight: '500'
                                }}>
                                    {userInfo?.role || 'Employee'}
                                </div>
                            </div>

                            {/* User Details */}
                            <div style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '16px'
                            }}>
                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(2, 1fr)',
                                    gap: '12px'
                                }}>
                                    <DetailItem
                                        label="Employee ID"
                                        value={userInfo?.employeeId || 'Not available'}
                                        icon="👤"
                                        isDarkMode={isDarkMode}
                                    />
                                    <DetailItem
                                        label="Department"
                                        value={userInfo?.department || 'Not specified'}
                                        icon="🏢"
                                        isDarkMode={isDarkMode}
                                    />
                                    <DetailItem
                                        label="Email"
                                        value={userInfo?.email || 'Not available'}
                                        icon="✉️"
                                        isEmail={true}
                                        isDarkMode={isDarkMode}
                                    />
                                    <DetailItem
                                        label="Phone"
                                        value={userInfo?.phone || 'Not available'}
                                        icon="📱"
                                        isDarkMode={isDarkMode}
                                    />
                                </div>

                                <div style={{
                                    backgroundColor: isDarkMode ? '#2d3748' : '#f8fafc',
                                    borderRadius: '8px',
                                    padding: '16px'
                                }}>
                                    <h4 style={{
                                        margin: '0 0 12px',
                                        color: themeColors.textPrimary,
                                        fontSize: '14px',
                                        fontWeight: '600'
                                    }}>
                                        Additional Information
                                    </h4>
                                    <div style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '8px'
                                    }}>
                                        <DetailItem
                                            label="Join Date"
                                            value={formatDate(userInfo?.joinDate)}
                                            icon="📅"
                                            small={true}
                                            isDarkMode={isDarkMode}
                                        />
                                        <DetailItem
                                            label="Last Seen"
                                            value={userInfo?.lastSeen ? formatLastSeen(userInfo.lastSeen) : 'Never'}
                                            icon="👁️"
                                            small={true}
                                            isDarkMode={isDarkMode}
                                        />
                                    </div>
                                </div>
                            </div>
                        </>
                    )}
                </div>

                {/* Footer */}
                <div style={{
                    padding: '20px',
                    borderTop: `1px solid ${themeColors.border}`,
                    display: 'flex',
                    gap: '12px'
                }}>
                    <button
                        onClick={() => {
                            if (userInfo?.email) {
                                window.location.href = `mailto:${userInfo.email}`;
                            }
                        }}
                        disabled={!userInfo?.email}
                        style={{
                            flex: 1,
                            padding: '12px',
                            background: userInfo?.email ? '#3b82f6' : '#9ca3af',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: userInfo?.email ? 'pointer' : 'not-allowed',
                            color: 'white',
                            fontSize: '14px',
                            fontWeight: '500',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px'
                        }}
                    >
                        <span>✉️</span>
                        Email
                    </button>
                    <button
                        onClick={onClose}
                        style={{
                            flex: 1,
                            padding: '12px',
                            background: 'none',
                            border: `1px solid ${themeColors.border}`,
                            borderRadius: '6px',
                            cursor: 'pointer',
                            color: themeColors.textSecondary,
                            fontSize: '14px'
                        }}
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

const DetailItem = ({ label, value, icon, isEmail = false, small = false, isDarkMode  }) => {
    return (
        <div>
            <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '4px',
                color: isDarkMode ? '#94a3b8' : '#64748b',
                fontSize: small ? '12px' : '13px'
            }}>
                <span>{icon}</span>
                <span>{label}</span>
            </div>
            <div style={{
                color: isDarkMode ? '#e2e8f0' : '#1e293b',
                fontSize: small ? '13px' : '14px',
                fontWeight: '500',
                wordBreak: 'break-word'
            }}>
                {isEmail ? (
                    <a
                        href={`mailto:${value}`}
                        style={{
                            color: '#3b82f6',
                            textDecoration: 'none'
                        }}
                    >
                        {value}
                    </a>
                ) : value}
            </div>
        </div>
    );
};

function formatLastSeen(dateString) {
    if (!dateString) return "Never";

    try {
        const date = new Date(dateString);
        const now = new Date();

        const diffInMs = now.getTime() - date.getTime();
        const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
        const diffInHours = Math.floor(diffInMinutes / 60);
        const diffInDays = Math.floor(diffInHours / 24);

        if (diffInMinutes < 1) return "Just now";
        if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
        if (diffInHours < 24) return `${diffInHours}h ago`;
        if (diffInDays < 7) return `${diffInDays}d ago`;

        return date.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    } catch {
        return "Unknown";
    }
}

export default UserInfoPanel;