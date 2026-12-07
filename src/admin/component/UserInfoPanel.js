// src/admin/component/UserInfoPanel.js
import React, { useState, useEffect } from "react";
import EmployeesApi from "../api/EmployeesApi";
import { PRIMARY } from "../designSystem";

const UserInfoPanel = ({
    employeeId,
    fullName,
    initialUserInfo = null,
    isOnline = false,
    lastSeenProp = null,
    onClose,
    isDarkMode,
}) => {
    const [userInfo, setUserInfo] = useState(initialUserInfo);
    const [loading, setLoading] = useState(!initialUserInfo);
    const [imgError, setImgError] = useState(false);

    const colors = {
        backdrop: isDarkMode ? "rgba(2, 6, 23, 0.72)" : "rgba(15, 23, 42, 0.45)",
        cardBg: isDarkMode ? "#0F172A" : "#FFFFFF",
        subCardBg: isDarkMode ? "#1E293B" : "#F8FAFC",
        textPrimary: isDarkMode ? "#F8FAFC" : "#0F172A",
        textSecondary: isDarkMode ? "#94A3B8" : "#64748B",
        border: isDarkMode ? "#1E293B" : "#E2E8F0",
        subBorder: isDarkMode ? "#334155" : "#E2E8F0",
        primary: PRIMARY || "#0F766E",
        primarySoft: isDarkMode ? "rgba(15, 118, 110, 0.2)" : "#F0FDFA",
        online: "#10B981",
        onlineSoft: isDarkMode ? "rgba(16, 185, 129, 0.16)" : "#ECFDF5",
    };

    useEffect(() => {
        let active = true;
        const fetchUserInfo = async () => {
            if (!employeeId) {
                if (active) setLoading(false);
                return;
            }
            try {
                const result = await EmployeesApi.getEmployeeInfo(employeeId);
                const payload =
                    result?.data?.employee ||
                    result?.data?.user ||
                    result?.data?.data ||
                    result?.data ||
                    result?.employee ||
                    result?.user ||
                    (result && result._id ? result : null);

                if (active && payload && typeof payload === "object") {
                    setUserInfo((prev) => ({ ...(prev || {}), ...payload }));
                }
            } catch (error) {
                console.error("Error fetching user info:", error);
            } finally {
                if (active) setLoading(false);
            }
        };

        fetchUserInfo();
        return () => {
            active = false;
        };
    }, [employeeId]);

    const displayName =
        [userInfo?.firstName, userInfo?.lastName].filter(Boolean).join(" ").trim() ||
        userInfo?.fullName ||
        fullName ||
        "Team Member";

    const roleLabel = formatRole(userInfo?.role);
    const designation = userInfo?.designation || "";
    const department =
        typeof userInfo?.department === "object"
            ? userInfo?.department?.name
            : userInfo?.department;
    const joinDateValue = userInfo?.joinDate || userInfo?.createdAt;
    const effectiveLastSeen = userInfo?.lastSeen || lastSeenProp;
    const avatarUrl =
        !imgError && userInfo?.profilePicture && !String(userInfo.profilePicture).includes("default-avatar")
            ? userInfo.profilePicture
            : null;

    const getInitials = (name) => {
        if (!name) return "U";
        return name
            .split(" ")
            .filter(Boolean)
            .map((part) => part.charAt(0))
            .join("")
            .toUpperCase()
            .substring(0, 2);
    };

    const formatDate = (dateString) => {
        if (!dateString) return "Not available";
        try {
            const date = new Date(dateString);
            if (Number.isNaN(date.getTime())) return "Not available";
            return date.toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
            });
        } catch {
            return "Not available";
        }
    };

    return (
        <div
            onClick={onClose}
            style={{
                position: "fixed",
                inset: 0,
                backgroundColor: colors.backdrop,
                backdropFilter: "blur(4px)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 1000,
                padding: "20px",
            }}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                style={{
                    width: "100%",
                    maxWidth: "480px",
                    maxHeight: "88vh",
                    backgroundColor: colors.cardBg,
                    borderRadius: "18px",
                    border: `1px solid ${colors.border}`,
                    boxShadow: isDarkMode
                        ? "0 24px 48px rgba(0, 0, 0, 0.55)"
                        : "0 24px 48px rgba(15, 23, 42, 0.18)",
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: "column",
                }}
            >
                {/* Header */}
                <div
                    style={{
                        padding: "16px 20px",
                        background: `linear-gradient(135deg, ${colors.primary} 0%, #0D9488 55%, #0284C7 100%)`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                    }}
                >
                    <div>
                        <div
                            style={{
                                fontSize: "11px",
                                fontWeight: 700,
                                letterSpacing: "0.08em",
                                textTransform: "uppercase",
                                color: "rgba(255,255,255,0.78)",
                            }}
                        >
                            Contact Profile
                        </div>
                        <h2
                            style={{
                                margin: "2px 0 0",
                                color: "#FFFFFF",
                                fontSize: "17px",
                                fontWeight: 700,
                            }}
                        >
                            User Information
                        </h2>
                    </div>

                    <button
                        onClick={onClose}
                        aria-label="Close"
                        style={{
                            width: "32px",
                            height: "32px",
                            borderRadius: "10px",
                            background: "rgba(255,255,255,0.16)",
                            border: "1px solid rgba(255,255,255,0.22)",
                            cursor: "pointer",
                            color: "#FFFFFF",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                        }}
                    >
                        <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Body */}
                <div style={{ flex: 1, overflowY: "auto", padding: "20px" }}>
                    {/* Profile Identity Card (clean, no clipping) */}
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "14px",
                            padding: "14px",
                            marginBottom: "16px",
                            backgroundColor: colors.subCardBg,
                            border: `1px solid ${colors.subBorder}`,
                            borderRadius: "14px",
                        }}
                    >
                        <div style={{ position: "relative", flexShrink: 0 }}>
                            {avatarUrl ? (
                                <img
                                    src={avatarUrl}
                                    alt={displayName}
                                    onError={() => setImgError(true)}
                                    style={{
                                        width: "64px",
                                        height: "64px",
                                        borderRadius: "18px",
                                        objectFit: "cover",
                                        border: `2px solid ${colors.cardBg}`,
                                        boxShadow: "0 4px 12px rgba(15, 23, 42, 0.12)",
                                    }}
                                />
                            ) : (
                                <div
                                    style={{
                                        width: "64px",
                                        height: "64px",
                                        borderRadius: "18px",
                                        background: `linear-gradient(135deg, ${colors.primary}, #0284C7)`,
                                        border: `2px solid ${colors.cardBg}`,
                                        boxShadow: "0 4px 12px rgba(15, 23, 42, 0.12)",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        color: "#FFFFFF",
                                        fontWeight: 800,
                                        fontSize: "20px",
                                    }}
                                >
                                    {getInitials(displayName)}
                                </div>
                            )}
                            <span
                                title={isOnline ? "Online" : "Offline"}
                                style={{
                                    position: "absolute",
                                    bottom: "-1px",
                                    right: "-1px",
                                    width: "14px",
                                    height: "14px",
                                    borderRadius: "50%",
                                    backgroundColor: isOnline ? colors.online : "#94A3B8",
                                    border: `2.5px solid ${colors.subCardBg}`,
                                }}
                            />
                        </div>

                        <div style={{ minWidth: 0, flex: 1 }}>
                            <h3
                                style={{
                                    margin: "0 0 6px",
                                    color: colors.textPrimary,
                                    fontSize: "17px",
                                    fontWeight: 700,
                                    whiteSpace: "nowrap",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                }}
                            >
                                {displayName}
                            </h3>

                            <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                                <span
                                    style={{
                                        padding: "3px 9px",
                                        backgroundColor: colors.primarySoft,
                                        color: colors.primary,
                                        borderRadius: "999px",
                                        fontSize: "11px",
                                        fontWeight: 700,
                                    }}
                                >
                                    {roleLabel}
                                </span>
                                {designation && (
                                    <span
                                        style={{
                                            padding: "3px 9px",
                                            backgroundColor: colors.cardBg,
                                            border: `1px solid ${colors.subBorder}`,
                                            color: colors.textSecondary,
                                            borderRadius: "999px",
                                            fontSize: "11px",
                                            fontWeight: 600,
                                        }}
                                    >
                                        {designation}
                                    </span>
                                )}
                                <span
                                    style={{
                                        padding: "3px 9px",
                                        backgroundColor: isOnline ? colors.onlineSoft : colors.cardBg,
                                        border: isOnline ? "none" : `1px solid ${colors.subBorder}`,
                                        color: isOnline ? colors.online : colors.textSecondary,
                                        borderRadius: "999px",
                                        fontSize: "11px",
                                        fontWeight: 600,
                                    }}
                                >
                                    {isOnline ? "Online" : effectiveLastSeen ? `Last seen ${formatLastSeen(effectiveLastSeen)}` : "Offline"}
                                </span>
                            </div>
                        </div>
                    </div>

                    {loading ? (
                        <div
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "center",
                                justifyContent: "center",
                                padding: "36px 0",
                                gap: "10px",
                                color: colors.textSecondary,
                                fontSize: "13px",
                            }}
                        >
                            <div
                                style={{
                                    width: "30px",
                                    height: "30px",
                                    border: `3px solid ${colors.border}`,
                                    borderTopColor: colors.primary,
                                    borderRadius: "50%",
                                    animation: "spin 0.9s linear infinite",
                                }}
                            />
                            Loading employee profile...
                        </div>
                    ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                            <div
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                                    gap: "10px",
                                }}
                            >
                                <DetailCard
                                    label="Employee ID"
                                    value={userInfo?.employeeId || "Not assigned"}
                                    colors={colors}
                                    icon={
                                        <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0" />
                                        </svg>
                                    }
                                />
                                <DetailCard
                                    label="Department"
                                    value={department || "Not specified"}
                                    colors={colors}
                                    icon={
                                        <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                        </svg>
                                    }
                                />
                                <DetailCard
                                    label="Email"
                                    value={userInfo?.email || "Not available"}
                                    href={userInfo?.email ? `mailto:${userInfo.email}` : null}
                                    colors={colors}
                                    icon={
                                        <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                        </svg>
                                    }
                                />
                                <DetailCard
                                    label="Phone"
                                    value={userInfo?.phone || "Not available"}
                                    href={userInfo?.phone ? `tel:${userInfo.phone}` : null}
                                    colors={colors}
                                    icon={
                                        <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                        </svg>
                                    }
                                />
                            </div>

                            {/* Additional Details */}
                            <div
                                style={{
                                    backgroundColor: colors.subCardBg,
                                    border: `1px solid ${colors.subBorder}`,
                                    borderRadius: "12px",
                                    padding: "14px 16px",
                                }}
                            >
                                <div
                                    style={{
                                        fontSize: "11.5px",
                                        fontWeight: 700,
                                        textTransform: "uppercase",
                                        letterSpacing: "0.06em",
                                        color: colors.textSecondary,
                                        marginBottom: "10px",
                                    }}
                                >
                                    Employment & Activity
                                </div>
                                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                                    <MetaRow
                                        label="Join Date"
                                        value={formatDate(joinDateValue)}
                                        colors={colors}
                                    />
                                    <MetaRow
                                        label="Last Seen"
                                        value={isOnline ? "Active now" : formatLastSeen(effectiveLastSeen)}
                                        colors={colors}
                                    />
                                    <MetaRow
                                        label="Account Status"
                                        value={userInfo?.isActive === false ? "Inactive" : "Active"}
                                        colors={colors}
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div
                    style={{
                        padding: "14px 20px",
                        borderTop: `1px solid ${colors.border}`,
                        display: "flex",
                        gap: "10px",
                        backgroundColor: colors.cardBg,
                    }}
                >
                    <button
                        onClick={() => {
                            if (userInfo?.email) {
                                window.location.href = `mailto:${userInfo.email}`;
                            }
                        }}
                        disabled={!userInfo?.email}
                        style={{
                            flex: 1,
                            padding: "10px 14px",
                            background: userInfo?.email ? colors.primary : "#94A3B8",
                            border: "none",
                            borderRadius: "10px",
                            cursor: userInfo?.email ? "pointer" : "not-allowed",
                            color: "#FFFFFF",
                            fontSize: "13.5px",
                            fontWeight: 600,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "8px",
                        }}
                    >
                        <svg width="15" height="15" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                        Send Email
                    </button>
                    <button
                        onClick={onClose}
                        style={{
                            padding: "10px 18px",
                            background: colors.subCardBg,
                            border: `1px solid ${colors.subBorder}`,
                            borderRadius: "10px",
                            cursor: "pointer",
                            color: colors.textPrimary,
                            fontSize: "13.5px",
                            fontWeight: 600,
                        }}
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

const DetailCard = ({ label, value, icon, href, colors }) => (
    <div
        style={{
            backgroundColor: colors.subCardBg,
            border: `1px solid ${colors.subBorder}`,
            borderRadius: "12px",
            padding: "12px",
        }}
    >
        <div
            style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                color: colors.textSecondary,
                fontSize: "11.5px",
                fontWeight: 600,
                marginBottom: "5px",
            }}
        >
            <span style={{ color: colors.primary, display: "flex" }}>{icon}</span>
            <span>{label}</span>
        </div>
        {href ? (
            <a
                href={href}
                style={{
                    color: colors.primary,
                    fontSize: "13px",
                    fontWeight: 600,
                    textDecoration: "none",
                    wordBreak: "break-word",
                }}
            >
                {value}
            </a>
        ) : (
            <div
                style={{
                    color: colors.textPrimary,
                    fontSize: "13px",
                    fontWeight: 600,
                    wordBreak: "break-word",
                }}
            >
                {value}
            </div>
        )}
    </div>
);

const MetaRow = ({ label, value, colors }) => (
    <div
        style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "12.5px",
        }}
    >
        <span style={{ color: colors.textSecondary, fontWeight: 500 }}>{label}</span>
        <span style={{ color: colors.textPrimary, fontWeight: 600 }}>{value}</span>
    </div>
);

function formatRole(role) {
    if (!role) return "Employee";
    return String(role)
        .replace(/_/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatLastSeen(dateString) {
    if (!dateString) return "Never";
    try {
        const date = new Date(dateString);
        if (Number.isNaN(date.getTime())) return "Unknown";
        const now = new Date();
        const diffInMs = now.getTime() - date.getTime();
        const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
        const diffInHours = Math.floor(diffInMinutes / 60);
        const diffInDays = Math.floor(diffInHours / 24);

        if (diffInMinutes < 1) return "Just now";
        if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
        if (diffInHours < 24) return `${diffInHours}h ago`;
        if (diffInDays < 7) return `${diffInDays}d ago`;

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    } catch {
        return "Unknown";
    }
}

export default UserInfoPanel;
